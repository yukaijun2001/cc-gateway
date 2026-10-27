# Claude Gateway Rebuild

## Container deployment

The complete deployment lives in [`docker/`](docker/README.md), including
PostgreSQL, Redis, Kafka-compatible Redpanda, Elasticsearch/Kibana, TLS sidecar,
HTTP log indexing, read-only Docker metrics, and a Caddy HTTPS entry point.

```sh
./docker_install.sh --domain console.example.com
# Or: ./docker_install.sh --public-url http://SERVER_IP
./docker_uninstall.sh
```

Default uninstall retains database/data volumes and secrets. `--purge --yes`
explicitly removes this project's data volumes. All five requested accounts
are initialized on a fresh database; upgrades preserve existing passwords.
Existing local JSON data is not automatically imported. See
[`docker/VALIDATION.md`](docker/VALIDATION.md) for actual verification results
and remaining dependencies; deployment does not imply every upstream business
integration is configured.

Local reconstruction of the captured Claude Gateway console. The local app is
in `src/`; the captured site remains in `mirror/` and is treated as read-only.

## Run

```sh
./start.sh
./stop.sh
```

The server defaults to `http://127.0.0.1:3000`. Set `PORT` or `HOST` when
starting it to change the listener. Runtime state and logs are kept in
`src/.data/`.

## Layout

- `src/`: frontend assets, backend implementation, build inputs, and tests.
- `src/tests/`: backend, frontend, HTTP tests, and shared test support.
- `mirror/`: active captured-site baseline; do not edit its contents.
- `scripts/`: reusable rebuild and verification CLIs. Their root-level command
  paths are kept stable; see `scripts/README.md`.
- `docs/`: API contracts, architecture notes, comparisons, research notes, and
  generated reports.
- `archive/`: dated mirror, original source archives, and server snapshots.

Run app checks from `src/` with `npm run verify:source`, `npm run verify:fresh`,
`npm run verify:backend`, `npm run verify:console`, or `npm run verify:api`.
See [docs/README.md](docs/README.md) for documentation and evidence entry points.
