# Project Status
Last updated: 2026-08-22 (UI integration + customer identity wiring complete — every module now reachable and authenticated)

## Current Phase
**Phase 1: Module Development — complete.** All three teammate pull requests are merged into `develop`: PR #1 (Account & Card, Nikhita), PR #2 (Auth & Customer, Farooq), and PR #3 (Transaction & UPI, Divya). `develop` was fast-forwarded from `f0fa595` to `38eb06a` after the merged tree passed `mvn clean test` (168 tests) and `npm run build`. All three PR head commits are ancestors of `develop`, so the branch is the single unified app.

The two seams the merge left open are now closed: **every module API carries the JWT**, and **the signed-in customer's identity is resolved once and shared**. The Accounts & Cards tab is mounted and reachable. Phase 2 is unblocked.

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
| `account-card` frontend module | Integrated & building | `frontend/src/modules/account-card` — mounted in `App.jsx` as the **Accounts & Cards** tab (2026-08-22). `AccountDashboard` now imports the canonical `HorizonCard` and passes `amount`/`accountNumber`/`accountType`/`subtitle`, so real balances render instead of the component's placeholder text; `CardManagementView` maps card data onto the same four props. Reads its `customerId` from `AuthContext`. Passed `npm run build`. **Not yet exercised in a browser against the live API** |
| `transaction` module | Verified end-to-end against live DB | Deposit/withdraw/transfer/reverse + history. Live HTTP smoke test confirmed: idempotent replay returns the identical `transactionId` with no double debit (BR-TXN-001); ₹50k single-txn cap rejects ₹60k (BR-TXN-002); daily ceiling accepts a cumulative ₹100,000.00 exactly and rejects the next rupee (BR-TXN-002); 120s duplicate shield returns 409 (BR-TXN-004); balances move atomically (BR-TXN-005); FAILED records persist through rollback via the REQUIRES_NEW recorder and appear in history. Assigned: Divya |
| `upi` module | Verified end-to-end against live DB | Profile create, PIN change, pay, QR generate/scan. Live HTTP smoke test confirmed: non-`@nextgen` VPA rejected (BR-UPI-001); wrong PIN increments the counter through rollback, a correct PIN resets it, the 3rd failure sets `pin_locked_until` exactly 24h out and a correct PIN then returns 423 (BR-UPI-002) — the change-PIN endpoint feeds the same counter, so it is not a brute-force bypass; daily count ceiling rejects the 11th payment (BR-UPI-003); forged/unissued QR payloads rejected and amount tampering on a genuine QR rejected (BR-UPI-004). Fund movement delegated to the Transaction Engine. Outbox rows observed: 11 `UPIPaymentCompletedEvent`, 1 `UPIPINChangedEvent`. Assigned: Divya |
| `transaction` frontend module | Verified in browser | `frontend/src/modules/transaction` — account picker, balance card, deposit/withdraw/transfer, editable `X-Idempotency-Key`, history table. A deposit driven from the UI moved the live balance ₹1,60,013.00 → ₹1,65,013.00 and returned `TXN202608121305011127`. Assigned: Divya |
| `upi` frontend module | Verified in browser | `frontend/src/modules/upi-notification-audit` — profile create, send money, change PIN, QR generate/scan. Verified in the browser: QR generate → scan renders payee/merchant/amount; a hand-edited payload surfaces `QR_NOT_RECOGNIZED`; a payment from `ankit@nextgen` → `divya@nextgen` succeeded; `divya@nextgen` correctly returns `UPI_DAILY_COUNT_EXCEEDED` after 10 payments in a day. Assigned: Divya |
| app shell | Unified & identity-wired | `frontend/src/App.jsx` — auth-gated shell (login / register / staff login / staff activation) that, once signed in, hosts **every** module tab: Customer Profile & KYC, Staff KYC, Admin Staff Management, **Accounts & Cards**, Transactions, UPI, and the Design system showcase. Customers get their `customerId` from `AuthContext`; the seeded acting-customer buttons are gone. Staff/admin keep one explicit "acting for customer ID" field, since they have no `cust_profiles` row of their own. Vite dev proxy forwards `/api` and `/actuator` to `localhost:8080` |
| `apiClient` (frontend HTTP layer) | Single choke point | `frontend/src/modules/auth-customer/apiClient.js` is now the **only** `fetch()` call in `frontend/src` (verified by grep). Every module API — `accountCardApi`, `transactionApi`, `upiApi`, `authApi`, `customerApi` — routes through it, so all requests carry `Authorization: Bearer <token>`, lift `ApiError` fields (`errorCode`, `fieldErrors`) onto the thrown error, and share one 401 teardown path |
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

