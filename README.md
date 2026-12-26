# SkillCircle

Exchange skills without money, through two-way swaps and three-person circles.

What it is, what makes it different and how it is tested: [Project Details.pdf](Project%20Details.pdf).
To put it online, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Run locally (Node 20.19+ or 22.12+)

First time only:

```
cd backend
npm install
copy .env.example .env     # then set JWT_SECRET
cd ../frontend
npm install
```

Then use three terminals:

```
cd backend && npm run db     # 1. database (keep open)
cd backend && npm run dev    # 2. API on http://localhost:5000
cd frontend && npm run dev   # 3. website on http://localhost:5173
```

Sample data, while the database is running: `cd backend && npm run seed`.
`npm run seed:history` adds only the sample completed classes, without deleting anything.
`npm run seed:reset` deletes everything in the database first.

`npm run finish-classes` (in `backend`) moves booked classes into the past, so you can test
"mark complete" without waiting. `npm run soon-classes` moves the next class to 50 minutes
from now, to test reminders. Both refuse to run in production.

New members must confirm their email before they can swap. Sample accounts are already
confirmed.

Emails (confirm codes, password resets, reminders) are printed in the API terminal until you fill in the SMTP settings in
`backend/.env`. To make a registered member an admin: `npm run make-admin -- someone@example.com`.

The admin panel is at `/admin` and has its own login (`/admin/login`), with the email and
password of an admin account. Members never see a link to it. After `npm run seed`, use
`admin@example.com` and the password in `backend/seed/data.js`.

When everyone has accepted a swap, its classes are booked at the first hours that fit, at
least 12 hours ahead. Each class gets a video link: Google Meet if the `GOOGLE_` settings are
filled in (see DEPLOYMENT.md), otherwise a Jitsi room.

Tests: `cd backend && npm test`. They use their own temporary database.

## Dummy members

To try matches, swaps and chat on a site without real members:

```
cd backend
npm run dummy:add -- you@gmail.com skillcircle
npm run dummy:remove -- you@gmail.com skillcircle
```

The last word is the database name. Without it, the database in `.env` is used. `add` shows
one password for all of them. Dummy members accept every request by themselves within a
minute. `remove` also deletes their swaps, classes, chats and reviews,
and gives held credits back to real members.
