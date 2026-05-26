# JobMailer AI — Bulk Job Application Automation Platform

A full-stack, production-ready SaaS platform built on the MERN stack that automates personalized job application emails to hundreds of recruiters.

---

## 🚀 Tech Stack

| Layer     | Tech                                          |
|-----------|-----------------------------------------------|
| Frontend  | React + Vite + Redux Toolkit + Tailwind CSS + Framer Motion |
| Backend   | Node.js + Express + MongoDB + Mongoose        |
| Auth      | JWT + bcrypt                                  |
| Email     | Nodemailer (Gmail SMTP)                       |
| Queue     | BullMQ + Redis (Upstash compatible)           |
| Security  | AES-256 encryption, rate limiting, helmet     |

---

## 📁 Project Structure

```
bulk email sender/
├── client/            # React frontend (Vite)
│   └── src/
│       ├── app/       # Redux store
│       ├── features/  # Redux slices
│       ├── pages/     # Route pages
│       ├── components/# Layout + UI components
│       └── lib/       # Axios, utils
└── server/            # Express backend
    └── src/
        ├── config/    # DB + Redis
        ├── models/    # Mongoose schemas
        ├── routes/    # REST APIs
        ├── middleware/ # Auth, upload, error
        ├── services/  # Email, crypto
        ├── workers/   # BullMQ email worker
        └── utils/     # File parser
```

---

## 🔄 Application Flow

### 👤 User Journey
1. **Authentication:** User creates an account and logs in securely.
2. **Configuration:** User navigates to Settings and provides their encrypted Gmail App Password.
3. **Data Import:** User uploads a CSV/Excel file containing recruiter details (Company, HR Name, Email).
4. **Resume Upload:** User uploads their latest resume document (PDF/DOCX).
5. **Campaign Creation:** User crafts a personalized email template utilizing dynamic variables like `{{hrName}}`, `{{companyName}}`, and `{{jobTitle}}`.
6. **Execution:** User launches the campaign. The platform begins sending personalized emails automatically in the background.
7. **Tracking:** User monitors real-time progress, delivery success rates, and detailed logs from the Dashboard.

### ⚙️ System Architecture & Data Flow
1. **Frontend (React):** Takes user inputs (files, settings, templates) and securely sends them to the Node.js API.
2. **Backend (Express API):**
   - Validates inputs and stores parsed recruiter lists in MongoDB.
   - Encrypts sensitive email credentials using AES-256 before database storage.
   - Manages and stores uploaded resumes.
3. **Queueing (BullMQ + Redis):** When a campaign starts, the API creates individual email jobs and pushes them to a Redis-backed queue. This ensures reliable delivery, manages rate limits, and prevents server overload.
4. **Worker Process (Node.js):** A dedicated background worker pulls jobs from the queue, decrypts the user's SMTP credentials, dynamically compiles the email template with recruiter data, attaches the resume, and dispatches it via Nodemailer.
5. **Logging & Analytics:** Status updates (Sent, Failed, Pending) are continuously written back to MongoDB, instantly updating the frontend Analytics and Logs.

---

## ⚙️ Setup

### 1. Clone & Install
```bash
cd client && npm install
cd ../server && npm install
```

### 2. Configure Server `.env`
Copy `server/.env.example` → `server/.env` and fill in:
- `MONGO_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Random 32+ char string
- `ENCRYPTION_KEY` — Exactly 32 characters
- `REDIS_URL` — Upstash Redis URL (or local `redis://localhost:6379`)

### 3. Get a Gmail App Password
1. Enable 2FA on your Google account
2. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
3. Generate an App Password for "Mail"
4. Enter it in **Settings → Gmail Configuration** inside the app

### 4. Run Development
```bash
# Terminal 1 — Frontend
cd client && npm run dev

# Terminal 2 — Backend
cd server && npm run dev

# Terminal 3 — Email Worker (optional for queue processing)
cd server && npm run worker
```

---

## 🌐 API Endpoints

| Method | Route                            | Description              |
|--------|----------------------------------|--------------------------|
| POST   | `/api/auth/signup`               | Register account         |
| POST   | `/api/auth/login`                | Login                    |
| PUT    | `/api/auth/email-config`         | Save Gmail config        |
| POST   | `/api/recruiters/upload/preview` | Parse & preview CSV/XLSX |
| POST   | `/api/recruiters`                | Save recruiters to DB    |
| GET    | `/api/recruiters`                | List recruiters           |
| POST   | `/api/resume/upload`             | Upload resume (PDF/DOCX) |
| POST   | `/api/campaigns`                 | Create campaign          |
| POST   | `/api/campaigns/:id/start`       | Start email campaign     |
| POST   | `/api/campaigns/:id/pause`       | Pause campaign           |
| POST   | `/api/campaigns/:id/resume`      | Resume campaign          |
| POST   | `/api/campaigns/:id/stop`        | Stop campaign            |
| GET    | `/api/emails/logs`               | Email activity logs      |
| GET    | `/api/dashboard/stats`           | Analytics overview       |

---

## 🔒 Security Features
- Passwords hashed with **bcrypt** (12 rounds)
- Gmail App Passwords encrypted with **AES-256**
- JWT tokens with configurable expiry
- Rate limiting (200 req/15 min)
- Helmet.js security headers
- Input validation + Mongoose validators

---

## 📧 CSV/XLSX Format

Your recruiter file should have these columns (case-insensitive):

| Company Name | HR Name    | HR Email             | Job Title (opt) |
|--------------|------------|----------------------|-----------------|
| Google       | Sarah Chen | sarah@google.com     | SWE             |
| Meta         | John Smith | john.smith@meta.com  | Backend Dev     |

---

## 🚀 Deployment

| Service   | Platform              |
|-----------|-----------------------|
| Frontend  | Vercel                |
| Backend   | Render / Railway      |
| Database  | MongoDB Atlas         |
| Redis     | Upstash               |
