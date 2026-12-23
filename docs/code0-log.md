# Code0 Activity Log

This log documents specific tasks where I used the Frigga **Code0** VS Code extension (`frigga.code0`) during development of the Expense Splitter app. Each entry records the task, how Code0 helped, what I independently verified, and the final outcome.

> **How I verified Code0 output:** every snippet Code0 produced was read line-by-line, then exercised against a manual test (or an automated vitest test) before being committed. Where Code0's output was rejected or edited, that is noted under "final outcome".

---

## Activity 1 — Zod validation schemas for auth routes

- **Task:** Draft Zod v4 validation schemas (`registerSchema`, `loginSchema`) for the JSON bodies of `POST /api/auth/register` and `POST /api/auth/login`.
- **Prompt given to Code0:** "Draft a single file of Zod v4 validation schemas for an Express auth API. Context: MERN stack, ESM (package.json has "type": "module"), Zod v4 is installed. Output should be a file I can save as src/schemas/auth.schema.js. Export exactly two named exports: 1. registerSchema — name (string, trimmed, min 2, max 80, required), email (valid email, lowercased, trimmed, max 254, required), password (string, min 8, max 128, required — no complexity rules, NIST recommends length over complexity). Use Zod v4 API (z.email() rather than deprecated z.string().email()). 2. loginSchema — email (valid email, lowercased, trimmed, required), password (string, min 1, required — DO NOT enforce register min 8 here; any non-empty string should reach bcrypt.compare). Constraints: default z.object() (strip unknown keys), named ESM exports, no extra fields, no middleware/DB calls, no default values."
- **How Code0 helped:** Produced both schemas in one pass with the correct field set, correct length bounds, and — the subtle one — the correct asymmetry between register password (`min 8`) and login password (`min 1`). That asymmetry is easy to miss if you naively reuse one schema for both endpoints; Code0 got it right and that saved me from a lockout bug for users whose stored passwords predated any min-8 rule.
- **What I independently verified:** Reviewed the output line-by-line against the prompt and found two deviations: (1) it used the deprecated Zod 3 form `z.string().email()` instead of the requested `z.email()` (Zod 4 native), and (2) it omitted `.max(254)` on email. I added `.max(254)` manually. I *kept* `.email()` rather than switching to `z.email()` because Zod's transform ordering means `z.string().trim().toLowerCase().email()` trims *before* the email check (so `"  A@B.COM  "` passes), whereas `z.email().trim()` validates the raw whitespace string first and would reject it. The Zod 4 deprecation is TypeScript-only — no runtime effect. I then ran 8 verification cases via `safeParse`: (1) valid register → true, (2) bad email → false, (3) short password → false, (4) short name → false, (5) whitespace+uppercase input is trimmed+lowercased, (6) login empty password → false, (7) login 1-char password → true (asymmetry with register confirmed), (8) unknown field `admin: true` is silently stripped. All 8 matched expected behavior.
- **Final outcome:** Edited — added `.max(254)` on both email fields; kept the deprecated `.email()` form with the ordering rationale documented. Committed in `feat(server): add auth schemas, service, middleware and routes`.

---

## Activity 2 ? [TITLE]

- **Task:** ...
- **Prompt given to Code0:** ...
- **How Code0 helped:** ...
- **What I independently verified:** ...
- **Final outcome:** ...

---

## Activity 3 ? [TITLE]

- **Task:** ...
- **Prompt given to Code0:** ...
- **How Code0 helped:** ...
- **What I independently verified:** ...
- **Final outcome:** ...

---

<!-- Add Activities 4 and 5 as they happen. Target: 3?5 entries. -->
