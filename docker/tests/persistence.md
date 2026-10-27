# Retained-volume reinstall test

`persistence.mjs` verifies PostgreSQL and Redis data across a default uninstall
and reinstall. It does not run installation or uninstallation itself. Use an
isolated Compose project. The default uninstall must retain its volumes; do not
use `--purge` for this test.

The script needs the gateway's Docker environment and secrets. Since test tools
are not packaged in the production image, copy this standalone test into the
running gateway, then invoke it through the existing entrypoint. Replace the
Compose invocation below with the same project, environment file, context and
compose-file arguments used to install the isolated project.

```sh
# From the project's root, on the host:
docker compose -f docker/compose.yml --env-file docker/.env cp \
  docker/tests/persistence.mjs gateway:/tmp/persistence.mjs
docker compose -f docker/compose.yml --env-file docker/.env exec -T gateway \
  node /app/docker-entrypoint.mjs node /tmp/persistence.mjs prepare \
  > persistence-manifest.json
```

`prepare` creates one unique setting through authenticated HTTP, confirms its
value with PostgreSQL SQL, writes a unique Redis key **without a TTL**, and
confirms all five retained account identities are unique. Stdout contains only
the JSON manifest; progress goes to stderr. The manifest contains random marker
values and public account identifiers, not passwords, session tokens or
connection URLs. Preserve it on the host before removing the container.

After a successful default uninstall and reinstall using the same Compose
project, secrets and volumes, copy the script again and check the saved data:

```sh
docker compose -f docker/compose.yml --env-file docker/.env cp \
  docker/tests/persistence.mjs gateway:/tmp/persistence.mjs
docker compose -f docker/compose.yml --env-file docker/.env exec -T gateway \
  node /app/docker-entrypoint.mjs node /tmp/persistence.mjs check - \
  < persistence-manifest.json
docker compose -f docker/compose.yml --env-file docker/.env exec -T gateway \
  node /app/docker-entrypoint.mjs node /tmp/persistence.mjs cleanup - \
  < persistence-manifest.json
```

`check` verifies the exact marker through HTTP, SQL and Redis, confirms the
Redis TTL remains `-1`, logs in as all five roles, and checks stable IDs plus
absence of duplicate login records or duplicate supplier projections.

`cleanup` uses both the UUID-scoped key and its original value. It removes no
other setting/cache key and refuses to remove markers changed by an operator.
Cleanup is idempotent. Every phase logs out its temporary sessions. A failed
check retains markers for diagnosis; run cleanup afterward. A failed prepare
attempts to roll back any partial marker writes. Nonzero exit means failure.

Local behavioral tests (mocked database/cache adapters, no Docker changes):

```sh
node --test docker/tests/persistence.test.mjs
```
