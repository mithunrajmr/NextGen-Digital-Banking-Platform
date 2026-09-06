# NextGen Digital Banking Platform 🏦

> A production-grade, modular digital banking system built with **Spring Boot 3.3.4 (Java 21)**, **PostgreSQL 16**, and **React 18 (Vite)**.

---

## 📌 Architecture & Modules

The platform is architected as a domain-driven modular monolith with strict package isolation and an asynchronous Transactional Outbox pattern:

```
NextGen-Digital-Banking-Platform/
├── backend/                             # Spring Boot 3.3.4 Monolith (Java 21)
│   ├── src/main/java/com/nextgen/bank/
│   │   ├── common/                      # Shared value objects, money, enums, outbox publisher
│   │   ├── auth/                        # JWT authentication, registration, OTP, staff provisioning
│   │   ├── customer/                    # Customer profile onboarding, KYC document review
│   │   ├── account/                     # Account lifecycle (Savings/Current), holds, balances
│   │   ├── card/                        # Debit card issuance, freeze/unfreeze, limit controls
│   │   ├── transaction/                 # Fund transfer, deposit, withdrawal, idempotency engine
│   │   ├── upi/                         # UPI VPA management (@nextgen), PIN lockout, QR payments
│   │   ├── loan/                        # Loan application, underwriting, disbursement (Phase 2)
│   │   ├── notification/                # Event-driven SMS/Email alerts (Phase 2)
│   │   └── audit/                       # Immutable compliance audit log (Phase 2)
│   └── src/main/resources/db/migration/ # Contiguous Flyway migrations (V1 to V5)
├── ai-loan-service/                     # Python 3.11 FastAPI microservice for AI risk scoring
└── frontend/                            # React 18 + Vite SPA with custom Design System
    └── src/
        ├── components/                  # Shared signature UI components (HorizonCard, StatusBadge, Button)
        └── modules/                     # Domain feature consoles (auth-customer, account-card, transaction, upi)
```

---

## 🚀 Quick Start: How to Run the App Locally

Follow these 5 simple steps to get the full stack running on your machine:

### 1. Prerequisites
Ensure you have the following installed:
* **Java 21 LTS** (`java -version`)
* **Maven 3.9+** (`mvn -version`)
* **Node.js 20+** & **npm** (`node -v`)
* **Docker Desktop** (running and healthy)

---

### 2. Pull the Latest `develop` Branch
```bash
git checkout develop
git pull origin develop
```

---

### 3. Configure Environment Variables
Create your local `.env` file from the provided template:
```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

---

### 4. Start the Database (PostgreSQL 16)
Start the PostgreSQL container using Docker Compose:
```bash
docker compose up -d
```
*PostgreSQL will be running on `localhost:5432` with database `nextgen_bank`.*

---

### 5. Start the Backend (Spring Boot)
In a new terminal:
```bash
cd backend
mvn spring-boot:run
```
* **Backend URL**: `http://localhost:8080`
* **Health Check**: `http://localhost:8080/actuator/health` (should return `{"status":"UP"}`)
* *On startup, Flyway will automatically apply migrations `V1` through `V5` and create the default bootstrap admin.*

---

### 6. Start the Frontend (React + Vite)
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```
* Open your browser at **`http://localhost:5173`**.

---

## 🧪 How to Test Each Module (End-to-End Checklist)

### 🔑 Pre-Seeded Credentials
* **Bootstrap Admin**:
  * **Login URL**: `http://localhost:5173/staff/login`
  * **Username**: `admin_bootstrap`
  * **Password**: `Admin@123456`

---

### 📋 Full End-to-End Customer Flow:

1. **Customer Registration & OTP (`auth` module)**:
   * Navigate to `http://localhost:5173/register`.
   * Register a new username and email (e.g. `alice@bank.com`, password `Password123!`).
   * When prompted for OTP, check your backend terminal for the 6-digit dev code:
     `[DEV FALLBACK] Generated OTP for [alice@bank.com]: [XXXXXX]`
   * Enter the OTP and proceed to sign in.

2. **Customer Profile Setup & KYC Upload (`customer` module)**:
   * Sign in as the new customer at `http://localhost:5173/login`.
   * Click **"Complete Profile Onboarding"** $\rightarrow$ fill in name, DOB ($\ge 18$), Indian phone number (`+919876543210`), address, and nominee ($100\%$).
   * Click **"Submit KYC Documents"** $\rightarrow$ select PAN, enter document number, and upload a sample PDF/PNG.

3. **Staff KYC Verification Queue (`auth` & `customer` modules)**:
   * Open `http://localhost:5173/staff/login` and log in as `admin_bootstrap` / `Admin@123456`.
   * Under the **"Staff KYC Verification"** tab, locate the customer submission.
   * Click **"Review KYC"** $\rightarrow$ enter remarks $\rightarrow$ click **"Approve KYC"**.

4. **Account Creation & Debit Cards (`account` & `card` modules)**:
   * Log back in as the customer $\rightarrow$ go to **"Accounts & Cards"** tab.
   * Click **"Open New Account"** $\rightarrow$ select Savings Account.
   * Verify your active account balance and view your newly issued Debit Card.
   * Test **Freeze / Unfreeze** and **Manage Limits** on your card.

5. **Transactions & Fund Transfers (`transaction` module)**:
   * Go to **"Transactions"** tab.
   * Test **Deposit** (e.g., deposit ₹10,000) $\rightarrow$ verify your balance increases in real-time.
   * Test domestic **Transfer** between accounts with duplicate detection and idempotency protection.

6. **UPI & QR Payments (`upi` module)**:
   * Go to **"UPI"** tab $\rightarrow$ create your `@nextgen` VPA (e.g. `alice@nextgen`) with a 4-digit PIN.
   * Click **"Generate QR"** to create a dynamic merchant QR payload.
   * Test **"Scan QR"** to parse and validate payments.

---

## 🛠️ Automated Testing & Build Commands

* **Run Backend Unit Tests** (168 tests):
  ```bash
  cd backend && mvn clean test
  ```
* **Run Frontend Production Build**:
  ```bash
  cd frontend && npm run build
  ```

---

## 👥 Team Assignments & Roadmap

| Teammate | Assigned Modules | Phase 1 Status | Phase 2 Assignment |
|---|---|---|---|
| **Farooq** | `auth`, `customer`, `loan` | ✅ Verified & Merged | ⏳ **Loan Module** (Applications, staff review, EMI schedules, disbursement) |
| **Nikitha** | `account`, `card` | ✅ Verified & Merged | 🔍 Cross-testing & performance validation |
| **Divya** | `transaction`, `upi` | ✅ Verified & Merged | 🔍 Cross-testing & performance validation |
| **Ankit** | `upi`, `notification`, `audit` | ✅ Verified & Merged | ⏳ **Beneficiaries** + **Outbox Notification & Audit Event Listeners** |
| **Mithun (Lead)** | `common`, Integration, `ai-loan-service` | ✅ Verified & Merged | 🤖 **AI Loan Scoring Microservice** (FastAPI) |

---

*For detailed specifications, see the `/docs` folder (12 design documents).*
