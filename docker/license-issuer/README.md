# Docker License Issuer

This is the distributor-operated license authority. Its RSA signing private key and PostgreSQL data stay on infrastructure controlled by the distributor. Customer Gateway deployments receive only the verification public key, one API credential provisioned for their exact customer/instance/application, and a one-time activation code.

## Deploy

Requirements: a Docker host, Docker Compose v2, outbound HTTPS access to public-IP reflectors, and one open TCP port (default `8787`). This deployment intentionally uses plain HTTP at `http://IP:PORT`; PostgreSQL has no published host port. HTTP does not encrypt the bearer credential in transit, so restrict inbound access to Gateway/client IPs in the cloud firewall where possible.

From the copied project on the distributor server, run the installer without arguments. It detects the public IPv4 address using two independent reflectors (`api.ipify.org` and `checkip.amazonaws.com`) and deploys at `http://DETECTED_PUBLIC_IP:8787`:

```bash
cd /opt/claude-gateway/project/docker/license-issuer
./docker_install.sh
```

If both reflectors succeed, they must agree. If one is unavailable, the other result is used and reported. If neither succeeds or their results disagree, deployment stops before changing `.env` or creating/changing secrets; supply the publicly reachable address explicitly instead:

```bash
./docker_install.sh --public-url http://203.0.113.10:8787
```

The explicit override accepts an IPv4/IPv6 address and port over HTTP; DNS names and HTTPS are not accepted. IPv6 is currently supported through this explicit option only. The installer sets `ISSUER_ISSUER` and the published host port to the canonical origin, builds PostgreSQL and the issuer, and probes readiness locally. Open TCP port `8787` (or the port chosen in the override) in the cloud firewall/security group. No DNS record, Caddy container, certificate or HTTPS edge is used.

The script does not replace the whole `.env`; it updates only the issuer origin/bind/host-port settings. It never overwrites an existing database password or signing key. If the public IP or port changes, update each Gateway's `LICENSE_ISSUER` and `LICENSE_SERVER_URL` to match. Since `ISSUER_ISSUER` is also the signed JWS `iss`, changing it invalidates previously issued licenses until they are reactivated/reissued. `ISSUER_AUDIENCE` must match `LICENSE_AUDIENCE`. Keep `license_signing_private_key` only on the issuer host. The public PEM is delivered to Gateway installations as `license_public_key`.

Manual Compose start (after setting the detected/public IP in `.env` and keeping the issuer bound on the public interface):

```bash
docker compose --env-file .env up -d --build --wait
```

`docker_uninstall.sh` stops services and retains the database volume and key files by default. Destructive database removal requires the explicit `docker_uninstall.sh --purge --yes`; this removes PostgreSQL data but retains the secrets directory.

Check service readiness (including a real PostgreSQL query):

```bash
curl -fsS http://127.0.0.1:8787/healthz
curl -fsS http://DETECTED_PUBLIC_IP:8787/public-key
```

Only `/healthz` and `/public-key` are public. Activation, refresh, and status require a provisioned instance-specific Bearer key.

`/healthz` returns HTTP 503 when the database is unavailable, so Docker marks the issuer unhealthy instead of advertising readiness while it cannot persist licenses.

## Provision a Customer Instance

First deploy the customer Gateway and read its stable instance ID from `GET /api/admin/license/status`. It is persisted in the Gateway PostgreSQL database as `license_instance_identity`; preserve that database volume. A container ID, IP address, hostname, or newly generated UUID is not a substitute.

Create an API credential bound to that customer, exact instance ID, and application:

```bash
docker compose --env-file .env exec issuer node issuer.mjs provision-client \
  --customer-id CUSTOMER_ID \
  --instance-id INSTANCE_UUID \
  --application-id claude-gateway
```

The command outputs the raw `gwk_...` API key once. The database stores only its SHA-256 hash. Deliver the key through a secret channel and install it as the customer's Gateway `SECRETS_DIR/license_api_key`. Never reuse the same key across customer instances.

Create an activation code with the same identity:

```bash
docker compose --env-file .env exec issuer node issuer.mjs create-code \
  --customer-id CUSTOMER_ID \
  --instance-id INSTANCE_UUID \
  --application-id claude-gateway \
  --users 100 \
  --accounts 500 \
  --ttl-sec 86400 \
  --license-term-sec 31536000
```

`CUSTOMER_ID` is the distributor's internal customer identifier. `INSTANCE_UUID` must exactly match the Gateway response. `users` and `accounts` are optional limits. `ttl-sec` controls how long the one-time activation code can be redeemed; `license-term-sec` sets its fixed entitlement end date. Refresh may extend the short online lease but cannot exceed the fixed entitlement date. The command prints the activation code and expiry metadata once; provide it to the customer securely.

The customer Gateway needs these non-secret environment values:

```dotenv
LICENSE_MODE=online
LICENSE_ISSUER=http://DETECTED_PUBLIC_IP:8787
LICENSE_AUDIENCE=claude-gateway
LICENSE_SERVER_URL=http://DETECTED_PUBLIC_IP:8787/v1/license
LICENSE_TIMEOUT_MS=8000
LICENSE_CLOCK_SKEW_SEC=60
```

Install the issuer's public PEM in `SECRETS_DIR/license_public_key` and the per-instance API key in `SECRETS_DIR/license_api_key`, then recreate the Gateway container. Do not deliver the signing private key. In the customer console, enter the one-time code under **System → License Status**. Issuer-side activation checks the API identity against the activation code, so a code for another customer/instance/application is rejected without being consumed.

## Credential and License Operations

Rotate a customer's API credential:

```bash
docker compose --env-file .env exec issuer node issuer.mjs rotate-client \
  --customer-id CUSTOMER_ID --instance-id INSTANCE_UUID --application-id claude-gateway
```

Rotation immediately invalidates the old key. Update the Gateway `license_api_key` secret and recreate its container. Revoke only the client's API credential (the already-issued license record remains):

```bash
docker compose --env-file .env exec issuer node issuer.mjs revoke-client \
  --customer-id CUSTOMER_ID --instance-id INSTANCE_UUID --application-id claude-gateway
```

Revoking the client credential prevents that Gateway from refreshing or checking status; it is distinct from revoking the license itself. Revoke a license by ID to also revoke its outstanding refresh tokens:

```bash
docker compose --env-file .env exec issuer node issuer.mjs revoke --license-id LICENSE_UUID
```

List issuer license metadata (including fixed entitlement end date):

```bash
docker compose --env-file .env exec issuer node issuer.mjs list
```

## Persistence and Key Management

- `docker compose down` stops services and preserves the issuer PostgreSQL volume.
- Do not use `docker compose down -v` for routine maintenance; it deletes customer records, activations, and revocation state.
- Back up the PostgreSQL volume, `.env`, signing private key, and database password using encrypted off-host storage.
- Replacing the RSA key requires a planned public-key rotation on every Gateway; otherwise existing signed licenses fail verification.
- If a Gateway loses its PostgreSQL data and creates a new instance ID, provision a new credential and activation code for that new identity.
- On the first schema upgrade from an issuer database that predates fixed entitlement dates, existing licenses are conservatively assigned their then-current `expires_at` as the fixed entitlement end. They will not silently gain a longer commercial term. Pending activation codes created under older schemas may also lack the required instance binding and should be reissued. Review `node issuer.mjs list`; reissue any customer license/code whose agreement allows a later end date.
- A customer who controls its own source, image, Docker daemon, host root, and database can modify local enforcement. Stronger commercial control requires core value decisions to remain on distributor-controlled remote infrastructure; local licensing is not absolute tamper-proof DRM.
