# LumineAdminBundle — Demo Application

Demo / showcase Symfony application for **LumineAdminBundle**. It exercises the
full feature set of the bundle — dashboards, CRUD, filters, actions, relations,
field permissions, exports, soft-delete, impersonation… — against realistic demo
data, and carries the Playwright end-to-end suite.

## Requirements

This application consumes the bundle through a **Composer path repository**, so
clone both repositories side by side:

```
parent/
├── lumine-admin-bundle/   # the bundle
└── lumine-admin-app/      # this repository
```

## Run it (Docker)

```bash
make install   # build + up + composer + schema + fixtures + Tailwind
```

Then open **http://localhost:8081** and sign in with `admin@example.com` / `admin`.

## End-to-end tests (Playwright)

```bash
npm install
npx playwright install
npm run test:e2e     # the application must be running (make up)
```

The suite does not assume a port. It targets `E2E_BASE_URL` when that variable
is set, otherwise it asks *this* checkout's own compose project which host port
nginx got — so a secondary clone or git worktree drives its own application
rather than whichever stack happens to hold `8081`. When neither source answers,
the run aborts instead of falling back to a default: an end-to-end suite
silently exercising the wrong application hides real regressions.

Several stacks can coexist; give each checkout its own ports:

```bash
HTTP_PORT=8082 POSTGRES_PORT=5433 make install
```
