# Expense Splitter (Splitwise-lite)

A MERN-stack web app for splitting shared expenses among a group. Users register, create groups with members by email, add expenses (equal split), and view balances + a minimal settle-up plan ("who owes whom"). All money is stored and computed as **integer paise** (₹1 = 100 paise) — never floats.

## 1. Project name and description

**Expense Splitter (Splitwise-lite)** — full-stack JavaScript app for shared group expenses. Users authenticate with bcrypt + JWT, create groups, add members, record expenses (payer + subset to split among), and see computed net balances plus a greedy settle-up transfer plan.

The core non-trivial piece is `server/src/services/balanceService.js`: it computes each member's net (paid − owed), asserts sum-zero, then pairs largest debtor with largest creditor until everyone is settled (≤ n−1 transfers).

## 2. Features and functionality

- **Auth** — register/login with email + password (bcryptjs cost 10). JWT (7-day TTL) on success; validated by `requireAuth` on protected routes.
- **Groups** — create with name + member emails (resolved to ids server-side), list groups you're in, view a group's members.
- **Expenses** — add with amount (₹ → paise), payer, description, split subset. Equal split, deterministic remainder (floor share + extra paise to earliest sorted ids).
- **Balances** — per-member net positions and a greedy settle-up plan.
- **Validation** — zod on every write + Mongoose schema validators (cross-field invariant: sum of splits == amount).
- **Centralised error handling** — ZodError → 400 (with details), Mongoose ValidationError → 400, duplicate key → 409, custom `err.status` → that status, else 500.
- **Tests** — 36 vitest tests (12 unit + 24 integration via supertest). `npm test` in `server/` runs them all.

## 3. Technologies used

**Server:** Node 22+ ESM, Express 5, MongoDB Atlas + Mongoose 9, bcryptjs, jsonwebtoken, zod, cors, dotenv, vitest, supertest.

**Client:** React 19, Vite 8, react-router-dom 7, plain CSS.

**Tooling:** Git/GitHub, Frigga **Code0** VS Code extension (log: `docs/code0-log.md`).

## 4. Application architecture

```
expense-splitter/
├── server/                  # Express API (port 5000)
│   ├── src/
│   │   ├── app.js           # cors, json, routers, error handlers
│   │   ├── server.js        # entry: dotenv, connectDB, listen
│   │   ├── config/db.js
│   │   ├── models/          # User, Group, Expense
│   │   ├── schemas/         # zod + splitEqual helper
│   │   ├── services/        # authService, balanceService
│   │   ├── middleware/      # requireAuth, errorHandler, notFound
│   │   └── routes/          # auth, groups, expenses
│   └── tests/
├── client/                  # React SPA (port 5173)
│   ├── src/
│   │   ├── api.js           # fetch wrapper + all API calls
│   │   ├── auth.jsx         # AuthContext + useAuth
│   │   ├── App.jsx          # routes, navbar, RequireAuth
│   │   └── pages/           # Login, Register, Groups, GroupDetail
│   └── package.json
├── docs/
│   ├── code0-log.md         # 3–5 Code0 activity entries
│   └── screenshots/
└── README.md
```

