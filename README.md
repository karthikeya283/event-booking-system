# Event Ticket Booking System

A full-stack single-page event ticket booking application built for the Incubyte TDD Kata.

## Technology
- Backend: Node.js, TypeScript, Express, Prisma ORM, SQLite
- Authentication: JWT and bcrypt
- Frontend: React, TypeScript, Vite, Tailwind CSS
- Tests: Jest, Supertest

## Features
- Registration and login with JWT authentication
- User and admin roles
- Upcoming event listing and search/filter
- Admin event create, update, delete, and add-seats operations
- Ticket booking with availability validation
- User booking history and cancellation
- SQLite persistence and Prisma migrations

## Prerequisites
Node.js 20+ and npm.

## Setup

```bash
npm install
```

Create `backend/.env` from `backend/.env.example`, then set a strong JWT secret.

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
cd ..
```

Run both applications:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:4000
- Health check: http://localhost:4000/api/health

## Create an admin
Register normally, then promote the account in the SQLite database by setting its `role` field to `ADMIN`. Do not expose public admin registration.

## Tests and build

```bash
npm test
npm run build
```

The backend tests use a separate test database configured in `backend/.env.test`. Configure it before running tests. Test results must be generated locally and included in the submission; do not claim tests passed unless they have actually run.

## My AI Usage
This project was developed with assistance from ChatGPT. AI assistance was used to plan the project structure, draft implementation and tests, and explain debugging steps. I reviewed and adapted the generated code, ran the application and tests locally, and remain responsible for understanding the implementation. I will retain the complete, unedited AI conversation exports in `prompts/` as required by the assessment.

## Screenshots
Add screenshots of the running application here before submission.

## Submission checklist
- [ ] Run migrations against the configured SQLite database
- [ ] Run all tests and save the actual test report
- [ ] Build backend and frontend successfully
- [ ] Add screenshots
- [ ] Add complete, unedited AI conversation exports to `prompts/`
- [ ] Create a new repository and make the first commit after receiving the assessment
- [ ] Verify that no secrets or local database files are committed
