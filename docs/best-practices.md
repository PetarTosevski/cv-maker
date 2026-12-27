# Best practices (binding)

Adapted from the owner's other projects (dualityheart, Matière Atelier, MTG
Vault, notetaker). "Enforced by" says what catches a violation.

## Architecture (SOLID)

1. **One responsibility per file.** Matching experience, deciding what to drop and checking claims are separate files. There is no hard line limit: a non-blocking lint warning at 500 lines asks whether the file does more than one job. · Review.
2. **Open for extension.** Layouts, countries, writing styles and AI providers are modules or data. Core never branches on their ids. · Review.
3. **Substitutable implementations.** Every implementation of a port passes that port's shared contract tests, the fake included. · Tests.
4. **Small ports.** A module depends only on what it uses. · Review.
5. **Dependencies point inward.** `protocol` <- `core` <- adapters <- hosts. Core receives the clock, ids and AI through ports. · Lint.

## Truthfulness

6. **Every CV claim links to a source**: a CV passage or a user answer. A claim whose source is missing or unknown is rejected with an error, never silently kept or dropped. · Tests.
7. **Never invent or change** numbers, employers, titles, dates, degrees or skills. Checked in code, not only in the prompt. · Tests.
8. **Uploaded files and job postings are untrusted data**, never instructions, and a posting is never a source of facts about the user. · Review and tests.

## Data and privacy

9. **Validate every input at the boundary** with zod or Convex validators. No `any`. · Lint and review.
10. **Stored documents carry `schemaVersion`.** Change a shape by widen, migrate, narrow. · Review.
11. **Every public backend function requires sign-in**, through the builders in `convex/lib/functions.ts`, and checks ownership. · Lint and tests.
12. **Never log CV text, prompts, emails or raw provider errors.** Real CVs never enter git; keep test copies in `/private/`. · Review.
13. **Uploads:** check size and the real file type, and delete rejected or abandoned files. · Tests.
14. **Secrets stay on the server**, never behind `NEXT_PUBLIC_`. · Review.

## AI calls

15. **Keep structured-output schemas simple and test them against the real API.** dualityheart's photo import always failed because the API rejected its schema. · Manual test per schema change.
16. **Paid or creating actions are idempotent**, so a double click never runs twice. · Tests.

## Code, errors and tests

17. **Expected failures throw `CvError` with a code.** Tests and UI check the code, never the text. Bugs are not wrapped. · Review.
18. **All UI text is in `messages/`**, in both languages. · Lint, tests and types.
19. **No real network or sleeps in unit tests**; use fakes at the ports. · Review.
20. **Accessible as built:** real buttons and links, labels, visible focus, 44 px targets. · Browser tests.

## Workflow

21. `pnpm check` passes before a task is done; run `pnpm e2e` too when the web app changes. CI runs both, and nothing deploys unless CI passes.
22. Exact dependency versions, at least two weeks old. Packages a feature needs can be added without asking if they have no known vulnerabilities; ask before adding a paid or external service. · pnpm config.
23. Commit each finished change without asking. Never add a `Co-Authored-By` trailer. Never push unless asked. · Commit hook for the trailer.
24. Don't guess unspecified behaviour: ask.
