# Talent Pool frontend (Next.js 14, TypeScript, Tailwind)

## Run
    npm install
    npm run dev        # http://localhost:3000
    npm run build && npm start

## Screens
- `/`            Dashboard: pipeline ribbon, ready to hire, moves per month, location, category, quality, skill status, alerts
- `/talents`     Search and filter by status, category, city, quality, skill status, availability; CSV export
- `/talents/[id]` Profile: skills with status, assessments, details, status mover with SRS rules, history
- `/pipeline`    Kanban with drag and drop; enforces the rules in lib/rules.ts
- `/skills`      Skills matrix with status mix
- `/locations`   Talents by city and status
- `/talents/new` Add talent form

## Connect your backend
All data comes from `lib/data.ts` (generated sample data). Replace `TALENTS`, `getTalent`
with API calls (server components can `fetch` directly). Types are in `lib/types.ts` and follow the SRS datasets.
Business rules (Ready to Hire threshold 70, one stage at a time, reason for backward / hold / reject) live in `lib/rules.ts`.
Status changes and the add form are kept in browser state only until you wire them to an API.
