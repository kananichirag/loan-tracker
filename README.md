# Loan Tracker

Private admin app for a loan broker: customers, their bank loans, EMI schedules and payments.
See [MASTER_PLAN.md](MASTER_PLAN.md) for goals, data model, EMI maths, phases and design notes.

## Run locally

1. Create a free MongoDB Atlas cluster, a database user, and allow your IP under Network Access.
2. Fill in `.env.local`: `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (`AUTH_SECRET` is already generated).
3. `npm install`
4. `npm run dev` → http://localhost:3000 and sign in with the admin email and password.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | EMI maths and formatting tests |
| `npm run lint` | ESLint |

## Mobile app (Capacitor)

Deploy the site first (e.g. Vercel, with the same env vars), set `CAP_SERVER_URL` to its URL, then
`npx cap add android` (needs Android Studio) and `npx cap open android`.
