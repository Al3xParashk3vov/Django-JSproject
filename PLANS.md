# StackBridge milestones

Keep each checklist item small enough for a separate commit. Run the checks in `AGENTS.md` before committing.

## Phase 1 — Core and tooling

- [x] Define the lesson schema, valid and broken fixtures, and 18 contract tests in `src/core/`.
- [x] Implement step navigation, state replay, prediction gates, track changes, and structured validation errors.
- [x] Configure npm, strict TypeScript, ESLint, Vitest, and Vite. Verify the placeholder production build.

## Phase 2A — Interactive reader

- [x] Validate the fixture before rendering Django, Express, or side-by-side views. Preserve the step on track changes.
- [x] Bundle Shiki for Python, JavaScript, and TypeScript. Check highlighted ranges against the fixture.
- [x] Connect navigation, prediction prompts, call stacks, request and response state, and SQL counts to the stepper.
      Verify both correct and incorrect guesses unlock progress and reset clears answers.

## Phase 2B — Lesson selection and concept translation

- [x] Validate the lesson registry, report lesson IDs and issue paths, and reset the trace on lesson changes.
- [x] Add static navigation and a searchable Concept Translator with category filters and paired Shiki examples.
- [x] Test registry validation and concept filtering outside the core.

## Phase 3A — Lesson content (complete)

- [x] Register the eight published lessons for automatic validation.
- [x] Add comparisons for routing, class-based views and handlers, middleware, ORM queries, and error handling.
      Verify each trace against Django 6.1 and Express 5.3.0 before publishing.

## Phase 3B — Runtime verification (complete)

- [x] Verify all eight lessons with isolated Express 5.3.0 and Django 6.1.4 suites under `verify/`.
- [x] Run frontend checks and both runtime suites on every push and pull request.

## Phase 4 — Static release preparation (complete)

- [x] Check keyboard navigation, focus, contrast, and narrow layouts in the production preview.
- [x] Defer syntax highlighting and load the TypeScript grammar only when needed.
- [x] Document the lessons, architecture, verification commands, limitations, and Render settings.

## Pending — Live Render deployment

- [ ] Configure Render Static Sites with build command `npm ci && npm run build` and publish directory `dist`.
- [ ] Verify a fresh load, reload, lesson navigation, and local assets on the deployed site. Replace the README demo placeholder with its URL.
