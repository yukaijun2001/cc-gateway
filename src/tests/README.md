# Tests

- `backend/`: backend service, persistence, route, and adapter checks.
- `frontend/`: captured bundle source and console UI behavior checks.
- `http/`: API contracts, HTTP policy, routing, and production smoke checks.
- `support/`: local upstream and rendering fixtures shared by tests.

Run the maintained suites from `src/` with the matching `npm run verify:*`
script. The server remains at the `src/` root so runtime entry points do not
depend on test layout.