## UI integration & customer identity milestone — verified 2026-08-22 on `develop`
Closes the two seams the PR unification left open. Frontend only — **no backend file was touched** (`git status` shows 12 modified files, all under `frontend/src`). Output observed, not inferred:

- `npm run build` → **exit 0**, `vite v5.4.21`, **80 modules transformed**, zero warnings and zero errors → `index.html` 0.81 kB, CSS 32.46 kB (gzip 5.69 kB), JS 243.79 kB (gzip 70.36 kB). Up from 72 modules, confirming the `account-card` module is now in the dependency graph rather than excluded from it.
- `mvn clean test` → **BUILD SUCCESS**, `Tests run: 168, Failures: 0, Errors: 0, Skipped: 0`, 17.978 s. Unchanged, as expected for a frontend-only change.

**1. Every module API goes through `apiClient`.** `accountCardApi.js`, `transactionApi.js` and `upiApi.js` each carried their own bare `fetch` against a hardcoded `/api/v1`, sending no `Authorization` header. Against `SecurityConfig`'s `anyRequest().authenticated()` every one of those calls returned **401** for a signed-in user. All three now delegate to `apiClient`, which attaches the bearer token, parses the `ApiError` body, and centralises 401 teardown. Two supporting fixes so the consoles kept their existing diagnostics: network failures now carry `errorCode: 'NETWORK_ERROR'` (previously `undefined`, which rendered as a bare "DANGER" badge), and a response with no `ApiError` body falls back to `HTTP_<status>` rather than a flat `API_ERROR`. Idempotency is preserved — `X-Idempotency-Key` passes through `apiClient`'s per-request headers option, so BR-TXN-001 and BR-UPI replay behaviour are untouched.

**2. `customerId` is resolved once, in `AuthContext`.** `acc_accounts`, `txn_transactions` and `upi_profiles` are FK'd to `cust_profiles.id`, which is a *different* identity from the `auth_users.id` the JWT carries as `userId`. `AuthContext` now fetches `GET /api/v1/customers/profile` whenever an authenticated `CUSTOMER` session exists — on login *and* on a reload that restored the token from `sessionStorage` — and exposes `customerProfile`, `customerId`, `hasProfile`, `isProfileLoading`, `profileError`, `refreshCustomerProfile` and `applyCustomerProfile`. Details worth knowing:
  - A **404 is a state, not an error**: the customer authenticated but has no `cust_profiles` row yet. The banking tabs render a "Complete your customer profile" prompt with a button through to the profile tab instead of crashing or firing requests with an undefined id.
  - `isProfileLoading` is **derived** (`isCustomerSession && !profileResolved`), not stored. Stored-as-state, the first render of a restored session reports "not loading, no profile" and flashes the onboarding prompt at an already-onboarded customer.
  - A monotonic request-sequence ref invalidates in-flight profile loads, so a logout or fast re-login cannot be overwritten by a response already on the wire.
  - Staff and admin are never asked for a profile — they have no `cust_profiles` row, so the request could only 404.
  - `CustomerProfileView` **lost its own duplicate fetch** and now reads the context copy. Two independent fetches could drift, and the one the banking modules key on is the one that matters. Profile creation publishes through `applyCustomerProfile`, so a customer who just onboarded gets working banking tabs immediately rather than after a reload.