**Request flow** — `POST /api/expenses` hits the router (`router.use(requireAuth)` so unauth'd requests never reach the handler) → zod validates → route loads group + verifies payer/split members are group members → `splitEqual()` produces int splits summing exactly to `amountInPaise` → `Expense.create()` runs the Mongoose validator (incl. cross-field invariant) → response. Errors → Express 5 async → central `errorHandler`.

**Money as integers** — `amountInPaise` (int ≥ 0). `splitEqual`: floor + remainder to earliest sorted ids → sum === amount. Balance math int-only. `computeNets` throws if sum ≠ 0.

## 5. Setup and installation instructions

Prereqs: Node 22+, npm, MongoDB Atlas cluster + IP whitelist.

```bash
git clone https://github.com/ankitkumar2005-coder/expense-splitter.git
cd expense-splitter

cd server
npm install
cp .env.example .env
# edit .env — set MONGO_URI and JWT_SECRET (≥ 32 chars; 64-char random hex ideal)
npm test        # 36 tests, uses an isolated <db>-test database

cd ../client
npm install
```

## 6. Instructions to run the application

Two terminals, from repo root:

**Terminal A — API**
```bash
cd server && npm run dev
# → MongoDB connected: <db>
# → API listening on http://localhost:5000
```

**Terminal B — React**
```bash
cd client && npm run dev
# → VITE ready → http://localhost:5173/
```

Open **http://localhost:5173/** → register → create a group (member emails) → add expenses → view balances/settle-up.

Health check: `GET http://localhost:5000/api/health` → `{"ok":true,"service":"expense-splitter-api"}`.

## 7. Screenshots or short demonstration

**Login**

![Login page](docs/screenshots/01-login.png)

**Register**

![Register page](docs/screenshots/02-register.png)

**Groups list + create group**

![Groups list](docs/screenshots/03-groups.png)

**Group detail — balances, settle-up, expenses, add expense**

![Group detail](docs/screenshots/04-group-detail.png)

**Walkthrough** — register → create group with member emails → click into group → add expense (description, amount ₹, payer, split among) → balances show per-member nets + settle-up ("X pays Y ₹Z"). Adding another expense recalculates.

## 8. AI development experience — how I used Code0

I used the Frigga **Code0** VS Code extension (`frigga.code0`) as a pair-programmer throughout — every snippet was reviewed, verified against tests, and either accepted or edited before commit. Deviations are documented in [`docs/code0-log.md`](docs/code0-log.md).

Pattern used:
1. **Write the spec first** — interfaces and invariants designed before prompting, so Code0 was asked for a specific design, not guessing.
2. **Prompt with the spec** — precise instructions incl. types, edge cases, constraints ("integer-only math, no division").
3. **Review the diff against a checklist** — e.g. for balance: named exports, sum-zero invariant, deterministic tie-breaking, no input mutation, positive-only transfers, no external deps.
4. **Exercise the code** — concrete cases with expected outputs (10000/3-way, self-settling pair, empty input, invariant violation, determinism, no-mutation).
5. **Edit / reject where needed** — e.g. Code0 got the register/login password asymmetry right but used deprecated `z.string().email()` and omitted `.max(254)` on email; I added the max and kept `.email()` for transform-ordering correctness.

Full log with 5 activities: [`docs/code0-log.md`](docs/code0-log.md).

## 9. 3-5 specific tasks where I used Code0

1. **Zod validation schemas for auth routes** — Activity 1. Code0 drafted `registerSchema` and `loginSchema`; I verified 8 cases incl. register `min 8` / login `min 1` asymmetry, added a missing `.max(254)` on email, documented why I kept deprecated `.email()` ordering.
2. **Balance / settle-up algorithm** — Activity 2. Code0 produced `computeNets` + `settleUp` with sum-zero invariant and deterministic tie-breaking. I verified 10 checklist items + 7 cases (10000/3-way, self-settling pair, empty expenses, 4-person/5-expense, invariant violation, determinism, no input mutation) — all passed, kept as-is.
3. **Expense schema + `splitEqual` rounding helper** — Activity 3. Equal split with deterministic remainder. Verified 10000/3 → 3334+3333+3333, order-independence, edge cases (1 paise / 3).
4. **`GroupDetailPage` component structure** — Activity 4. Code0 suggested the three-section layout and `Promise.all` parallel-load. I adapted balance rendering to include the settle-up transfer plan, verified `allSettled` empty-state logic, and fixed an `api.js` regression from an earlier edit.
5. **Error-path mapping** — Activity 5. Code0 drafted the branch table for the central error handler (ZodError, ValidationError, 11000, CastError, custom `status`). I verified each branch with integration tests asserting the exact status codes (400 / 409 / 401).

---

**Public repo:** https://github.com/ankitkumar2005-coder/expense-splitter
**Tests:** `cd server && npm test` → 36 passed.