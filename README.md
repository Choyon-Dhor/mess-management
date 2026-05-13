# MessMate — Mess Management SaaS

A production-ready mess management platform for students and working professionals.

## Features
- 🔐 Google OAuth authentication (NextAuth v5)
- 🍽️ Meal tracking with deadline enforcement (Asia/Dhaka timezone)
- 💰 Expense management with Cloudinary receipt uploads
- 📊 Monthly cost reports with charts and CSV export
- 🛒 Bazar duty assignment scheduler (Fisher-Yates shuffle)
- 📢 Announcements feed with comment threads
- 👥 Multi-tenant: each mess is fully isolated by `mess_id`

## Stack
- **Framework**: Next.js 14 App Router (TypeScript)
- **Database**: MongoDB Atlas via Mongoose
- **Auth**: NextAuth v5 (Google OAuth, JWT sessions)
- **Validation**: Zod
- **Media**: Cloudinary (server-signed uploads)
- **Charts**: Recharts
- **Timezone**: Luxon (Asia/Dhaka)

## Setup

### 1. Clone and install
```bash
npm install
```

### 2. Configure `.env.local`
```
MONGODB_URI=mongodb+srv://...
NEXTAUTH_SECRET=your-secret
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### 3. Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create OAuth 2.0 credentials
3. Add `http://localhost:3000/api/auth/callback/google` as redirect URI

### 4. Run development server
```bash
npm run dev
```

## Deployment (Vercel)

1. Push to GitHub
2. Import repo in [Vercel](https://vercel.com)
3. Add all `.env.local` variables as Environment Variables
4. Set `NEXTAUTH_URL` to your production domain

## Architecture

```
Phase 1 ✅ Foundation     — Next.js, MongoDB, NextAuth, Mess creation/join
Phase 2 ✅ Meal System    — MealLockService, MonthGrid, deadline enforcement
Phase 3 ✅ Expenses       — Cloudinary upload, assignment shuffler, cron-ready
Phase 4 ✅ Reports        — CostCalculator aggregation, CSV export, charts
Phase 5 ✅ Feed/Settings  — Announcements, comments, admin transfer
Phase 6   Hardening      — Rate limiting (Upstash Redis), E2E tests (Playwright)
```

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/mess` | Create mess |
| POST | `/api/mess/join` | Join via invite code |
| DELETE | `/api/mess/leave` | Leave mess |
| PATCH | `/api/mess/leave` | Transfer admin |
| GET | `/api/meals?date=` | Daily meals |
| GET | `/api/meals?month=&year=` | Monthly grid |
| PATCH | `/api/meals` | Toggle meal |
| PATCH | `/api/meals/admin` | Admin override |
| GET/POST | `/api/expenses` | Expenses |
| GET/POST | `/api/announcements` | Feed |
| POST | `/api/announcements/[id]/comments` | Comment |
| GET/POST | `/api/assignments` | Bazar schedule |
| GET | `/api/report` | Monthly report |
| POST | `/api/upload` | Cloudinary signed URL |
