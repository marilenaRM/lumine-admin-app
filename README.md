# LumineAdminBundle — Demo Application

Demo / showcase Symfony application for **LumineAdminBundle**. It exercises the
full feature set of the bundle — dashboards, CRUD, filters, actions, relations,
field permissions, exports, soft-delete… — against realistic demo
data, and carries the Playwright end-to-end suite.

## Requirements

- Docker with the Compose plugin (`docker compose`)
- `make`
- Node.js and npm, for the end-to-end tests only
- Host ports `8081` (web) and `5432` (PostgreSQL) available; if they are taken,
  see [Changing the ports](#changing-the-ports)

You do not need PHP, Composer or PostgreSQL on your machine: everything runs in
the containers.

## Install

This application consumes the bundle through a **Composer path repository**:
Composer installs it from a local directory instead of Packagist. Clone both
repositories side by side before running `make install` for the first time:

```bash
mkdir lumine && cd lumine
git clone https://github.com/marilenaRM/lumine-admin-bundle.git
git clone https://github.com/marilenaRM/lumine-admin-app.git
cd lumine-admin-app
make install
```

```
lumine/
├── lumine-admin-bundle/   # the bundle; keep this exact directory name
└── lumine-admin-app/      # this repository
```

`composer.json` and `compose.yaml` both point at `../lumine-admin-bundle`, so
the directory name matters.

`make install` builds the images from scratch, starts the containers, installs
the Composer dependencies, creates the schema, loads the demo data and builds
the Tailwind CSS. The whole sequence takes several minutes.

The php container runs under your own UID/GID (the Makefile exports them as
`HOST_UID`/`HOST_GID`), so every file it writes belongs to you. To start the
stack without `make`, export `HOST_UID` and `HOST_GID` yourself first
(fallback `1000:1000`).

## Sign in

Open **http://localhost:8081** (or the `HTTP_PORT` you chose).

| Account             | Password | Use it for                                   |
|---------------------|----------|----------------------------------------------|
| `admin@example.com` | `admin`  | Everything, except the HR-only fields        |
| `hr@example.com`    | `hr`     | The only account that sees Employee salaries |

The other demo users (`alice@example.com`, `bob@example.com`…) are plain
`ROLE_USER` accounts and cannot open `/admin`. To see the application as one of
them, sign in as admin and use the switch-user widget in the sidebar.

Three dashboards are available: e-commerce at `/admin` (the default), HR at
`/admin/dashboard/hr` and weather at `/admin/dashboard/weather`. The weather
data comes from Open-Meteo when it is reachable, from a built-in generator
otherwise.

## Day-to-day commands

| Command               | What it does                                                   |
|-----------------------|----------------------------------------------------------------|
| `make up`             | Start the containers                                           |
| `make down`           | Stop and remove the containers (the database volume is kept)   |
| `make fixtures`       | Drop the database and reload the demo data                     |
| `make tailwind-watch` | Rebuild the CSS on every template change (leave it running)    |
| `make cc`             | Clear the Symfony cache                                        |
| `make sh`             | Open a shell in the PHP container                              |
| `make logs`           | Follow the container logs                                      |
| `make test`           | Run the PHPUnit suite                                          |
| `make help`           | List every target                                              |

Do not use `make install` to restart the application: it rebuilds the images
without cache and reloads the demo data, erasing whatever you created.

Run a console or Composer command in the container with
`make php CMD="php bin/console debug:router"` or `make composer CMD="show"`.

### Working on the bundle through the demo

Composer symlinks `../lumine-admin-bundle` into `vendor/`, so a change in the
bundle shows up here immediately, without `composer update`. Run
`make composer CMD="update marilenarm/lumine-admin-bundle"` only when the
bundle's own `composer.json` changes.

This application compiles the CSS by scanning its own templates and the
bundle's, so a Tailwind class you add to a template, on either side, only takes
effect after `make tailwind` (or while `make tailwind-watch` runs).

## Where things are

| Path                                             | Content                                                        |
|--------------------------------------------------|----------------------------------------------------------------|
| `src/Admin/`                                     | Dashboards, resources (`*Resource.php`), widgets, custom pages |
| `src/Entity/`                                    | Doctrine entities of the demo domain                           |
| `src/DataFixtures/AppFixtures.php`               | The demo data and the accounts above                           |
| `config/packages/lumine_admin.yaml`              | Bundle configuration                                           |
| `templates/`                                     | Application templates (login, custom admin pages, widgets)     |
| `e2e/`                                           | Playwright suite                                               |
| [`docs/demo-coverage.md`](docs/demo-coverage.md) | Which bundle capability is demonstrated where                  |

## PHP tests and continuous integration

`tests/` holds this repository's PHPUnit suite. Today it checks three things:
`tests/Unit/Infra/DocumentedAdminClassesTest.php` fails when a class under
`src/Admin/` is named nowhere in [`docs/demo-coverage.md`](docs/demo-coverage.md),
`tests/Unit/Infra/DocumentedShowcaseFeaturesTest.php` fails when a case of
`App\Admin\Showcase\ShowcaseFeature` carries no `ShowcaseFeature::<CaseName>`
token on a table row of that page, or when such a token names a case that does
not exist, and `tests/Unit/Infra/DockerComposeUserTest.php` guards the php
service running under the host UID/GID (see
[Permission denied on files created before BKL-325](#troubleshooting)). The
first two check names only: neither proves that a row, or a
`getShowcasedFeatures()` declaration, is true.

Run it with `make test`. The `test` environment targets its own `app_test`
database, which `make test-db` creates.

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs this suite, not the
end-to-end suite, on every push to `main` and every pull request against
`main`. It checks out the bundle's `main` branch next to this repository.
Because the bundle repository is private, that checkout needs a read-only
deploy key, set up once:

1. Generate the key pair:
   `ssh-keygen -t ed25519 -N '' -C lumine-admin-app-ci -f lumine-admin-app-ci`.
2. In `lumine-admin-bundle`, open **Settings → Deploy keys → Add deploy key**,
   paste the content of `lumine-admin-app-ci.pub` and leave **Allow write
   access** unticked.
3. In `lumine-admin-app`, open **Settings → Secrets and variables → Actions →
   New repository secret**, name it `LUMINE_ADMIN_BUNDLE_DEPLOY_KEY` and paste
   the content of `lumine-admin-app-ci` (the private key) as its value.
4. Delete both files.

Until that secret exists, the job fails at its bundle checkout step. Pull
requests from forks never receive the secret, but anyone who can push a branch
to this repository can change the workflow to read the key: it gives them read
access to the bundle repository.

## End-to-end tests (Playwright)

```bash
npm install
npx playwright install chromium   # the suite only runs Chromium
make up                           # the application must be running
make fixtures                     # the specs expect freshly loaded demo data
npm run test:e2e                  # or: make e2e
```

The specs create, edit and delete records, so reload the demo data with
`make fixtures` before each run. On Linux, if Chromium fails to start because
of missing system libraries, run `npx playwright install --with-deps chromium`
(it asks for `sudo`).

| Need                               | Command                                            |
|------------------------------------|----------------------------------------------------|
| Run a single spec file             | `npm run test:e2e -- employee`                     |
| Watch the browser                  | `npm run test:e2e:headed`                          |
| Step through tests                 | `npm run test:e2e:ui`                              |
| Read a failure (error, screenshot) | `npx playwright show-report e2e/playwright-report` |

Each run starts by printing the application it tests:
`[e2e] target http://localhost:8081 (resolved from …)`. That address comes from
`E2E_BASE_URL` when you set it, otherwise from the port this checkout's own
stack published. When neither is available, the run stops with
`Cannot identify the application under test`: start the stack with `make up`.
There is no default port on purpose: a second clone or git worktree would
otherwise test another checkout's application without noticing.

## Changing the ports

If `8081` or `5432` is already taken, by a local PostgreSQL or by a second clone
of this repository, export other ports in the shell you run `make` from:

```bash
export HTTP_PORT=8082 POSTGRES_PORT=5433
make install
```

Keep them exported for every later `make` command, otherwise the next `make up`
moves the application back to `8081`. The end-to-end suite finds the new port
by itself.

## Troubleshooting

**`port is already allocated` or `address already in use`**: another process
holds `8081` or `5432`. See [Changing the ports](#changing-the-ports).

**`make install` fails and `ls ../lumine-admin-bundle` shows an empty
directory**: the bundle was not cloned before the first `make install`. Docker
then created that directory itself, as root, to mount it, and `git clone`
cannot write into it. Remove it and start again:

```bash
rmdir ../lumine-admin-bundle
git clone https://github.com/marilenaRM/lumine-admin-bundle.git ../lumine-admin-bundle
make install
```

**`Permission denied` on files created before BKL-325**: older checkouts ran
the php container as root, so the files it wrote — and the `composer_cache`
volume itself — belong to root. This is a one-off migration, needed on every
existing git worktree too:

1. `docker compose down -v` — recreates the root-owned `composer_cache`
   volume; it also drops the database volume, which `make install` reloads.
2. Hand the root-owned files back without `sudo`:
   `docker run --rm -v "$PWD":/w alpine:3 chown -R "$(id -u):$(id -g)" /w`.
3. Restore the modes the old `chmod -R 0777` changed on tracked files:
   `chmod 644 public/uploads/.gitignore public/uploads/images/.gitkeep`.
4. `make install`.

**A page renders without styles, or a new class has no effect**: run
`make tailwind`.

**A change does not show up**: clear the cache with `make cc`.

## Contributing

- Both repositories share one backlog, `BACKLOG.md`, kept in the bundle
  repository. The `Portée :` (scope) field of each item says which repository
  the code belongs in.
- Work on a branch and write [Conventional Commits](https://www.conventionalcommits.org/)
  that name the backlog item, for example
  `feat(demo): Employee tabs show a description on the form and the show page (BKL-318)`.
- CI runs the PHPUnit suite only (see
  [PHP tests and continuous integration](#php-tests-and-continuous-integration)),
  so run the end-to-end suite on your own stack before opening a pull request.
- When your change adds or moves the demo of a bundle capability, update
  [`docs/demo-coverage.md`](docs/demo-coverage.md). `make test` fails when a
  class under `src/Admin/` is named nowhere on it, or when a `ShowcaseFeature`
  case carries no token on a table row.
- Coding standards, translations and the bundle's own tests are described in
  the bundle's
  [CONTRIBUTING.md](https://github.com/marilenaRM/lumine-admin-bundle/blob/main/CONTRIBUTING.md).
