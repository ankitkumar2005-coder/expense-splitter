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

## Activity 2 — Balance / settle-up algorithm

- **Task:** Implement pure-JS `computeNets({members, expenses})` and greedy `settleUp({members, expenses})` for a shared-expense group — integer paise only, sum-zero invariant, deterministic tie-breaking.
- **Prompt given to Code0:** "Draft a pure JavaScript ESM module… Export exactly two named ESM functions: 1. computeNets({ members, expenses }) — returns object keyed by userId -> integer paise, every member defaults to 0; for each expense nets[paidBy] += amountInPaise and nets[split.user] -= split.amountInPaise; invariant: sum of all nets must equal 0, else throw. 2. settleUp({ members, expenses }) — returns { nets, transfers } where transfers is [{ from, to, amountInPaise }] with greedy algorithm: pick most-negative net (debtor) + most-positive net (creditor), transfer = min(|debt|, credit), update both, repeat until all nets 0; deterministic tie-break: lexicographically smallest userId on ties; users with net 0 excluded; positive-only transfer amounts; no input mutation; integer arithmetic only; no external libraries."
- **How Code0 helped:** Produced a complete implementation that correctly handled the two hard parts of the spec: (1) the sum-zero invariant check (`throw new Error` on violation) — this protects against corrupt data and is easy to skip when focusing on the happy path; and (2) **deterministic tie-breaking** — the condition `net === debtorNet && user < debtor` picks the lexicographically-smallest user id when two debtors owe the same amount. Without it, `Object.entries` iteration order would determine which debtor goes first, so the same group state could produce a different `transfers` ordering across calls, and the UI's settle-up plan would reshuffle on every page load. This is exactly the kind of thing a rushed implementation misses.
- **What I independently verified:** (a) Reviewed line-by-line against a 10-point checklist: named exports only, members initialized to 0, sum-zero invariant, `settleUp` calls `computeNets` (no duplicated net logic), integer-only math, tie-break present, no input mutation (`{ ...nets }` copy), net-0 users excluded from transfers, positive-only amounts, no external deps / no `console.log`. All 10 passed. (b) Ran 7 verification cases: 10000/3-way → nets A:+6667, B:−3333, C:−3334; transfers C→A 3334, B→A 3333; after applying transfers all nets are 0; 2 transfers = n−1. Self-settling pair → one transfer B→A 2500. Empty expenses → all-zero nets, empty transfers. 4-person / 5-expense → nets A:+6400, B:−3600, C:−2100, D:−700; 3 transfers all to A; all nets zeroed after applying; count = n−1. Invariant violation (splits sum 4500 for a 5000 expense) → throws "Nets do not sum to zero: 500". Determinism → two calls produce byte-identical transfers JSON. No-mutation → input arrays unchanged (JSON-compared before/after).
- **Final outcome:** Kept as-is — no edits required. Code0's output matched the spec on all 10 checklist items and all 7 verification cases. Committed in `feat(server): add balance algorithm and route`.

---

## Activity 3 ? [TITLE]

- **Task:** ...
- **Prompt given to Code0:** ...
- **How Code0 helped:** ...
- **What I independently verified:** ...
- **Final outcome:** ...

---

<!-- Add Activities 4 and 5 as they happen. Target: 3?5 entries. -->
