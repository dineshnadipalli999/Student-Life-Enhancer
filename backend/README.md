# Student Life Enhancer Backend

NestJS + PostgreSQL + Prisma backend foundation.

## Database setup
1. Install PostgreSQL.
2. Create a database named `student_life_enhancer`.
3. Copy `.env.example` to `.env`.
4. Edit only `DATABASE_URL` in `.env`.
5. Run:
   npm install
   npx prisma generate
   npx prisma migrate dev --name init
   npm run start:dev

Backend runs at http://localhost:5010
Health check: http://localhost:5010/api/health

## Feature modules

The backend now includes:

- Study groups and member-owned resources at `/api/groups`.
- Structured, owner-protected resumes at `/api/resume/:userId`.
- Academic records, risk analysis, and adaptive recommendations at `/api/academic`.
- Administrator-managed videos and student completion progress at `/api/videos`.
- Global and group quizzes, backend scoring, attempt limits, and private attempts at `/api/quizzes`.

Run existing migrations on a deployed database with:

```bash
npx prisma migrate deploy
```

Academic analysis uses persisted examination, quiz, assignment, and learning-activity records only. Attendance is intentionally not collected or used.

IMPORTANT:
Your PostgreSQL connection code/config belongs ONLY in:
`backend/.env`
Do not put the database password in TypeScript files.

The frontend will later connect to the backend APIs, not directly to PostgreSQL.
