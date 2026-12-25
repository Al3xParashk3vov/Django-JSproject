# StackBridge

StackBridge teaches request flow by comparing Django 6.1 and Express 5.3.
Keep the app fully static. Lessons are local data. Never execute lesson snippets in the browser.

## Commands

Run from the repository root. Verified with Node.js 26.14.0 and npm 11.21.3.

- `npm ci` installs the locked dependencies.
- `npm run dev` starts Vite for development.
- `npm test` runs Vitest once.
- `npm run typecheck` checks the app, tests, and Vite config without emitting files.
- `npm run lint` runs ESLint with zero warnings allowed.
- `npm run build` generates the static site in `dist/`.
- `npm run preview` serves the most recent build locally.

Run tests, typecheck, lint, and build before handing off changes.

## Ownership

- `src/core/` owns lesson types, validation, execution state, unit tests, and test fixtures.
  Keep it independent of React, Shiki, and browser APIs.
- `src/main.tsx` mounts React. Keep `index.html` limited to the document shell.
- Future `src/ui/` owns React views, controls, and highlighting. Use the core stepper for navigation.
- Future `src/lessons/` owns published lessons. Validate them with the core validator.
- Root configuration owns tooling and deployment settings. Never edit generated `dist/` files.

## Guardrails

- Keep changes small and scoped to the current milestone in `PLANS.md`.
- Never edit, skip, weaken, or delete existing tests to make code pass.
  Report contradictions between a test and the schema before changing either.
- Keep TypeScript strict. Avoid `any`, unsafe casts, and blanket lint suppressions.
- Never invent framework behavior. Verify claims against versioned documentation or a reproducible check.
- Never commit secrets, credentials, or environment files. The browser bundle is public.
- Keep runtime dependencies minimal. No server, API keys, or live database are required.
