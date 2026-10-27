# Backend API Inventory (static contract proposal)

Machine-readable proposal generated from the shipped client. The JSON block below is authoritative; extract it by removing the opening/closing `json` fence. `observed` refers to the cited runtime evidence: the historical vendor/standard session, immutable anonymous capture, and the 2026-10-23 vendor/admin task supplement. Other roles remain unverified on the target.

## Evidence

- Wrapper `V`/`DI`: bundle lines 11440-11558 of the 2026-10-09 build and 11433-11560 of the 2026-10-17 build; `V` prefixes `/api`, sends bearer/cookie, retries refresh once on 401; `DI` parses text.
- Current bundle: `mirror/_pretty/index-CSkK2mlg.js` sha256 `4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3`.
- Client call census: `docs/census/api-calls-20261017.tsv` (160 double-quoted `Q("/...")` call sites, 108 unique paths).
- The census misses template-literal call sites; the ones this inventory adds were read directly from the bundle, for example `mirror/_pretty/index-CSkK2mlg.js:28756` `return Q(\`${Du(e)}/sessions\`)` with `const Du = e => \`/admin/docker-console/${e}\`;` at line 28746.
- Runtime fixture details: `docs/runtime-api-contracts.md` and `docs/fixtures/*.json`.

## 2026-10-17 build delta

The 2026-10-17 bundle adds 28 method/path pairs (ids 236-263). Every one of them was answered `404 not_found` by the reconstructed server before this pass; the status column now records what the reconstruction answers with:

- Local persisted contracts include archived-account reads, task start/poll/cancel for proxy tests and vendor usage, proxy error settings, `/auth/features`, and `/clients/:id/ips`. Docker account sessions, lifecycle operations and stdout/stderr logs now call the configured isolated runtime controller; missing controller credentials return 503 rather than fabricated success. The API contract suite uses an authenticated local HTTP controller fixture, not Docker Engine evidence.
- Remaining explicit rejections: model-mapping writes409, interactive Docker PTY/REPL409 (not implemented by the fixed inference runtime), unavailable runtime dependency503, unknown reauthorization runs404. Proxy connectivity performs real requests; nonempty quality runs remain failed with a recorded evidence gap because private speed-test endpoints are unknown. Vendor usage aggregates actual local records asynchronously.
- Billing routes are no longer filtered out by product scope. Billing failures and pricing-expression preview are implemented locally against the visible form contract; private target evaluator equivalence is not proved.

Eleven endpoints of the 2026-10-09 census are no longer called by this bundle; they are listed in `retired_in_new_build` and remain served for backwards compatibility.

