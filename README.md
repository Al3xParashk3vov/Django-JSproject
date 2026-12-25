# StackBridge

StackBridge helps Django developers read Express code by tracing the same HTTP request through **Django 6.1** and **Express 5.3.0**. If you know where a class-based view receives its arguments and returns a response, the next questions are where Express puts those arguments, which callback runs next, and what actually ends the request.

## Live demo

Render URL placeholder — `https://your-site-name.onrender.com`

Try **Lesson 02** in the **Trace Explorer**. Predict what happens when middleware skips `next()`, then follow the missing header to a 400 response. Switch between the paired and single-framework views without losing your step. The inspector shows the call stacks, request and response changes, and SQL count.

Use **←** and **→** to step, **R** to reset, and **?** for shortcuts. The **Concept Translator** lets you search 12 paired examples by concept, code, or category.

## Lessons

| # | Lesson | Code-reading trap |
|---|---|---|
| 01 | Read a route parameter | Django passes `name` to `get()` as a keyword argument. The Express handler reads `req.params.name`. |
| 02 | Short-circuit a middleware chain | Omitting both a response and `next()` leaves the client waiting. Sending JSON still lets execution reach a later `next()` unless the guard returns. |
| 03 | Validate a POST JSON body | A route before `express.json()` sees `undefined` here. Even after parsing, a numeric title still fails the string check and returns 422. |
| 04 | Read query strings without mutation | Django’s `get()` takes the last repeated value. Express’s read-only `req.query` getter reparses each time. The default parser groups repeats into an array and keeps `sort[by]` literal. |
| 05 | Order routes before a named wildcard | A catch-all registered first can swallow `/health`. Django captures one string. Express `/*splat` captures segments as an array and excludes `/`. |
| 06 | Handle a rejected async request | Express 5 forwards a rejected handler promise to four-argument error middleware. The middleware maps `ENOENT` to 404 because `res.status()` needs a number. |
| 07 | Avoid N+1 queries with fetch modes | `list(rows)` loads the books. With `FETCH_PEERS`, the first author access triggers one batch query. Awaiting a lookup per book would repeat the N+1 pattern. |
| 08 | Guard a delete before cascading | A guard registered after the delete runs too late. Scope the delete by owner. Django’s `DB_CASCADE` leaves child deletion to the database, bypassing child delete signals. |

## Architecture and verification

- **Static frontend** — React, TypeScript, and Vite produce a self-contained `dist/`. The lesson registry validates local data before rendering. The framework-independent stepper in `src/core/` replays state changes and gates predictions. Shiki highlights snippets after the reader renders. The browser never executes them.
- **Runtime checks** — [Isolated suites](verify/README.md) exercise all eight scenarios separately. Express 5.3.0 uses temporary loopback ports. Django 6.1.4 uses its test client and in-memory SQLite. Neither suite ships with the site.
- **CI** — [GitHub Actions](.github/workflows/ci.yml) runs the frontend checks and both runtime suites on every push and pull request. See [known limitations](KNOWN_LIMITATIONS.md) for what the traces and tests cover.

## Run locally

Use Node.js 26 and npm. Start each command block at the repository root.

### Development

```sh
npm ci
npm run dev
```

### Frontend checks and production preview

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

### Express verification

```sh
cd verify/express
npm ci
npm test
cd ../..
```

### Django verification

Use Python 3.12+ with venv and SQLite.

```sh
python3 -m venv /tmp/stackbridge-verify
/tmp/stackbridge-verify/bin/python -m pip install -r verify/django/requirements.txt
/tmp/stackbridge-verify/bin/python verify/django/lessons.py
```

## Deploy to Render

Create a **Static Site** from the repository root. Set the build command to `npm ci && npm run build` and the publish directory to `dist`. Use Node.js 26. The site needs no running backend, database, or API keys.

## Screenshots to capture

- `docs/screenshots/trace-explorer.png` — Lesson 07 at step 5, with both code panes and the inspector showing two SQL queries.
- `docs/screenshots/concept-translator.png` — Filter by Routing and show the class-based view alongside its Express handler.