**3. The Accounts & Cards tab is mounted.** `AccountDashboard` imports the canonical `HorizonCard` and — the actual defect — passes `amount` rather than `balance`. `HorizonCard`'s contract is `(accountType, accountNumber, amount, subtitle)`; a `balance` prop is silently ignored and the component falls back to its hardcoded `₹ 2,45,678.90` sample, so **every account previously showed the same fake balance**. `CardManagementView` had the identical bug with `cardNumber`/`expiryDate` and is fixed the same way.

Also fixed while in there, because each was a live defect rather than a style preference:
  - **The mock-data fallback is gone.** `AccountDashboard`'s `catch` previously replaced a failed load with a fabricated account list. Invented balances on a banking screen are worse than an honest error; failures now surface with a Retry.
  - **Raw enums into `StatusBadge`.** It normalises `status` to one of four semantic tones, so passing `AccountStatus`/`CardStatus` through rendered everything as "INFO". Both files now map the enum to a tone and pass the enum as the `label`.
  - **A Freeze button no customer could use.** `AccountController` restricts freeze/unfreeze to `BANK_STAFF`/`ADMIN`, so the control could only ever return 403. It is now behind `canManageFreeze`, which `App.jsx` sets from the role.
  - `alert()` in the card block/unblock path replaced with an inline error banner; a dead `size="small"` prop removed (`Button` has no `size`); `IconCreditCard` added to `components/Icons.jsx` for the new tab.
  - `App.jsx` now waits for `isLoading` before routing. It previously painted the login screen for a frame on every reload of a live session.

The app builds and each module works, but these seams were left open by the merge and need a follow-up pass:

