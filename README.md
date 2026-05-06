# Athlete Wellness App

A full-stack web app for individual athlete wellness check-ins, coach monitoring, profile management, and package visibility.

## Current MVP Slice

This CRM slice includes:

- Next.js App Router project structure
- Prisma Postgres data model
- Seed/demo data
- Simple cookie-based login
- Admin, coach, and athlete role redirects
- Admin account creation for coaches and athletes
- Athlete-to-primary-coach assignment
- Athlete daily wellness form
- Athlete home page with wellness trend, package status, sessions remaining, and alerts
- Athlete payment/package page
- User profile pages for admin, coach, and athlete
- Configurable global wellness flag rules
- Coach dashboard with filters, latest scores, and flag reasons
- Athlete profile with wellness trend, notes, package summary, and session logging
- Training package ledger with INR amounts and session history
- Team overview
- CSV exports for wellness and package data

## Tech Stack

- Next.js
- TypeScript
- Tailwind CSS
- Prisma
- Supabase Postgres
- Zod
- bcryptjs

## Local Setup

Create `.env` from the example:

```powershell
Copy-Item .env.example .env
```

Then replace `DATABASE_URL` and `DIRECT_URL` with your Supabase connection strings.

Install dependencies:

```powershell
npm install
```

Generate the Prisma client and push the schema to Supabase:

```powershell
npm run db:generate
npm run db:push
```

Seed demo users and wellness submissions:

```powershell
npm run db:seed
```

Run the app:

```powershell
npm run dev
```

Open:

```text
http://localhost:3000
```

## Supabase Backend Setup

1. Create a new Supabase project.
2. Go to **Project Settings -> Database**.
3. Copy the **Transaction pooler** connection string into `DATABASE_URL`.
4. Copy the **Direct connection** string into `DIRECT_URL`.
5. Replace `[YOUR-PASSWORD]` with your database password.

Use this pattern:

```text
DATABASE_URL="postgresql://postgres.PROJECT_REF:PASSWORD@REGION.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres"
AUTH_COOKIE_NAME="athlete_wellness_session"
```

Create tables and seed demo data:

```powershell
npm run db:push
npm run db:seed
```

## Vercel Launch

1. Import the GitHub repo into Vercel:

```text
https://github.com/rohit-raghavan97/Athlete-Wellness-App
```

2. Add these Vercel environment variables:

```text
DATABASE_URL
DIRECT_URL
AUTH_COOKIE_NAME
```

3. Deploy.

Vercel will run:

```text
npm install
npm run build
```

The `postinstall` script runs `prisma generate`, so Prisma Client is generated during deployment.

For this testing launch, database schema creation is done from your local machine with `npm run db:push`. Later, once the schema stabilizes, switch to formal Prisma migrations for production releases.

## Demo Accounts

Coach:

```text
coach@example.com / password123
```

Admin:

```text
admin@example.com / password123
```

Athletes:

```text
ava.runner@example.com / password123
maya.guard@example.com / password123
leo.striker@example.com / password123
```

## App Structure

```text
prisma/
  schema.prisma        Database schema
  seed.ts              Demo users, athletes, submissions, flags, notes
src/
  app/                 Next.js routes and pages
  components/          Shared UI pieces
  lib/                 Auth, database, wellness calculations, actions
```

## Data Model

Core tables:

- `User`: login identity and role
- `Athlete`: athlete profile connected to a user
- `WellnessSubmission`: daily wellness check-in data and calculated score
- `WellnessFlag`: generated risk flags for a submission
- `CoachNote`: coach observations on an athlete profile
- `CoachProfile`: coach-specific profile and athlete ownership
- `TrainingPackage`: package amount, session allowance, type, and validity
- `PackageSession`: package usage log entries
- `WellnessRuleSettings`: admin-global flag thresholds

The submission model keeps the MVP fields explicit while leaving room to add training load, HRV, soreness maps, or custom team metrics later.

## Wellness Score

The score averages:

- Sleep quality
- Inverse fatigue
- Inverse muscle soreness
- Inverse stress
- Mood
- Motivation/readiness

Higher is better. Each component is normalized on the 1 to 5 scale.

## MVP Flag Rules

An athlete is flagged when:

- Wellness score drops by more than 20% from the recent 7-day average
- Pain status is moderate or severe
- Sleep duration is less than 6 hours
- Fatigue or soreness is 4 or 5

## Package And Payment Visibility

Packages are manually managed by coaches/admins:

- Amounts default to INR
- Package types: in-person, online, hybrid
- Validity types: monthly, quarterly, half-yearly, annually, custom
- Status is derived from end date and completed session count
- Usage is tracked with dated session log entries

## CSV Export

Coach/admin export links are available from the team overview:

```text
/api/export/wellness
/api/export/packages
```

## Next Features

- Complete wellness history and coach insights
- Improve athlete home visuals and weekly summaries
- Edit/deactivate users
- Password reset flow
- Package edit/cancel/renew flow
- Multi-coach assignment
- Payment status and invoice tracking
- Training load and attendance analytics