```json
{
  "schema": "rebuild.backend-api-inventory/v1",
  "generated_from": {
    "bundle": "mirror/_pretty/index-CSkK2mlg.js",
    "bundle_sha256": "4f88be2ed83ec3c143029551e3c3cf53237cef2fa66ffc816d86dadb074b4fa3",
    "route_map": "docs/route-api-map.md",
    "client_census": "docs/census/api-calls-20261017.tsv",
    "previous_build": {
      "bundle": "mirror/_pretty/index-BWX3RG5e.js",
      "bundle_sha256": "477312b488627600aa6632b54e0ffbd70f679f53d8c930a9d39446c17c71e4ca",
      "endpoints": 235
    }
  },
  "scope": {
    "unique_method_endpoint_expressions": 263,
    "call_sites": "160 double-quoted Q() call sites enumerated in docs/census/api-calls-20261017.tsv plus template-literal Q() call sites read directly from the bundle",
    "observed_role": "vendor / vendor_role=standard",
    "observed_date": "2026-10-17",
    "runtime_supplement": {
      "observed_role": "vendor / vendor_role=admin",
      "observed_date": "2026-10-23",
      "endpoint_ids": [
        252,
        253,
        254,
        259,
        260,
        261
      ]
    }
  },
  "confidence_legend": {
    "observed": "Observed response/status in authorized runtime or immutable mirror capture; fixture cited.",
    "inferred": "Static shipped-client construction/consumer establishes a likely shape, but no authorized server response.",
    "unknown": "Endpoint was found statically, but request/response details are not recoverable without runtime/server evidence."
  },
  "limitations": [
    "Dynamic expressions and minified owner names remain unresolved.",
    "HTTP status and server validation are unknown unless explicitly observed; entries carrying expected_status record the status this reconstruction answers with, not an observed upstream status.",
    "Do not send credential-bearing import, OAuth, proxy, billing, or write requests solely from this inventory.",
    "This inventory does not claim complete backend implementation or database semantics.",
    "Entries without a build field come from the 2026-10-09 census of index-BWX3RG5e.js; entries with build=4f88be2e are the 2026-10-17 delta and are the only ones whose absence would break the shipped client."
  ],
  "endpoints": [
    {
      "id": 1,
      "method": "GET",
      "path": "/auth/methods",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11601",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "methods:string[]"
        ],
        "fixture": "captured anonymous body in mirror",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 2,
      "method": "POST",
      "path": "/auth/send-code",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11608",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "email"
          ],
          "raw": "email: t"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "isNewUser:boolean"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 3,
      "method": "POST",
      "path": "/auth/verify-code",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11616",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "email",
            "code"
          ],
          "raw": "email: t, code: r"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "accessToken?:string",
          "user?:object",
          "needsUsername?:boolean",
          "verifiedToken?:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 4,
      "method": "POST",
      "path": "/auth/complete-register",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11633",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "email",
            "username",
            "verifiedToken",
            "invite_code"
          ],
          "raw": "email: t, username: r, verifiedToken: n, invite_code: i || void 0"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "accessToken:string",
          "user:object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 5,
      "method": "POST",
      "path": "/auth/login",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11647",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "email",
            "password"
          ],
          "raw": "email: t, password: r"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "accessToken:string",
          "user:object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 6,
      "method": "POST",
      "path": "/auth/register-password",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11659",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "email",
            "username",
            "password",
            "invite_code"
          ],
          "raw": "email: t, username: r, password: n, invite_code: i || void 0"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "accessToken:string",
          "user:object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 7,
      "method": "POST",
      "path": "/auth/logout",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11673",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "unknown/ignored"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 8,
      "method": "GET",
      "path": "/auth/me",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11681,11696",
        "owner": "[top-level]",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "user object",
        "fields": [
          "id",
          "username",
          "email",
          "role",
          "vendor_role",
          "can_view_pool_accounts",
          "permissions",
          "status"
        ],
        "fixture": "docs/fixtures/auth-me.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 9,
      "method": "GET",
      "path": "/api/public/console-identifier",
      "api_prefix": "none (path already /api)",
      "source": {
        "line": "14331",
        "owner": "PI",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "value:string"
        ],
        "fixture": "captured anonymous body in mirror",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 10,
      "method": "POST",
      "path": "/auth/admin-login",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "15320",
        "owner": "pq",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "identifier",
            "email",
            "password"
          ],
          "raw": "identifier: e, email: e, password: r"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "accessToken:string",
          "user:object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 11,
      "method": "POST",
      "path": "/api/public/key-usage",
      "api_prefix": "none (path already /api)",
      "source": {
        "line": "16744,16822",
        "owner": "Zq",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "token"
          ]
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 12,
      "method": "POST",
      "path": "/api/public/key-usage/timeline",
      "api_prefix": "none (path already /api)",
      "source": {
        "line": "16774",
        "owner": "Zq",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "token?",
            "time_search_start?",
            "time_search_end?",
            "granularity?"
          ]
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 13,
      "method": "POST",
      "path": "/api/public/key-usage/logs",
      "api_prefix": "none (path already /api)",
      "source": {
        "line": "16802",
        "owner": "Zq",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "token",
            "cursor?",
            "time_search_start?",
            "time_search_end?"
          ]
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 14,
      "method": "PATCH",
      "path": "/auth/me",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "21416",
        "owner": "dW",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "username"
          ],
          "raw": "username: v"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "user object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 15,
      "method": "GET",
      "path": "/clients?include_deleted=1",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "15813",
        "owner": "$q",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "include_deleted=1"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "array",
        "fields": [],
        "fixture": "docs/fixtures/clients.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 16,
      "method": "GET",
      "path": "/me/usage?${Be}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "15838",
        "owner": "$q",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "granularity",
          "since",
          "until",
          "created_at",
          "client_id",
          "model",
          "owner_user_id"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 500,
        "shape": "error object",
        "fields": [
          "error:string"
        ],
        "fixture": "docs/fixtures/usage-error.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 17,
      "method": "GET",
      "path": "/me/logs?${at}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "15852",
        "owner": "$q",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit=50",
          "client_id",
          "blocked",
          "since",
          "until",
          "model",
          "owner_user_id",
          "cursor_at",
          "cursor_id"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "items:array",
          "cursor:null|string"
        ],
        "fixture": "docs/fixtures/logs.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 18,
      "method": "GET",
      "path": "/me/dashboard?window=${t}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "18304",
        "owner": "hK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "window"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "window",
          "modelTrend"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 19,
      "method": "GET",
      "path": "/clients",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "18738,19391",
        "owner": "NK, vK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items?:array or array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 20,
      "method": "GET",
      "path": "/me/logs?${S.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "18751",
        "owner": "vK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit=50",
          "client_id",
          "blocked",
          "cursor_at",
          "cursor_id"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array",
          "cursor:null|string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 21,
      "method": "PATCH",
      "path": "/clients/${e.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19252",
        "owner": "kK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "N) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "unknown/ignored"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 22,
      "method": "GET",
      "path": "/groups",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19407",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 23,
      "method": "POST",
      "path": "/clients",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19429",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "name"
          ],
          "raw": "name: ie"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items?:array or array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 24,
      "method": "DELETE",
      "path": "/clients/${j.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19449",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "unknown/ignored"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 25,
      "method": "POST",
      "path": "/clients/${ie.id}/${qe?\"enable\":\"disable\"}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19469",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "unknown/ignored"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 26,
      "method": "POST",
      "path": "/clients/${R.id}/rotate",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19487",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "token:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 27,
      "method": "GET",
      "path": "/me/billing",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19999",
        "owner": "FK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "billing object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 28,
      "method": "GET",
      "path": "/subscription/pending",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "20286",
        "owner": "GK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "pending:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 29,
      "method": "GET",
      "path": "/plans",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "20478,20651",
        "owner": "QK, WK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "plans/items array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 30,
      "method": "GET",
      "path": "/subscription",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "20478",
        "owner": "WK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "subscription object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 31,
      "method": "GET",
      "path": "/me/dashboard?window=7d",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "20478",
        "owner": "WK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 32,
      "method": "POST",
      "path": "/subscription/preview",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "20646",
        "owner": "QK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "plan_id"
          ],
          "raw": "plan_id: e"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "preview object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 33,
      "method": "POST",
      "path": "/subscription/subscribe",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "20669",
        "owner": "QK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "plan_id",
            "pay_type",
            "...r"
          ],
          "raw": "plan_id: e, pay_type: j, ...r ? { out_trade_no: r } : {}"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "order/payment object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 34,
      "method": "POST",
      "path": "/subscription/activate",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "21110",
        "owner": "lW",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "r) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "unknown/ignored"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 35,
      "method": "GET",
      "path": "/subscription/order/${encodeURIComponent(n)}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "21141,21170",
        "owner": "lW",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "order object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 36,
      "method": "POST",
      "path": "/clients/${k}/suspend",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51971",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 37,
      "method": "POST",
      "path": "/clients/${k}/activate",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51984",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 38,
      "method": "GET",
      "path": "/admin/oauth-accounts/model-usage?${v}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "26715",
        "owner": "o4",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "account_ids?",
          "since?",
          "until?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "model usage object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 39,
      "method": "POST",
      "path": "/admin/oauth-accounts/${t}/reauthorize",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39560",
        "owner": "kQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [],
          "raw": ""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 40,
      "method": "POST",
      "path": "/admin/oauth-accounts/${t}/reauthorize/exchange",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39583",
        "owner": "kQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "code"
          ],
          "raw": "code: h.trim()"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 41,
      "method": "GET",
      "path": "/admin/oauth-accounts/${e}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39811",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "account object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 42,
      "method": "GET",
      "path": "/admin/oauth-accounts/${e}/session-slots",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39856",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "slots array/object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 43,
      "method": "GET",
      "path": "/admin/oauth-accounts/${e}/disguise-status",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39863",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "disguise status object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 44,
      "method": "PATCH",
      "path": "/admin/oauth-accounts/${f.account.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39874,40043,40081,40105",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "status"
          ],
          "raw": "status: Se"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 45,
      "method": "POST",
      "path": "/admin/oauth-accounts/${f.account.id}/refresh",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39901",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "force"
          ],
          "raw": "force: Se"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 46,
      "method": "POST",
      "path": "/admin/oauth-accounts/${f.account.id}/pull-identity",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39940",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 47,
      "method": "POST",
      "path": "/admin/oauth-accounts/${f.account.id}/refresh-usage",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39963",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 48,
      "method": "POST",
      "path": "/admin/oauth-accounts/${f.account.id}/clear-error",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39987",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 49,
      "method": "DELETE",
      "path": "/admin/oauth-accounts/${f.account.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "40012",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 50,
      "method": "POST",
      "path": "/admin/oauth-accounts/${f.account.id}/inference-backend",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "40142",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "inference_backend"
          ],
          "raw": "inference_backend: Se"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 51,
      "method": "DELETE",
      "path": "/admin/oauth-accounts/${f.account.id}/disguise-template",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "40170",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 52,
      "method": "PUT",
      "path": "/admin/oauth-accounts/${f.account.id}/cc-template",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "40193",
        "owner": "MQ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "template_id"
          ],
          "raw": "template_id: Se"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 53,
      "method": "POST",
      "path": "/admin/oauth-accounts/import-by-session-key/proxy-preview",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "41793,42292,47873",
        "owner": "cZ, hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "session_key_count",
            "inference_backend"
          ],
          "raw": "session_key_count: Ht.length, inference_backend: Wt"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 54,
      "method": "POST",
      "path": "/admin/oauth-accounts/auth-url",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "41911",
        "owner": "cZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "...al",
            "provider",
            "oauth_flow",
            "setup_token",
            "name",
            "inference_backend",
            "...o",
            "..._a"
          ],
          "raw": "...al(), provider: p, oauth_flow: P === \"setup_token\" ? \"setup_token\" : \"login\", name: de || null, inference_backend: Wt, ...o ? {} : { options: st }, ..._a()"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 55,
      "method": "POST",
      "path": "/admin/oauth-accounts/exchange",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "41990",
        "owner": "cZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "code",
            "pending_state",
            "name",
            "inference_backend",
            "cc_template_id",
            "...al",
            "...bs"
          ],
          "raw": "code: J, pending_state: ye, name: de || void 0, inference_backend: Wt, cc_template_id: p === \"anthropic\" ? Fh(Gr) : void 0, ...al(), ...bs()"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 56,
      "method": "POST",
      "path": "/admin/oauth-accounts/import-rt",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "42024",
        "owner": "cZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "name",
            "refresh_token",
            "access_token",
            "inference_backend",
            "...al",
            "cc_template_id",
            "..._a",
            "...bs"
          ],
          "raw": "name: de.trim(), refresh_token: ie.trim(), access_token: Ye.trim() || void 0, inference_backend: Wt, ...al(), cc_template_id: Fh(Gr), ..._a(J, Ze), ...bs()"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 57,
      "method": "POST",
      "path": "/admin/oauth-accounts/api-key",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "42093",
        "owner": "cZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "name",
            "provider",
            "api_base_url",
            "api_key",
            "simulate_fingerprint",
            "inference_backend",
            "..._a",
            "...al",
            "...bs"
          ],
          "raw": "name: de.trim(), provider: p, api_base_url: lt.trim(), api_key: ge.trim(), simulate_fingerprint: ir, inference_backend: Wt, ..._a(J, Ze), ...al(), ...bs()"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 58,
      "method": "POST",
      "path": "/admin/oauth-accounts/import-by-session-key/batch",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "42132,42195",
        "owner": "cZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "$3({ sessionKeys: J, outboundProxyMode: B, outboundProxyId: _, assignedProxyIds: B === \"auto\" ? W.map(Ze => Ze.proxy.id) : void 0, ccTemplat"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 59,
      "method": "POST",
      "path": "/admin/outbound-proxies/${J.id}/test",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "42268",
        "owner": "cZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [],
          "raw": ""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 60,
      "method": "POST",
      "path": "/admin/outbound-proxies/test-all",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "42311,46187,47908",
        "owner": "IZ, cZ, hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "inference_backend"
          ],
          "raw": "inference_backend: Wt"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 202,
        "shape": "JSON object",
        "fields": [
          "run:object"
        ]
      },
      "notes": "Current target client Vk/293-Uee consumes an asynchronous run. Legacy route starts connectivity over all/active proxies; disable-failed performs a second check after 2s. Nonempty target response remains unobserved.",
      "expected_status": 202
    },
    {
      "id": 61,
      "method": "GET",
      "path": "/admin/oauth-accounts/usage-windows?ids=${encodeURIComponent(ct.join(\",\"))}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43733",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "ids"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "usage_windows object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 62,
      "method": "GET",
      "path": "/admin/oauth-accounts/usage-windows/all",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43761",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "usage_windows:object",
          "total_accounts:number",
          "generated_at:string"
        ],
        "fixture": "docs/fixtures/oauth-usage-windows-all.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 63,
      "method": "GET",
      "path": "/admin/oauth-accounts/today-summary",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43782",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "total_cost:number",
          "request_count:number",
          "cache hit counters"
        ],
        "fixture": "docs/fixtures/oauth-today-summary.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 64,
      "method": "GET",
      "path": "/admin/oauth-accounts/pool-summary",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43786",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "nested scopes",
        "fields": [
          "global:{rpm:number,concurrent:number,available_accounts:number,total_accounts:number}",
          "own:{rpm:number,concurrent:number,available_accounts:number,total_accounts:number}",
          "pool:{available_accounts:number,total_accounts:number}",
          "can_view_pool_accounts:boolean",
          "generated_at:string"
        ],
        "fixture": "docs/fixtures/oauth-pool-summary.json"
      },
      "notes": "Shape is a hard client contract: index-CSkK2mlg.js:44723 (can_view_pool_accounts), 45879 (E.pool.available_accounts) and 45883 (E.own.available_accounts). A flat payload leaves E.pool undefined, throws \"Cannot read properties of undefined (reading 'available_accounts')\" and unmounts every route that renders through /admin/accounts. Only vendor sessions call this endpoint (r = si(e) at 44873)."
    },
    {
      "id": 65,
      "method": "GET",
      "path": "/admin/oauth-accounts/effective-capacity",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43801",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "effective_* counts",
          "collected_at:string",
          "oldest_utilization_updated_at:null|string"
        ],
        "fixture": "docs/fixtures/oauth-effective-capacity.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 66,
      "method": "GET",
      "path": "/admin/oauth-accounts/bulk-refresh/${Z.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43849",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 67,
      "method": "GET",
      "path": "/admin/oauth-accounts/bulk-inference-backend/${ot.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43868",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 68,
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-system-rewrite",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44031",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "account_ids",
            "mode",
            "enabled",
            "rules"
          ],
          "raw": "account_ids: er.map(I => I.id), mode: rr, enabled: kt, rules: ir"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 69,
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-update",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44082",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "account_ids",
            "updates"
          ],
          "raw": "account_ids: er.map(De => De.id), updates: I"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 70,
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-assign-owner",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44100",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "account_ids",
            "owner_user_id"
          ],
          "raw": "account_ids: er.map(I => I.id), owner_user_id: Jr || null"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 71,
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-delete",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44138",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "ids"
          ],
          "raw": "ids: er.map(Ge => Ge.id)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 72,
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-refresh",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44175",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "account_ids",
            "include_disabled",
            "force"
          ],
          "raw": "account_ids: er.map(Tt => Tt.id), include_disabled: De, force: I"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 73,
      "method": "GET",
      "path": "/admin/oauth-accounts/bulk-refresh/${Ge.run_id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44184",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "run/progress object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 74,
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-inference-backend",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44220",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "account_ids",
            "target_backend"
          ],
          "raw": "account_ids: er.map(Al => Al.id), target_backend: I"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 75,
      "method": "GET",
      "path": "/admin/oauth-accounts/bulk-inference-backend/${Er.run_id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44227",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "run/progress object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 76,
      "method": "GET",
      "path": "/admin/oauth-accounts/bulk-inference-backend/${ta}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "44232",
        "owner": "kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 77,
      "method": "GET",
      "path": "/admin/outbound-proxies?${Ie.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46005",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "page?",
          "limit?",
          "q?",
          "status?",
          "inference_backend?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "proxies:array",
          "total:number",
          "page:number",
          "limit:number"
        ],
        "fixture": "docs/fixtures/admin-outbound-proxies.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 78,
      "method": "PATCH",
      "path": "/admin/outbound-proxies/${ue.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46052",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "status"
          ],
          "raw": "status: Ne"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 79,
      "method": "GET",
      "path": "/admin/outbound-proxies/${ue.id}/vendor-grants",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46072",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "vendor grants object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 80,
      "method": "PUT",
      "path": "/admin/outbound-proxies/${ge.id}/vendor-grants",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46087",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "vendor_ids",
            "proxy_assign_once"
          ],
          "raw": "vendor_ids: At, proxy_assign_once: rr"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 81,
      "method": "POST",
      "path": "/admin/outbound-proxies/delete-batch",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46122",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "ids",
            "account_action"
          ],
          "raw": "ids: Ne, account_action: ue"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 82,
      "method": "POST",
      "path": "/admin/outbound-proxies/${ue.id}/test",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46155",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [],
          "raw": ""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 83,
      "method": "POST",
      "path": "/admin/outbound-proxies/test-all-disable-failed",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46210",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [],
          "raw": ""
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 202,
        "shape": "JSON object",
        "fields": [
          "run:object"
        ]
      },
      "notes": "Current target client Vk/293-Uee consumes an asynchronous run. Legacy route starts connectivity over all/active proxies; disable-failed performs a second check after 2s. Nonempty target response remains unobserved.",
      "expected_status": 202
    },
    {
      "id": 84,
      "method": "POST",
      "path": "/admin/outbound-proxies/import",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46233",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "text"
          ],
          "raw": "text: ue"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "imported:number",
          "failed:number",
          "errors:array",
          "tested:boolean"
        ]
      },
      "notes": "2026-10-23 vendor/admin invalid-proxy import returned imported0/failed1/errors[{line,input,error}]/tested:true and left the list empty. No proxies/rejected field. Local successful import only proves connectivity; target upload-quality gate remains unresolved.",
      "runtime_evidence": {
        "file": "../../artifacts/target-console-audit-20261023-192520/proxy-task-runtime-evidence.json",
        "principal": "vendor / vendor_role=admin"
      }
    },
    {
      "id": 85,
      "method": "GET",
      "path": "/admin/outbound-proxies?limit=1000&available_for_binding=1",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49128",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit=1000",
          "available_for_binding=1",
          "inference_backend",
          "q?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 86,
      "method": "GET",
      "path": "/admin/outbound-proxies?${vr.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84510",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "page?",
          "limit?",
          "q?",
          "status?",
          "available_for_binding?",
          "inference_backend?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 87,
      "method": "GET",
      "path": "/admin/cc-disguise-templates",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "39866,41710,49126,50405,84458",
        "owner": "Bee, MQ, a_e, cZ, wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 88,
      "method": "GET",
      "path": "/admin/account-policy-templates",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "41725,47445,84458",
        "owner": "a_e, cZ, nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 89,
      "method": "DELETE",
      "path": "/admin/account-policy-templates/${j.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "47495",
        "owner": "nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 90,
      "method": "POST",
      "path": "/admin/account-policy-templates/${j.id}/set-default",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "47505",
        "owner": "nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 91,
      "method": "GET",
      "path": "/admin/sk-onboarding/queue?status=${on.join(\",\")}&page=${v}&page_size=100${rt}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49126",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "status",
          "page",
          "page_size=100",
          "cursor?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/queue:array",
          "pagination?"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 92,
      "method": "GET",
      "path": "/admin/sk-onboarding/tasks",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49126",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/tasks:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 93,
      "method": "GET",
      "path": "/admin/sk-onboarding/runs?limit=200",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49126",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/runs:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 94,
      "method": "GET",
      "path": "/admin/sk-onboarding/queue-events?limit=200",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49126",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/events:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 95,
      "method": "POST",
      "path": "/admin/sk-onboarding/queue",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49187",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "session_keys",
            "task_id"
          ],
          "raw": "session_keys: At, task_id: me || null"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 96,
      "method": "POST",
      "path": "/admin/sk-onboarding/queue/${Z.id}/prebind",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49205",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 97,
      "method": "POST",
      "path": "/admin/sk-onboarding/queue/retry",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49221",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "ids",
            "rebind_proxy"
          ],
          "raw": "ids: Q, rebind_proxy: Ke"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 98,
      "method": "POST",
      "path": "/admin/sk-onboarding/queue/delete",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49253",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "ids"
          ],
          "raw": "ids: Z"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 99,
      "method": "DELETE",
      "path": "/admin/sk-onboarding/queue/${Z.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49272",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 100,
      "method": "PATCH",
      "path": "/admin/sk-onboarding/queue/${q.id}/config",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49285",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "qe) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 101,
      "method": "DELETE",
      "path": "/admin/sk-onboarding/tasks/${Z}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "49326",
        "owner": "Bee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 102,
      "method": "GET",
      "path": "/admin/tls-profiles",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50417,51002,51035",
        "owner": "Nee, wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 103,
      "method": "GET",
      "path": "/admin/cc-disguise-templates/system/default",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50433",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 104,
      "method": "GET",
      "path": "/admin/cc-disguise-templates/${Oe.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50442",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 105,
      "method": "PATCH",
      "path": "/admin/cc-disguise-templates/${v.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50479",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "We) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 106,
      "method": "POST",
      "path": "/admin/cc-disguise-templates",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50485",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "We) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 107,
      "method": "POST",
      "path": "/admin/cc-disguise-templates/${Oe.id}/clone",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50499",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [],
          "raw": ""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 108,
      "method": "POST",
      "path": "/admin/cc-disguise-templates/${Oe.id}/set-default",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50516",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 109,
      "method": "DELETE",
      "path": "/admin/cc-disguise-templates/${U.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "50535",
        "owner": "wee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 110,
      "method": "POST",
      "path": "/admin/tls-profiles",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51116",
        "owner": "Nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "U) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 111,
      "method": "PATCH",
      "path": "/admin/tls-profiles/${le.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51120",
        "owner": "Nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "U) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 112,
      "method": "PATCH",
      "path": "/admin/tls-profiles/${f}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51126",
        "owner": "Nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "U) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 113,
      "method": "DELETE",
      "path": "/admin/tls-profiles/${Y.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51142",
        "owner": "Nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 114,
      "method": "GET",
      "path": "/admin/vendors",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "15821,43782,46072,84436,85636",
        "owner": "$q, IZ, a_e, d_e, kZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 403,
        "shape": "error object",
        "fields": [
          "error:string"
        ],
        "fixture": "docs/fixtures/vendors-error.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 115,
      "method": "GET",
      "path": "/admin/vendors?include_usage=true",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84440",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "include_usage=true"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 116,
      "method": "PATCH",
      "path": "/admin/vendors/${qt.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84555",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "proxy_ids",
            "proxy_assign_once"
          ],
          "raw": "proxy_ids: Wr, proxy_assign_once: _n"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 117,
      "method": "POST",
      "path": "/admin/vendors",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84587",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "username",
            "email",
            "password",
            "...a"
          ],
          "raw": "username: Me.trim(), email: Je.trim(), password: me, ...a ? {} : { vendor_role: o, parent_vendor_id: o === \"admin\" ? null : d || null, policy_template_ids: We, cc_template_ids: Q, group_ids: Ke, can_view_pool_accounts: qe }"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 118,
      "method": "PATCH",
      "path": "/admin/vendors/${A.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84605",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "email",
            "status",
            "...a"
          ],
          "raw": "email: Je.trim(), status: q, ...a ? {} : { vendor_role: o, parent_vendor_id: o === \"admin\" ? null : d || null, policy_template_ids: We, cc_template_ids: Q, group_ids: Ke, can_view_pool_accounts: qe }"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 119,
      "method": "POST",
      "path": "/admin/vendors/${A.id}/password",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84622",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "password"
          ],
          "raw": "password: me"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 120,
      "method": "DELETE",
      "path": "/admin/vendors/${oe.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84647",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 121,
      "method": "POST",
      "path": "/admin/vendors/export",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84694",
        "owner": "a_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "query/body dynamic"
        ],
        "body": {
          "kind": "object",
          "fields": [
            "kind",
            "vendor_ids",
            "date",
            "start_hour",
            "end_hour"
          ],
          "raw": "kind: oe, vendor_ids: R, date: X, start_hour: Number(Y), end_hour: Number(U)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 122,
      "method": "GET",
      "path": "/admin/vendors/${e}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "85455",
        "owner": "o_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 123,
      "method": "GET",
      "path": "/admin/vendor-usage?${q.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "85658",
        "owner": "d_e",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "days?",
          "since?",
          "until?",
          "owner_user_id?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "days:array",
          "accounts:array",
          "model_usage:object",
          "model_usage_generated_at:string"
        ],
        "fixture": "docs/fixtures/vendor-usage.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 124,
      "method": "GET",
      "path": "/admin/clients/pending",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19399",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 125,
      "method": "POST",
      "path": "/admin/clients/${ie}/approve",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19507",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 126,
      "method": "POST",
      "path": "/admin/clients/${ie}/reject",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "19521",
        "owner": "NK",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 127,
      "method": "GET",
      "path": "/admin/groups",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "43780,47445,49126,51406,52798,55195,58439,84458",
        "owner": "Bee, Dee, Ree, a_e, dte, ere, kZ, nee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "status": 200,
        "shape": "object",
        "fields": [
          "items:array"
        ],
        "fixture": "docs/fixtures/admin-groups.json",
        "evidence": "observed"
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 128,
      "method": "PATCH",
      "path": "/admin/groups/${f.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51444",
        "owner": "Dee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 129,
      "method": "POST",
      "path": "/admin/groups",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51450",
        "owner": "Dee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 130,
      "method": "DELETE",
      "path": "/admin/groups/${A.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51466",
        "owner": "Dee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 131,
      "method": "PATCH",
      "path": "/admin/groups/${z.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51485",
        "owner": "Dee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "vendor_assignable"
          ],
          "raw": "vendor_assignable: Y"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 132,
      "method": "POST",
      "path": "/admin/users/${e.id}/ban",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51899",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 133,
      "method": "POST",
      "path": "/admin/users/${e.id}/unban",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51912",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 134,
      "method": "POST",
      "path": "/admin/groups/clients/${k}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51925",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "groupId"
          ],
          "raw": "groupId: O"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 135,
      "method": "POST",
      "path": "/admin/clients/${k}/approve",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51940",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 136,
      "method": "POST",
      "path": "/admin/clients/${k}/reject",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51955",
        "owner": "Mee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 137,
      "method": "GET",
      "path": "/admin/plans",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52154,52956,53899",
        "owner": "Hee, Iee, Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/plans array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 138,
      "method": "GET",
      "path": "/admin/users/${e.id}/subscriptions",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52154",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "subscriptions array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 139,
      "method": "POST",
      "path": "/admin/users/${e.id}/role",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52179",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "role"
          ],
          "raw": "role: G"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 140,
      "method": "PATCH",
      "path": "/admin/users/${e.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52196",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "permissions"
          ],
          "raw": "permissions: Array.from(K)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 141,
      "method": "POST",
      "path": "/admin/users/${e.id}/subscriptions/preview",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52223",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "G) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 142,
      "method": "POST",
      "path": "/admin/users/${e.id}/subscriptions",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52245",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "O.payload) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "subscriptions array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 143,
      "method": "PATCH",
      "path": "/admin/plans/subscriptions/${T.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52264",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "balance"
          ],
          "raw": "balance: Number(k)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 144,
      "method": "DELETE",
      "path": "/admin/plans/subscriptions/${G.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52286",
        "owner": "Pee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 145,
      "method": "GET",
      "path": "/admin/users?${C.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "52798",
        "owner": "Ree",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit?",
          "offset?",
          "query?",
          "role?",
          "status?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array",
          "pagination?"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 146,
      "method": "PATCH",
      "path": "/admin/plans/${T}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53014",
        "owner": "Iee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "recommended"
          ],
          "raw": "recommended: !1"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 147,
      "method": "PATCH",
      "path": "/admin/plans/${o.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53039",
        "owner": "Iee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "A) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 148,
      "method": "POST",
      "path": "/admin/plans",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53042",
        "owner": "Iee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "A) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/plans array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 149,
      "method": "DELETE",
      "path": "/admin/plans/${j.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53056",
        "owner": "Iee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 150,
      "method": "PATCH",
      "path": "/admin/plans/${j.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53065",
        "owner": "Iee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "enabled"
          ],
          "raw": "enabled: !j.enabled"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 151,
      "method": "GET",
      "path": "/admin/invoices/model-pricing",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53454",
        "owner": "Fee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 152,
      "method": "PATCH",
      "path": "/admin/invoices/model-pricing/${o.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53526",
        "owner": "Fee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "input_mtok",
            "output_mtok",
            "cache_read_mtok",
            "cache_write_mtok",
            "cache_write_1h_mtok",
            "effective_from",
            "...A"
          ],
          "raw": "input_mtok: Number(f.input_mtok), output_mtok: Number(f.output_mtok), cache_read_mtok: Number(f.cache_read_mtok), cache_write_mtok: Number(f.cache_write_mtok), cache_write_1h_mtok: Number(f.cache_write_1h_mtok), effective_from: f.effective_from, ...A"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 153,
      "method": "POST",
      "path": "/admin/invoices/model-pricing",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53537",
        "owner": "Fee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "model_pattern",
            "input_mtok",
            "output_mtok",
            "cache_read_mtok",
            "cache_write_mtok",
            "cache_write_1h_mtok",
            "effective_from",
            "...A"
          ],
          "raw": "model_pattern: f.model_pattern, input_mtok: Number(f.input_mtok), output_mtok: Number(f.output_mtok), cache_read_mtok: Number(f.cache_read_mtok), cache_write_mtok: Number(f.cache_write_mtok), cache_write_1h_mtok: Number(f.cache_write_1h_mtok), effective_from: f.effective_from, ...A"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 154,
      "method": "DELETE",
      "path": "/admin/invoices/model-pricing/${A.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53562",
        "owner": "Fee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 155,
      "method": "GET",
      "path": "/admin/plans/subscriptions",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53899",
        "owner": "Hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/subscriptions array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 156,
      "method": "GET",
      "path": "/admin/users?limit=200",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53899",
        "owner": "Hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit=200"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 157,
      "method": "POST",
      "path": "/admin/plans/subscriptions/grant",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53918",
        "owner": "Hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "T) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 158,
      "method": "DELETE",
      "path": "/admin/plans/subscriptions/${T.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53938",
        "owner": "Hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 159,
      "method": "POST",
      "path": "/admin/users/${y.user_id}/balance/adjust",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "53954",
        "owner": "Hee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "amount",
            "note"
          ],
          "raw": "amount: T, note: y.note"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 160,
      "method": "GET",
      "path": "/admin/campaigns",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "54306",
        "owner": "Kee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 161,
      "method": "GET",
      "path": "/admin/campaigns/${j}/stats",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "54325",
        "owner": "Kee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "stats object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 162,
      "method": "PATCH",
      "path": "/admin/campaigns/${f.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "54390",
        "owner": "Kee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "pe) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 163,
      "method": "POST",
      "path": "/admin/campaigns",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "54396",
        "owner": "Kee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "pe) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 164,
      "method": "DELETE",
      "path": "/admin/campaigns/${k.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "54412",
        "owner": "Kee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 165,
      "method": "GET",
      "path": "/admin/invoices/model-pricing?source=license",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60791",
        "owner": "pre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 166,
      "method": "PATCH",
      "path": "/admin/invoices/model-pricing/${h.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60850",
        "owner": "pre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "enabled",
            "input_mtok",
            "output_mtok",
            "cache_read_mtok",
            "cache_write_mtok",
            "cache_write_1h_mtok",
            "effective_from",
            "effort_enabled",
            "effort_levels",
            "default_effort",
            "inject_default_effort"
          ],
          "raw": "enabled: p.enabled, input_mtok: Number(p.input_mtok), output_mtok: Number(p.output_mtok), cache_read_mtok: Number(p.cache_read_mtok), cache_write_mtok: Number(p.cache_write_mtok), cache_write_1h_mtok: Number(p.cache_write_1h_mtok), effective_from: p.effective_from, effort_enabled: p.effort_enabled, "
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 167,
      "method": "GET",
      "path": "/admin/request-logs?${qe}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "55168",
        "owner": "dte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit?",
          "cursor?",
          "since?",
          "until?",
          "status?",
          "model?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array",
          "cursor?"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 168,
      "method": "GET",
      "path": "/admin/request-logs/${q}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "55181",
        "owner": "dte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "request log object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 169,
      "method": "DELETE",
      "path": "/admin/request-logs",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "55229",
        "owner": "dte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 170,
      "method": "GET",
      "path": "/admin/log-export/kafka",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "56256",
        "owner": "Cte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "config/status object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 171,
      "method": "GET",
      "path": "/admin/log-export/kafka/status",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "56267",
        "owner": "Cte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "status object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 172,
      "method": "PUT",
      "path": "/admin/log-export/kafka",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "56346",
        "owner": "Cte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "le) })"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "config/status object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 173,
      "method": "POST",
      "path": "/admin/log-export/kafka/test",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "56371",
        "owner": "Cte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "generation"
          ],
          "raw": "generation: e.generation"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 174,
      "method": "GET",
      "path": "/admin/moderation-logs?${W.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "56902",
        "owner": "Dte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit?",
          "cursor?",
          "since?",
          "until?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array",
          "cursor?"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 175,
      "method": "GET",
      "path": "/admin/usage/keys?${j}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "57256",
        "owner": "Tte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit?",
          "cursor?",
          "since?",
          "until?",
          "query?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array",
          "cursor?"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 176,
      "method": "GET",
      "path": "/admin/metrics?window=${e}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "57593",
        "owner": "Pte",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "window"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "metrics object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 177,
      "method": "GET",
      "path": "/admin/alerts/rules",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58439,58446",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/rules:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 178,
      "method": "GET",
      "path": "/admin/alerts/channels",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58439,58442",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/channels:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 179,
      "method": "GET",
      "path": "/admin/alerts/summary",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58446",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "summary object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 180,
      "method": "GET",
      "path": "/admin/alerts/deliveries?limit=100",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58456",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit=100"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/deliveries:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 181,
      "method": "PUT",
      "path": "/admin/alerts/rules/${j.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58523",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 182,
      "method": "POST",
      "path": "/admin/alerts/rules",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58526",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/rules:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 183,
      "method": "DELETE",
      "path": "/admin/alerts/rules/${Q.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58542",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 184,
      "method": "PUT",
      "path": "/admin/alerts/channels/${L.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58605",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 185,
      "method": "POST",
      "path": "/admin/alerts/channels",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58608",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/channels:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 186,
      "method": "POST",
      "path": "/admin/alerts/channels/${Q.id}/test",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58623",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 187,
      "method": "DELETE",
      "path": "/admin/alerts/channels/${Q.id}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58641",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 188,
      "method": "POST",
      "path": "/admin/alerts/rules/${Q.id}/ack",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58659",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 189,
      "method": "POST",
      "path": "/admin/alerts/deliveries/${Q.id}/retry",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "58676",
        "owner": "ere",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 190,
      "method": "GET",
      "path": "/admin/audit?${T.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "59528",
        "owner": "are",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "limit?",
          "cursor?",
          "actor?",
          "action?",
          "since?",
          "until?"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array",
          "cursor?"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 191,
      "method": "GET",
      "path": "/admin/network-quality",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "82908",
        "owner": "Aye",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "quality object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 192,
      "method": "GET",
      "path": "/admin/host-metrics?intervalMs=${S}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84143",
        "owner": "Yye",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "intervalMs"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "metrics object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 193,
      "method": "POST",
      "path": "/admin/kibana/session",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "84244",
        "owner": "Qye",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "session/ticket object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 194,
      "method": "GET",
      "path": "/admin/license/status",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11559",
        "owner": "d9",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "license status object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 195,
      "method": "POST",
      "path": "/admin/license/refresh",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11563",
        "owner": "h9",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 196,
      "method": "POST",
      "path": "/admin/license/offline",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11569",
        "owner": "f9",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "e) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 197,
      "method": "POST",
      "path": "/admin/license/online",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11576",
        "owner": "m9",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "computed",
          "expression": "e) })"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 198,
      "method": "GET",
      "path": "/admin/system/gateway/workers",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11583",
        "owner": "p9",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "query none"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "workers object/array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 199,
      "method": "POST",
      "path": "/admin/system/gateway/workers",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "11587",
        "owner": "x9",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "query none"
        ],
        "body": {
          "kind": "object",
          "fields": [
            "workers"
          ],
          "raw": "workers: e"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "workers object/array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 200,
      "method": "GET",
      "path": "/admin/settings/console-identifier",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "14224,60389",
        "owner": "cre, iq",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON object (exact fields unresolved)",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 201,
      "method": "GET",
      "path": "/admin/settings",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46005,59832,60485,60700,61548",
        "owner": "IZ, Tre, Zm, fre, hre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items/settings:array/object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 202,
      "method": "PUT",
      "path": "/admin/settings/${W3}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "46266",
        "owner": "IZ",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: Ie"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 203,
      "method": "PUT",
      "path": "/admin/settings/${B.key}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "59849",
        "owner": "Zm",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: n[B.key] ?? \"\""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 204,
      "method": "GET",
      "path": "/admin/settings/inbound-moderation",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "59937",
        "owner": "lre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "settings object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 205,
      "method": "PUT",
      "path": "/admin/settings/inbound-moderation",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "59955",
        "owner": "lre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "enabled",
            "api_base_url",
            "model",
            "endpoint",
            "policy_mode",
            "contextual_relaxation_enabled",
            "category_rules",
            "api_key",
            "clear_api_key"
          ],
          "raw": "enabled: t.enabled, api_base_url: t.api_base_url, model: t.model, endpoint: t.endpoint, policy_mode: t.policy_mode, contextual_relaxation_enabled: t.contextual_relaxation_enabled, category_rules: t.category_rules, api_key: a, clear_api_key: u"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "settings object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 206,
      "method": "GET",
      "path": "/admin/settings/request-log-categories",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60201",
        "owner": "ore",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "settings object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 207,
      "method": "PUT",
      "path": "/admin/settings/request-log-categories",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60226",
        "owner": "ore",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "record_derived_requests",
            "record_moderation_requests",
            "record_message_requests"
          ],
          "raw": "record_derived_requests: t.record_derived_requests, record_moderation_requests: t.record_moderation_requests, record_message_requests: t.record_message_requests"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "settings object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 208,
      "method": "PUT",
      "path": "/admin/settings/console_identifier",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60401",
        "owner": "cre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: e.trim()"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 209,
      "method": "PUT",
      "path": "/admin/settings/${KT}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60539",
        "owner": "hre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: JSON.stringify(S)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 210,
      "method": "PUT",
      "path": "/admin/settings/${JT}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "60714",
        "owner": "fre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: t"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 211,
      "method": "PUT",
      "path": "/admin/settings/cny_to_usd_rate",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61621",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(he)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 212,
      "method": "PUT",
      "path": "/admin/settings/request_log_detail_mode",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61642",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: je"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 213,
      "method": "PUT",
      "path": "/admin/settings/request_log_retention_days",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61672",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(he)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 214,
      "method": "PUT",
      "path": "/admin/settings/usage_refresh_enabled",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61703",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value",
            "true"
          ],
          "raw": "value: nr ? \"true\" : \"false\""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 215,
      "method": "PUT",
      "path": "/admin/settings/usage_refresh_interval_minutes",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61708",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(he)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 216,
      "method": "PUT",
      "path": "/admin/settings/network_error_same_account_retries",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61768",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(he)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 217,
      "method": "PUT",
      "path": "/admin/settings/network_error_after_same_account_policy",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61773",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: mr"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 218,
      "method": "PUT",
      "path": "/admin/settings/network_error_max_retries",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61778",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(Ve)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 219,
      "method": "PUT",
      "path": "/admin/settings/network_error_header_timeout_seconds",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61783",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(Yr)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 220,
      "method": "PUT",
      "path": "/admin/settings/selection_detached_fallback_enabled",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61788",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value",
            "true"
          ],
          "raw": "value: Ls > 0 ? \"true\" : \"false\""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 221,
      "method": "PUT",
      "path": "/admin/settings/selection_detached_fallback_attempts",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61793",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(Ls)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 222,
      "method": "PUT",
      "path": "/admin/settings/network_error_first_token_timeout_seconds",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61798",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(dt)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 223,
      "method": "PUT",
      "path": "/admin/settings/messages_missing_stream_policy",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61824",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: Qi"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 224,
      "method": "PUT",
      "path": "/admin/settings/force_cache_ttl_5m_all",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61846",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value",
            "true"
          ],
          "raw": "value: ol ? \"true\" : \"false\""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 225,
      "method": "PUT",
      "path": "/admin/settings/server_web_search_side_query_normalize_enabled",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61870",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value",
            "true"
          ],
          "raw": "value: Xs ? \"true\" : \"false\""
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 226,
      "method": "PUT",
      "path": "/admin/settings/server_web_search_side_query_model",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61875",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: he"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 227,
      "method": "PUT",
      "path": "/admin/settings/auth_enabled_methods",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61908",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: JSON.stringify(ea)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 228,
      "method": "PUT",
      "path": "/admin/settings/prebill_usd",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61938",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(he)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 229,
      "method": "PUT",
      "path": "/admin/settings/client_quota_5h_limit_percent",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61967",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "value"
          ],
          "raw": "value: String(he)"
        }
      },
      "response": {
        "evidence": "unknown",
        "status": "not established",
        "shape": "JSON response consumed only for success/error side effects",
        "fields": []
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 230,
      "method": "GET",
      "path": "/admin/system/info",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "61987",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "system info object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 231,
      "method": "GET",
      "path": "/admin/system/components",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "62000",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "components object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 232,
      "method": "GET",
      "path": "/admin/system/gateway",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "62124",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "gateway object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 233,
      "method": "POST",
      "path": "/admin/system/reload",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "62167",
        "owner": "Tre",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "reload report object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 234,
      "method": "GET",
      "path": "/admin/overview?${p.toString()}",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "21739",
        "owner": "BW",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [
          "window",
          "slice",
          "granularity"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "overview object"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 235,
      "method": "GET",
      "path": "/admin/claude-openai-model-mappings",
      "api_prefix": "/api added by V/DI",
      "source": {
        "line": "51748",
        "owner": "Oee",
        "bundle": "mirror/_pretty/index-BWX3RG5e.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client",
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof."
    },
    {
      "id": 236,
      "method": "GET",
      "path": "/admin/archived-accounts?${$}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "47036",
        "owner": "Lee",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [
          "(URLSearchParams serialised at call site)"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "items:array",
          "total:number"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Read-only observation; this deployment holds no archived users, so the list is empty with an explicit available flag."
    },
    {
      "id": 237,
      "method": "GET",
      "path": "/admin/archived-accounts/${e}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "47060",
        "owner": "G",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 404,
        "shape": "JSON object",
        "fields": [
          "error:string",
          "message:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Explicit not_found: no archived-account record can exist offline; the client treats the rejection as an error path.",
      "expected_status": 404
    },
    {
      "id": 238,
      "method": "GET",
      "path": "/admin/archived-accounts/owners",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "47022",
        "owner": "Lee",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "items:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Owner catalogue for the archived-account filter; empty when nothing is archived."
    },
    {
      "id": 239,
      "method": "POST",
      "path": "/admin/claude-openai-model-mappings",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "53988",
        "owner": "z",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "(mapping payload object; keys are not read back)"
          ],
          "raw": "(read at the call site)"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 409,
        "shape": "JSON object",
        "fields": [
          "error:string",
          "message:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Write refused with feature_unavailable: a Claude-only deployment cannot store OpenAI mappings, and the console must not report a fabricated save.",
      "expected_status": 409
    },
    {
      "id": 240,
      "method": "PATCH",
      "path": "/admin/claude-openai-model-mappings/${u.id}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "53985",
        "owner": "z",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "(mapping payload object; keys are not read back)"
          ],
          "raw": "(read at the call site)"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 409,
        "shape": "JSON object",
        "fields": [
          "error:string",
          "message:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Write refused with feature_unavailable (same rule as POST).",
      "expected_status": 409
    },
    {
      "id": 241,
      "method": "DELETE",
      "path": "/admin/claude-openai-model-mappings/${E.id}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "54002",
        "owner": "z",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 409,
        "shape": "JSON object",
        "fields": [
          "error:string",
          "message:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Delete refused with feature_unavailable (same rule as POST).",
      "expected_status": 409
    },
    {
      "id": 242,
      "method": "GET",
      "path": "/admin/docker-console/${e}/sessions",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28756",
        "owner": "qV",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "docker_id:string",
          "available:boolean",
          "container:object",
          "sessions:array"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime implementation: the platform-admin route resolves an existing Docker-backed Claude account, GETs the controller by SHA-256 account identity, and projects at most one session (index 0). Running/ready/generation derive from controller state. Missing account404, Native account409, missing dependency503. Verified through isolated HTTP contract fixture, not target server behavior.",
      "expected_status": 200
    },
    {
      "id": 243,
      "method": "POST",
      "path": "/admin/docker-console/${e}/sessions/${t}/restart",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28760",
        "owner": "KV",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "ok:boolean",
          "available:boolean",
          "account_id_hash:string",
          "state:string",
          "running:boolean",
          "ready:boolean",
          "restart_count:number|null"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime implementation: session index 0 invokes controller POST /restart and returns its resulting state; other indices404. Requires existing Docker account, admin role and configured controller. Contract fixture validates authenticated transport and state transition; real Docker is covered separately.",
      "expected_status": 200
    },
    {
      "id": 244,
      "method": "POST",
      "path": "/admin/docker-console/${e}/sessions/${t}/remove",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28766",
        "owner": "WV",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "ok:boolean",
          "available:boolean",
          "account_id_hash:string",
          "state:string",
          "running:boolean"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime implementation: session index 0 invokes controller POST /remove. The removed runtime returns running=false/state=missing. Missing dependency503; invalid account/session404. HTTP fixture covers the operation; it is not target-server source proof.",
      "expected_status": 200
    },
    {
      "id": 245,
      "method": "POST",
      "path": "/admin/docker-console/${e}/container/restart",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28772",
        "owner": "JV",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "ok:boolean",
          "available:boolean",
          "account_id_hash:string",
          "state:string",
          "running:boolean",
          "ready:boolean"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime implementation: controller POST /restart restarts or creates the account worker and returns its actual controller state. HTTP contract fixture verifies removal followed by restart. Missing controller credentials503.",
      "expected_status": 200
    },
    {
      "id": 246,
      "method": "POST",
      "path": "/admin/docker-console/${e}/ws-ticket",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28778",
        "owner": "VV",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 409,
        "shape": "JSON object",
        "fields": [
          "error:string",
          "message:string"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime limitation: docker_console_unsupported. The isolated runtime provides fixed Claude inference, not arbitrary interactive PTY/REPL, so no websocket ticket is fabricated.",
      "expected_status": 409
    },
    {
      "id": 247,
      "method": "GET",
      "path": "/admin/docker-console/${e}/logs/${r}?session=${t}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28784",
        "owner": "_0",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON array",
        "fields": [
          "[].id:string",
          "[].message:string",
          "[].level:string",
          "[].timestamp:string",
          "[].stream:string",
          "[].session_id:string"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime implementation: logs stream only, scoped by account-<first 24 hex chars of SHA-256 account id>. Controller GET /logs?tail=1000 supplies stdout/stderr entries; API adds stream/session_id. Unsupported wire/srvlogs/httplogs/cclogs409, unknown stream404, foreign session400, missing dependency503. Tests use explicitly labeled fixture-generated operation logs.",
      "expected_status": 200
    },
    {
      "id": 248,
      "method": "GET",
      "path": "/admin/docker-console/${e}/logs/${r}/${s}?session=${t}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "28788",
        "owner": "YV",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "id:string",
          "message:string",
          "level:string",
          "timestamp:string"
        ]
      },
      "notes": "Client call-site path and method; not target server-source proof. Local runtime implementation: returns the requested controller log entry by id, not a pagination envelope. The session must belong to the account; absent entry404. HTTP fixture verifies query forwarding and returned message/timestamp.",
      "expected_status": 200
    },
    {
      "id": 249,
      "method": "GET",
      "path": "/admin/invoices/billing-evaluation-failures",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "56118",
        "owner": "R",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client; exact upstream status unobserved",
        "shape": "JSON object",
        "fields": [
          "failures:array"
        ]
      },
      "notes": "Client call-site contract: source/parts/330-Jte.js consumes failures.map. Active local handler is missing and currently returns 404 not_found; this is an open gap, not an intentional disabled feature or an observed target error."
    },
    {
      "id": 250,
      "method": "POST",
      "path": "/admin/invoices/model-pricing/preview",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "56236",
        "owner": "R",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "billing_expression",
            "tokens",
            "request"
          ],
          "raw": "(read at the call site)"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": "2xx expected by client; exact upstream status unobserved",
        "shape": "JSON object",
        "fields": [
          "cost:number",
          "tier:string|null"
        ]
      },
      "notes": "Client call-site contract: source/parts/330-Jte.js reads cost and tier from expression preview. The active local handler is missing and returns 404 not_found. The standalone in-memory adapter explicitly rejects 501 expression_evaluator_unavailable. Neither response establishes target parity."
    },
    {
      "id": 251,
      "method": "POST",
      "path": "/admin/oauth-accounts/${t}/reauthorize/${L}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "40471",
        "owner": "Y",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "(reauthorization payload; credential fields are not read back)"
          ],
          "raw": "(read at the call site)"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 404,
        "shape": "JSON object",
        "fields": [
          "error:string",
          "message:string"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Explicit not_found: no reauthorization run exists offline, so the client receives a rejection instead of a simulated OAuth result.",
      "expected_status": 404
    },
    {
      "id": 252,
      "method": "GET",
      "path": "/admin/outbound-proxies/test-runs/latest",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "42284",
        "owner": "Vk",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "run:object|null"
        ]
      },
      "notes": "Target initially returned exactly {run:null}; after starting a run it returns {run}. Local latest is scoped to the caller.",
      "runtime_evidence": {
        "principal": "vendor / vendor_role=admin",
        "captured_at": "2026-10-23",
        "files": [
          "../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json"
        ]
      }
    },
    {
      "id": 253,
      "method": "GET",
      "path": "/admin/outbound-proxies/test-runs/${x}?limit=1",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "42295",
        "owner": "Vk",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "run:object",
          "items:array",
          "items_total:number"
        ]
      },
      "notes": "Target GET of its own empty run returned 200 with run, items=[], items_total=0. Vendor unknown run returned 403. Nonempty items are reconstructed from source consumers; not runtime verified.",
      "runtime_evidence": {
        "principal": "vendor / vendor_role=admin",
        "captured_at": "2026-10-23",
        "files": [
          "../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json"
        ]
      }
    },
    {
      "id": 254,
      "method": "POST",
      "path": "/admin/outbound-proxies/test-runs/${r.id}/cancel",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "42325",
        "owner": "Vk",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "run:object"
        ]
      },
      "notes": "Observed completed-run cancellation is idempotent and returns its unchanged run. Active cancellation is reconstructed from the client cancelling state and documented wait for in-flight probes.",
      "runtime_evidence": {
        "principal": "vendor / vendor_role=admin",
        "captured_at": "2026-10-23",
        "files": [
          "../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json"
        ]
      }
    },
    {
      "id": 255,
      "method": "GET",
      "path": "/admin/proxy-error-events?${P}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "48814",
        "owner": "Wee",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [
          "(URLSearchParams serialised at call site)"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "rows:array",
          "total:number"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Inspection only: this deployment records no proxy error events, so rows is empty and recorded=false."
    },
    {
      "id": 256,
      "method": "GET",
      "path": "/admin/proxy-error-events/settings",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "48493",
        "owner": "Gee",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "level:string",
          "retention_days:number"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Stored default {level:error,retention_days:30} from the settings collection."
    },
    {
      "id": 257,
      "method": "PUT",
      "path": "/admin/proxy-error-events/settings",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "48538",
        "owner": "Gee",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "level",
            "retention_days"
          ],
          "raw": "(read at the call site)"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "level:string",
          "retention_days:number"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Validated configuration write persisted in the settings collection; invalid level or retention is 400 invalid_request."
    },
    {
      "id": 258,
      "method": "GET",
      "path": "/admin/proxy-error-events/summary?${K}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "48509",
        "owner": "Gee",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [
          "(URLSearchParams serialised at call site)"
        ],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "total:number",
          "by_level:object",
          "by_kind:object",
          "window:string|null"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Aggregate of an empty event store."
    },
    {
      "id": 259,
      "method": "POST",
      "path": "/admin/vendor-usage/queries",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "88629",
        "owner": "ue",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "object",
          "fields": [
            "range",
            "since",
            "until",
            "granularity",
            "owner_user_id"
          ],
          "raw": "(read at the call site)"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 202,
        "shape": "JSON object",
        "fields": [
          "task:object"
        ]
      },
      "notes": "Observed 202 queued task: UUID; started_at/completed_at/error null; expiry 24h; no result. Active-owner conflict returns 409 with error and task_id. Local aggregation uses persisted usage; private backend algorithm is not recovered.",
      "runtime_evidence": {
        "principal": "vendor / vendor_role=admin",
        "captured_at": "2026-10-23",
        "files": [
          "../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json"
        ]
      },
      "expected_status": 202
    },
    {
      "id": 260,
      "method": "GET",
      "path": "/admin/vendor-usage/queries/${o}?page=${K}&account_page=${I}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "88585",
        "owner": "Ct",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "task:object",
          "result?:object",
          "result.totals.cost:string",
          "result.totals.tokens:string",
          "result.totals.requests:number",
          "result.page_size:100"
        ]
      },
      "notes": "Observed own query GET succeeds for vendor/admin; result appears when completed. Cost and tokens are decimal strings; model_usage numeric. Unknown task returns vendor403, invalid page400.",
      "runtime_evidence": {
        "principal": "vendor / vendor_role=admin",
        "captured_at": "2026-10-23",
        "files": [
          "../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json"
        ]
      }
    },
    {
      "id": 261,
      "method": "DELETE",
      "path": "/admin/vendor-usage/queries/${o}",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "88664",
        "owner": "ye",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "observed",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "cancelled:boolean"
        ]
      },
      "notes": "Observed cancellation returns only {cancelled:true|false}; active task becomes cancelled; completed task returns false.",
      "runtime_evidence": {
        "principal": "vendor / vendor_role=admin",
        "captured_at": "2026-10-23",
        "files": [
          "../../artifacts/target-console-audit-20261023-192520/task-contract-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-contract-boundary-evidence.json",
          "../../artifacts/target-console-audit-20261023-192520/task-cancel-evidence.json"
        ]
      }
    },
    {
      "id": 262,
      "method": "GET",
      "path": "/auth/features",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "11733",
        "owner": "f9",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "openaiFeaturesEnabled:boolean"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Public feature flags; openaiFeaturesEnabled is false for a Claude-only deployment."
    },
    {
      "id": 263,
      "method": "GET",
      "path": "/clients/${e}/ips?days=30",
      "api_prefix": "/api added by V/DI",
      "build": "4f88be2e",
      "source": {
        "line": "19086",
        "owner": "_W",
        "bundle": "mirror/_pretty/index-CSkK2mlg.js"
      },
      "request": {
        "query": [],
        "body": {
          "kind": "none"
        }
      },
      "response": {
        "evidence": "inferred",
        "status": 200,
        "shape": "JSON object",
        "fields": [
          "ips:array"
        ]
      },
      "notes": "Client call-site contract; not server-source proof. Read-only observation: no client source IPs are recorded offline, so ips is empty and recorded=false."
    }
  ],
  "retired_in_new_build": [
    {
      "method": "DELETE",
      "path": "/admin/oauth-accounts/${id}",
      "reason": "The 2026-10-17 bundle no longer issues a single-account delete; the server keeps the transition for backwards compatibility."
    },
    {
      "method": "GET",
      "path": "/admin/vendor-usage",
      "reason": "Replaced by /admin/vendor-usage/queries; retained on the server for old clients."
    },
    {
      "method": "GET",
      "path": "/public/console-identifier",
      "reason": "Not called by the 2026-10-17 bundle."
    },
    {
      "method": "POST",
      "path": "/admin/oauth-accounts/${id}/reauthorize/exchange",
      "reason": "Replaced by POST /admin/oauth-accounts/:id/reauthorize/:runId."
    },
    {
      "method": "POST",
      "path": "/admin/oauth-accounts/bulk-delete",
      "reason": "Not called by the 2026-10-17 bundle."
    },
    {
      "method": "POST",
      "path": "/admin/outbound-proxies/test-all",
      "reason": "Replaced by /admin/outbound-proxies/test-runs/*."
    },
    {
      "method": "POST",
      "path": "/admin/outbound-proxies/test-all-disable-failed",
      "reason": "Replaced by /admin/outbound-proxies/test-runs/*."
    },
    {
      "method": "POST",
      "path": "/admin/vendors/export",
      "reason": "Not called by the 2026-10-17 bundle."
    },
    {
      "method": "POST",
      "path": "/public/key-usage",
      "reason": "Not called by the 2026-10-17 bundle."
    },
    {
      "method": "POST",
      "path": "/public/key-usage/logs",
      "reason": "Not called by the 2026-10-17 bundle."
    },
    {
      "method": "POST",
      "path": "/public/key-usage/timeline",
      "reason": "Not called by the 2026-10-17 bundle."
    }
  ]
}
```