- ~~**Wire Transaction/UPI to the authenticated customer.**~~ **Done 2026-08-22** — `AuthContext` resolves the `cust_profiles` id and `App.jsx` passes it to all three banking modules. The seeded acting-customer buttons are deleted; staff/admin retain one explicit customer-id field because they have no profile of their own. See the milestone section above.
- **Secure the Transaction/UPI endpoints.** Half done. `transactionApi`/`upiApi` now send the bearer token via `apiClient` (2026-08-22) — that half is closed and was the cause of the 401s. Still open: **confirm `/api/v1/transactions/**` and `/api/v1/upi/**` sit behind the intended `@PreAuthorize` rules.** They were originally exercised with security disabled, so the authorization rules themselves have never been executed. This needs a live run, not a unit test.
- **PasswordEncoder bean.** Resolved during the merge — `common/config/PasswordEncoderConfig` is now the single definition (BCrypt work factor 12) and `SecurityConfig`'s duplicate was removed. No action needed.
- ~~**The Accounts & Cards tab is still absent from the unified app.**~~ **Done 2026-08-22** — the import now resolves to the canonical `HorizonCard` (`components/HorizonCard.jsx`, default export), the module is imported by `App.jsx`, and the tab is mounted for every signed-in role. `npm run build` went from 72 to 80 modules, confirming the module is in the dependency graph. The prop bug behind it (`balance` instead of `amount`, which made every account render `HorizonCard`'s hardcoded sample balance) is fixed in both `AccountDashboard` and `CardManagementView`.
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
- **Resolved 2026-08-22 — the `account-card` frontend module now compiles and is mounted.** `AccountDashboard.jsx:2` used to do `import LedgerCard from '../../components/LedgerCard'` while that file exported only the *named* `LedgerCard` / `LedgerCardExample`, so esbuild failed the whole dependency scan (`No matching export … for import "default"`) and would have taken every other screen down with it. The import is now `import HorizonCard from '../../components/HorizonCard'` — the canonical design-system card, which does have a default export and which `components/index.js` also aliases as `LedgerCard`. Fixing the import exposed a second, quieter bug: the component was being handed a `balance` prop it does not accept, so it fell back to its hardcoded `₹ 2,45,678.90` placeholder and **every account displayed the same fake balance**. `HorizonCard` takes `(accountType, accountNumber, amount, subtitle)`; both `AccountDashboard` and `CardManagementView` now pass those.
- **The authenticated UI has not been exercised in a browser.** `npm run build` passes with zero warnings and the JWT/identity wiring is code-complete, but no screen has been driven against a live backend since the change. The specific paths worth walking first: a fresh customer with no profile (expect the onboarding prompt, not a crash), a customer with a profile (expect real balances in the Accounts tab), a reload of a live session (expect no login flash and no onboarding flash), and a staff login (expect the "acting for customer ID" field). Needs Postgres up — see Next Steps 1.
- **Smoke-test data is present in the local DB**: two seeded customers (`Divya Payer`, `Ankit Payee`), their accounts, UPI profiles `divya@nextgen` / `ankit@nextgen`, and ~30 transactions. Recreate the DB (`docker compose down -v && docker compose up -d`) for a clean slate.
- **BR-UPI-003 daily count trips easily on the seeded data**: the counter is per *source account* and resets at UTC midnight (05:30 IST). `divya@nextgen` has already spent 10/10 for 2026-08-12, so every payment from Divya correctly returns `UPI_DAILY_COUNT_EXCEEDED` — the rule working, not a fault. Pay from `ankit@nextgen` (3/10) or wait for the UTC day to roll over. The UI has no "used today" indicator yet, which makes this look like a failure; worth adding a counter to the Send money panel.
- **UPI PIN state was reset for local usability**: both profiles were left PIN-locked until 2026-08-13 by the BR-UPI-002 lockout evidence, and their PINs had been rotated by the change-PIN tests, so neither could be used from the UI. Both now have `hashed_pin` = BCrypt(`1234`) with the counters cleared, written directly with SQL. `divya@nextgen` has already used its 10 daily UPI payments, so pay from `ankit@nextgen` today or wait for the UTC day to roll over.

## Next Steps
Ordered by what unblocks the most work. Item 1 closes out Phase 1; 2–5 are Phase 2.

1. **Boot the stack and walk the authenticated UI end-to-end** — the one remaining unverified item, and now the only thing standing between Phase 1 and a demo. Two things get confirmed in the same run:
   - **The merged schema against a live Postgres.** Confirm Flyway applies V1–V5 in order, `ddl-auto: validate` passes, and `/actuator/health` reports `db: UP`. The unit suite structurally cannot catch this — it never touches a datasource.
   - **The JWT + identity wiring in a browser.** Register a customer, sign in *before* creating a profile (expect the onboarding prompt), create the profile, then confirm the Accounts & Cards, Transactions and UPI tabs all load real data with no 401s in the network tab. Then sign in as staff and confirm the "acting for customer ID" field drives the same consoles.
   ```bash
   docker compose up -d && cd backend && mvn spring-boot:run
   ```
2. **Confirm the `@PreAuthorize` rules on `/api/v1/transactions/**` and `/api/v1/upi/**`** actually reject the wrong role (see Integration follow-ups). The token now reaches those endpoints, but the authorization rules have never been executed — they were built with security disabled. A customer attempting a staff-only operation should get 403, not 200.
3. Ankit hooks Event Listeners to the Notification and Audit log pipeline; the outbox is already producing `TransactionInitiated/Completed/Failed`, `UPIPaymentCompleted`, `UPIPINChanged`, and `AccountOpened` events.
4. Ankit builds Beneficiaries (out of scope for Divya's transaction/UPI work). Farooq starts the `loan` module against the `ai-loan-service` scaffold.
5. **Add a "UPI payments used today" counter** to the Send money panel. BR-UPI-003 is per source account and resets at UTC midnight; with no indicator, a correct `UPI_DAILY_COUNT_EXCEEDED` rejection reads as a bug (see Known Issues).

~~1. Farooq completes Auth & Customer modules~~ — **done**, merged as PR #2 on 2026-08-22. RBAC enforcement is live (`@EnableMethodSecurity(prePostEnabled = true)`) and `cust_profiles` rows no longer need hand-seeding.

~~2. Nikhita fixes the `LedgerCard` default import~~ — **done 2026-08-22**, along with the `amount`-vs-`balance` prop bug it was hiding. The Accounts & Cards tab is mounted; every module is now reachable in the unified UI.

~~3. Wire Transaction/UPI to the authenticated customer~~ — **done 2026-08-22**. `AuthContext` resolves the `cust_profiles` id from `GET /api/v1/customers/profile` and every module API routes through `apiClient` with the bearer token attached.

