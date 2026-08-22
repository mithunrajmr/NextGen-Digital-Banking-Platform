# Project Status
Last updated: 2026-08-22 (Phase 1 integration milestone locked in — `develop` at `38eb06a`)

## Current Phase
**Phase 1: Module Development — integration complete.** All three teammate pull requests are merged into `develop`: PR #1 (Account & Card, Nikhita), PR #2 (Auth & Customer, Farooq), and PR #3 (Transaction & UPI, Divya). `develop` was fast-forwarded from `f0fa595` to `38eb06a` after the merged tree passed `mvn clean test` (168 tests) and `npm run build`. All three PR head commits are ancestors of `develop`, so the branch is the single unified app.

Phase 2 is not blocked on integration any more. The remaining Phase 1 gaps are listed under "Integration follow-ups" — the notable one is that the Accounts & Cards **UI tab** is still unreachable (its backend is merged and tested).

## Component Status
| Component | Status | Notes |
|---|---|---|
| `common` package | Verified | Enums, Money, Phone, Email, PAN, Aadhaar (Verhoeff validated), ApiError DTO, Outbox pattern compiled and passed 3 unit tests (`mvn test`) |
| Database schema (Flyway) | Migrations combined — **not verified against a live DB** | `V1__initial_schema.sql`, `V2__staff_activation_tokens.sql`, `V3__customer_number.sql`, `V4__auth_otps.sql` (PR #2), and `V5__upi_pin_lockout.sql` (PR #3, renamed from `V2__…` on integration to resolve the version collision). Numbering is contiguous V1–V5 with no duplicates. **Not verified — Postgres was not started during the integration**, so Flyway application order and `ddl-auto: validate` are still unconfirmed on the merged schema. Run this before the next demo |
| `docker-compose.yml` | Configured | Postgres 16 container, empty schema init, Flyway owns schema |
| `DOCKER-GUIDE.md` | Verified | Docker onboarding guide & troubleshooting documentation created |
| `TEAM-MESSAGE.md` | Verified | Team kickoff brief & module assignments |
| `VERIFY-PROMPT.md` | Verified | AI module verification master prompt |
| `AI-SESSION-STARTER.md` | Verified | AI IDE session starter prompt for developer onboarding |
| `WORKFLOW-GUIDE.html` | Verified | Interactive 4-step light-mode HTML workflow guide featuring Antigravity <-> ChatGPT iteration loop, 1-click prompt copiers, and human-in-the-loop developer rules |
| `PROJECT-STATUS.md` & `AGENTS.md` | Verified | Status tracking & AI agent instruction system created |
| `frontend shared components` | Verified | Refreshed dark-nav / warm-canvas design system, `HorizonCard`, `AskAIBar`, `StatusBadge`, `Button`, `DataTable`, `FormField`. Passed production build (`npm run build`) |
| `auth` module | Integrated (PR #2) | JWT login/register, OTP verification, user & session persistence, Spring Security config, staff activation, and admin staff management. Backend + frontend `auth-customer` module. Assigned: Farooq |
| `customer` module | Integrated (PR #2) | Customer profile, KYC document submission/verification workflow, nominee & address management, staff KYC review. Backend + frontend views. Assigned: Farooq |
| `account` module | Verified | Complete backend services, entity state machine, holds, statements, outbox events, REST controller (`/api/v1/accounts`). Passed 31 unit tests (`mvn test`) |
| `card` module | Verified | Complete backend services, card entity, activation/block/unblock, limits, outbox events, REST controller (`/api/v1/cards`), and frontend UI module (`frontend/src/modules/account-card`). Passed `npm run build` |
| `transaction` module | Verified end-to-end against live DB | Deposit/withdraw/transfer/reverse + history. Live HTTP smoke test confirmed: idempotent replay returns the identical `transactionId` with no double debit (BR-TXN-001); ₹50k single-txn cap rejects ₹60k (BR-TXN-002); daily ceiling accepts a cumulative ₹100,000.00 exactly and rejects the next rupee (BR-TXN-002); 120s duplicate shield returns 409 (BR-TXN-004); balances move atomically (BR-TXN-005); FAILED records persist through rollback via the REQUIRES_NEW recorder and appear in history. Assigned: Divya |
| `upi` module | Verified end-to-end against live DB | Profile create, PIN change, pay, QR generate/scan. Live HTTP smoke test confirmed: non-`@nextgen` VPA rejected (BR-UPI-001); wrong PIN increments the counter through rollback, a correct PIN resets it, the 3rd failure sets `pin_locked_until` exactly 24h out and a correct PIN then returns 423 (BR-UPI-002) — the change-PIN endpoint feeds the same counter, so it is not a brute-force bypass; daily count ceiling rejects the 11th payment (BR-UPI-003); forged/unissued QR payloads rejected and amount tampering on a genuine QR rejected (BR-UPI-004). Fund movement delegated to the Transaction Engine. Outbox rows observed: 11 `UPIPaymentCompletedEvent`, 1 `UPIPINChangedEvent`. Assigned: Divya |
| `transaction` frontend module | Verified in browser | `frontend/src/modules/transaction` — account picker, balance card, deposit/withdraw/transfer, editable `X-Idempotency-Key`, history table. A deposit driven from the UI moved the live balance ₹1,60,013.00 → ₹1,65,013.00 and returned `TXN202608121305011127`. Assigned: Divya |
| `upi` frontend module | Verified in browser | `frontend/src/modules/upi-notification-audit` — profile create, send money, change PIN, QR generate/scan. Verified in the browser: QR generate → scan renders payee/merchant/amount; a hand-edited payload surfaces `QR_NOT_RECOGNIZED`; a payment from `ankit@nextgen` → `divya@nextgen` succeeded; `divya@nextgen` correctly returns `UPI_DAILY_COUNT_EXCEEDED` after 10 payments in a day. Assigned: Divya |
| app shell | Integrated (PR #2 + PR #3) | `frontend/src/App.jsx` — auth-gated shell (login / register / staff login / staff activation) that, once signed in, hosts all module tabs: Customer Profile & KYC, Staff KYC, Admin Staff Management, Transactions, UPI, and the Design system showcase. Transactions/UPI currently use an acting-customer selector pending identity wiring (see "Integration follow-ups"). Vite dev proxy forwards `/api` and `/actuator` to `localhost:8080` |
| `loan` module | Not started | Assigned: Teammate 4 (Farooq) |
| `notification` module | Not started | Assigned: Teammate 5 (Ankit) |
| `audit` module | Not started | Assigned: Teammate 5 (Ankit) |
| `ai-loan-service` | Scaffolding done | Bare FastAPI app in `ai-loan-service/app/main.py` with `/health` endpoint |
| frontend shared components | Shared library built | `LedgerCard`, `StatusBadge`, `Button`, `DataTable`, `FormField` |

## Phase 1 integration milestone — verified 2026-08-22 on `develop` @ `38eb06a`
Commands run on the merged tree immediately before and after the fast-forward; output observed, not inferred:

- `mvn clean test` → **BUILD SUCCESS**, `Tests run: 168, Failures: 0, Errors: 0, Skipped: 0` across all 21 test classes. 166 main + 21 test sources compiled clean on Java 21 (`release 21`).
- `npm run build` → **exit 0**, `vite v5.4.21`, 72 modules transformed → `index.html` 0.81 kB, CSS 28.57 kB, JS 235.01 kB (gzip 68.11 kB). Confirms the `App.jsx` and `vite.config.js` conflict resolutions.
- `git merge --ff-only integration/unify-prs` → **fast-forward `f0fa595` → `38eb06a`**, no merge commit created. All three PR heads (`9e3fad4`, `575a0a7`, `de1f9f6`) confirmed ancestors of `develop`.
- Authorship preserved across the integration: 11 commits by Farooq, 5 by manjunathy (Divya's branch), 2 integration commits.
- Net effect vs the pre-merge `develop`: 176 files changed, +16,808 / −27 lines.

**Not verified — Postgres was never started during this integration.** Flyway V1–V5 application against a fresh database and Hibernate `ddl-auto: validate` on the combined schema remain unconfirmed. This is the one class of failure the unit suite structurally cannot catch (the tests do not touch a datasource), so treat it as an open risk until run:
```bash
docker compose up -d && cd backend && mvn spring-boot:run
```

## Integration follow-ups (from the PR #2 + PR #3 unification, 2026-08-22)
The app builds and each module works, but these seams were left open by the merge and need a follow-up pass:

- **Wire Transaction/UPI to the authenticated customer.** The `transaction` and `upi` frontends take an explicit `customerId`, while the auth system resolves identity from the JWT. `App.jsx` currently bridges this with an acting-customer selector (seeded ids). Replace it by deriving the customer id from the signed-in user's profile.
- **Secure the Transaction/UPI endpoints.** PR #2 added Spring Security (`SecurityConfig`). Confirm `/api/v1/transactions/**` and `/api/v1/upi/**` sit behind the intended auth rules — they were previously exercised with security disabled — and that `transactionApi`/`upiApi` send the bearer token.
- **PasswordEncoder bean.** Resolved during the merge — `common/config/PasswordEncoderConfig` is now the single definition (BCrypt work factor 12) and `SecurityConfig`'s duplicate was removed. No action needed.
- **The Accounts & Cards tab is still absent from the unified app.** This is the one module the unification did not make reachable: `frontend/src/modules/account-card` is not imported by `App.jsx`, because `AccountDashboard.jsx:2` still does `import LedgerCard from '../../components/LedgerCard'` while that file exports only *named* `LedgerCard` / `LedgerCardExample`. esbuild fails the whole dependency scan on it, which would take every other screen down with it — so the tab stays out until the import is fixed to `import { LedgerCard } from …`. Owner: Nikhita (untouched here per AGENTS.md §3). The backend `account`/`card` modules are fully merged and tested; only the UI entry point is missing.
- **Close PR #1** (`nikhitamdesai`) on GitHub as already-integrated — its head commit is an ancestor of `develop`.

## Local Toolchain (verified 2026-08-12)
- JDK 21 (`openjdk 21.0.12`, keg-only) and Maven 3.9.16 installed via Homebrew. `openjdk@21` is not symlinked, so `export JAVA_HOME=/opt/homebrew/opt/openjdk@21` is required.
- Postgres 16 running via `docker compose up -d` (`nextgen-postgres`); `pg_isready` confirmed accepting connections with an empty schema for Flyway.
- `mvn compile` → **BUILD SUCCESS** (92 source files, Java 21 release target).
- `mvn test` → **BUILD SUCCESS**, `Tests run: 51, Failures: 0, Errors: 0, Skipped: 0`.
- `mvn spring-boot:run` → **`Started NextGenBankingApplication`**, Tomcat on 8080, `/actuator/health` returns `{"status":"UP"}` with `db: UP`.
- Node 26.7.0 / npm 11.19.0 installed via Homebrew. `npm install` → 0 vulnerabilities blocking; `npm run dev` → **`VITE v5.4.21 ready`** on 5173, app served and rendering live API data.
- `brew install node` left `ca-certificates` half-installed (its post-install step is killed inside Homebrew's sandbox), so no CA bundle existed and every `npm install` failed with `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`. Fixed by running the formula's own post-install by hand and linking it where OpenSSL looks:
  ```bash
  /opt/homebrew/Cellar/ca-certificates/*/libexec/post-install \
    /opt/homebrew/Cellar/ca-certificates/*/share/ca-certificates/cacert.pem \
    /opt/homebrew/etc/ca-certificates/cert.pem
  ln -sfn /opt/homebrew/etc/ca-certificates/cert.pem /opt/homebrew/etc/openssl@3/cert.pem
  ```

## How to run locally
```bash
cd backend
export JAVA_HOME=/opt/homebrew/opt/openjdk@21
docker compose -f ../docker-compose.yml up -d     # Postgres 16
mvn spring-boot:run
```
Until the `auth` module lands, Spring Boot's default security blocks every `POST` (its CSRF filter runs before Basic auth, so unauthenticated POSTs come back as `401`). ~~To exercise the APIs, start the app with security auto-config off:~~ **Obsolete as of the 2026-08-22 integration** — PR #2's `SecurityConfig` now owns security. Register or log in through the UI, or get a token directly:
```bash
curl -s -X POST http://localhost:8080/api/v1/auth/customer/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"<email>","password":"<password>"}'
```
Send it as `Authorization: Bearer <token>` on subsequent calls. `/actuator/**` and the Swagger endpoints remain public.
Then start the UI in a second terminal and open <http://localhost:5173>:
```bash
cd frontend
npm install
npm run dev
```
Vite proxies `/api` and `/actuator` to `localhost:8080`, so the browser stays same-origin and the backend needs no CORS config.

`acc_accounts.customer_id` is FK-constrained to `cust_profiles`, so opening an account requires a customer row. Now that the `customer` module is integrated, create one through the app (register, then submit KYC and have staff verify it) rather than seeding SQL by hand.

## Known Issues / Blockers
- **Slow Maven Central throughput**: the first dependency resolution failed after 32 min with `Read timed out` (transfers as low as tens of B/s). Re-running with `-Dmaven.wagon.rto=600000 -Dmaven.wagon.http.retryHandler.count=10` succeeded because Maven resumes from the local cache. Use those flags on a cold `~/.m2`.
- **Three pre-existing compile breaks fixed** (the repo did not compile before this work):
  1. `common`: `ResourceNotFoundException` had only a 3-arg constructor while `account`/`card` call a single-arg form in 6 places — added an additive `ResourceNotFoundException(String)`.
  2. `common`: no `PasswordEncoder` bean existed, but `card` and `upi` both inject one (Spring Security does not auto-configure it) — added `common/config/PasswordEncoderConfig` (BCrypt). Without this the app cannot boot.
  3. `account`: `Account.getBalanceAsMoney()`/`getAvailableBalanceAsMoney()` passed `Currency.getInstance(currency)` into `Money(BigDecimal, String)` — 2 type errors. Now pass the `String` currency directly; removed the unused `java.util.Currency` import.
  Flag all three for whole-team awareness per AGENTS.md §3.
- **New migration `V5__upi_pin_lockout.sql`** (renamed from `V2__…` during the PR #2 + PR #3 integration to clear a version collision): adds `pin_failed_attempts`, `pin_locked_until`, `created_at` to `upi_profiles` (required by BR-UPI-002 lockout + entity mapping) plus UPI indexes. Additive only. Applied successfully to the live DB under its old number; a DB that already ran it as V2 will need `flyway repair` or a clean re-create.
- **Resolved by the integration — `Account.close()` state machine.** `develop` had relaxed `close()` to accept `ACTIVE`; `06-state-machines.md` §2 defines only `CLOSURE_REQUESTED → CLOSED`. The strict guard is restored (see CHANGELOG 2026-08-22). Flag to the team: closing an account is a **two-step** call, `requestClosure()` then `close()`.
- **Resolved by the integration — auth is now wired.** PR #2's `SecurityConfig` is present with `@EnableMethodSecurity(prePostEnabled = true)`, so the `@PreAuthorize` annotations on the transaction/UPI controllers are now live rather than inert. The `SPRING_AUTOCONFIGURE_EXCLUDE` workaround previously needed to exercise the APIs is obsolete — do not use it; obtain a JWT from `/api/v1/auth/customer/login` instead. Note the corollary: those endpoints were verified with security disabled, so re-confirm they sit behind the intended rules (see Integration follow-ups).
- **Resolved by the integration — the duplicate `PasswordEncoder` bean.** PR #2's `SecurityConfig` and PR #3's `common/config/PasswordEncoderConfig` both declared one, which would have aborted startup with `BeanDefinitionOverrideException`. `common` now owns the single bean at BCrypt work factor 12; all five by-type consumers (`AdminBootstrapRunner`, `AuthServiceImpl`, `StaffActivationServiceImpl`, `CardServiceImpl`, `UpiServiceImpl`) resolve to it.
- **`account-card` frontend module does not compile** (owner: Nikhita, flagged not fixed — outside Divya's domain per AGENTS.md §3). `frontend/src/modules/account-card/AccountDashboard.jsx:2` does `import LedgerCard from '../../components/LedgerCard'`, but `components/LedgerCard.jsx` exports only `LedgerCard` and `LedgerCardExample` — there is no default export. esbuild fails the whole dependency scan on it (`No matching export in "src/components/LedgerCard.jsx" for import "default"`), which takes every other screen down with it. The Accounts & Cards tab is therefore left out of `App.jsx` until the import is corrected to `import { LedgerCard } from …` (or `HorizonCard`, which `components/index.js` also aliases as `LedgerCard`).
- **Smoke-test data is present in the local DB**: two seeded customers (`Divya Payer`, `Ankit Payee`), their accounts, UPI profiles `divya@nextgen` / `ankit@nextgen`, and ~30 transactions. Recreate the DB (`docker compose down -v && docker compose up -d`) for a clean slate.
- **BR-UPI-003 daily count trips easily on the seeded data**: the counter is per *source account* and resets at UTC midnight (05:30 IST). `divya@nextgen` has already spent 10/10 for 2026-08-12, so every payment from Divya correctly returns `UPI_DAILY_COUNT_EXCEEDED` — the rule working, not a fault. Pay from `ankit@nextgen` (3/10) or wait for the UTC day to roll over. The UI has no "used today" indicator yet, which makes this look like a failure; worth adding a counter to the Send money panel.
- **UPI PIN state was reset for local usability**: both profiles were left PIN-locked until 2026-08-13 by the BR-UPI-002 lockout evidence, and their PINs had been rotated by the change-PIN tests, so neither could be used from the UI. Both now have `hashed_pin` = BCrypt(`1234`) with the counters cleared, written directly with SQL. `divya@nextgen` has already used its 10 daily UPI payments, so pay from `ankit@nextgen` today or wait for the UTC day to roll over.

## Next Steps
Ordered by what unblocks the most work. Items 1–2 close out Phase 1; 3–5 are Phase 2.

1. **Verify the merged schema against a live Postgres** — the only unverified item in the integration (see the milestone section). `docker compose up -d && mvn spring-boot:run`, confirm Flyway applies V1–V5 in order, `ddl-auto: validate` passes, and `/actuator/health` reports `db: UP`. Do this before any demo.
2. **Nikhita fixes the `LedgerCard` default import** in `AccountDashboard.jsx:2` (see Known Issues) — one line, after which the Accounts & Cards tab can be added to `App.jsx` in one more. This is the last module missing from the unified UI.
3. **Wire Transaction/UPI to the authenticated customer** and confirm their endpoints sit behind `SecurityConfig` (see Integration follow-ups). They were built and verified before auth existed, so this seam has never been exercised.
4. Ankit hooks Event Listeners to the Notification and Audit log pipeline; the outbox is already producing `TransactionInitiated/Completed/Failed`, `UPIPaymentCompleted`, `UPIPINChanged`, and `AccountOpened` events.
5. Ankit builds Beneficiaries (out of scope for Divya's transaction/UPI work). Farooq starts the `loan` module against the `ai-loan-service` scaffold.

~~1. Farooq completes Auth & Customer modules~~ — **done**, merged as PR #2 on 2026-08-22. RBAC enforcement is live (`@EnableMethodSecurity(prePostEnabled = true)`) and `cust_profiles` rows no longer need hand-seeding.

