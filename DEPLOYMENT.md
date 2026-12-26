# Deploying SkillCircle

In production one Node server sends both the API and the website, so you need:

1. a MongoDB database (MongoDB Atlas)
2. one web service that runs Node (this guide uses Render)
3. an email account (Gmail or any SMTP provider) for confirm codes, password resets and
   reminders

## Before you start: free or paid hosting?

Render's **free** web services have two limits that affect emails:

- they block outbound SMTP (ports 25, 465 and 587)
- they stop after 15 minutes without visitors, and the reminder job stops with them

On the free plan, leave all `SMTP_` settings empty and use Brevo instead (see "real emails
on Render's free plan" in step 4). Without either, the app lets new members in
without confirming their email, and "Forgot password" says it is not available. If you fill
in SMTP there, nobody can confirm an account, because the emails never leave. Pages also need
about a minute to open after a quiet period.

On a paid instance the server never sleeps and SMTP works on ports 465 and 587.

## 1. Put the code on GitHub

```
git init
git add .
git status        # check: .env and .localdb must NOT be listed
git commit -m "SkillCircle"
```

Create an empty private repository on GitHub and push to it.

## 2. Database: MongoDB Atlas

1. Create a cluster. The free one (512 MB) is enough to start, but has no backups.
2. **Database Access**: add a user with a long generated password and the role
   "Read and write to any database".
3. **Network Access**: allow your host's outbound IP addresses. Render lists them on
   the service page under Connect. `0.0.0.0/0` also works but allows every address, so
   the password is then the only protection.
4. **Connect > Drivers**: copy the address and add the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/skillcircle?retryWrites=true&w=majority`

Credit transfers need transactions, which need a replica set. Atlas clusters are
replica sets. A single self-hosted MongoDB must be started as one.

## 3. Email

Gmail: turn on 2-Step Verification, create an **App Password**, and use it as
`SMTP_PASS` with `smtp.gmail.com` and port `587`. Gmail limits how many emails you can
send per day, so use an email provider when you grow.

## 4. Web service: Render

New > Web Service > your repository.

| Setting | Value |
|---|---|
| Root Directory | leave empty |
| Build Command | `npm ci --include=dev --prefix frontend && npm run build --prefix frontend && npm ci --omit=dev --prefix backend` |
| Start Command | `npm start --prefix backend` |
| Health Check Path | `/api/health` |

Environment variables (never put these in the code):

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `24` (Node 20.19 or newer, or 22.12 or newer) |
| `MONGODB_URI` | the Atlas address |
| `JWT_SECRET` | a **new** one: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `TRUST_PROXY` | `1`, then check it in step 5 (`4` with Vercel in front) |
| `APP_URL` | `https://your-app.onrender.com` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | from step 3 |

`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN` are optional, see
"Google Meet links" below.

`PORT` is set by the host. The site must use HTTPS, or the login cookie is not saved.
Render does this for you.

### Optional: website on Vercel, API on Render

- Vercel: Root Directory `frontend`, framework Vite, no environment variables.
  `frontend/vercel.json` forwards `/api` to Render, so the login cookie stays on one
  address. If the Render address changes, change it in that file.
- Render: Root Directory `backend`, Build Command `npm ci --omit=dev`, Start Command
  `npm start`. Set `APP_URL` to the Vercel address.
- Do step 5 with the Vercel address, because Vercel is one more proxy.

### Optional: real emails on Render's free plan

SMTP is blocked there, but Brevo's HTTPS API works.

1. Create a free account on brevo.com (300 emails a day). Verify your sender address
   under **Senders**, and create a key under **SMTP & API > API keys**.
2. On Render set `BREVO_API_KEY`, `MAIL_FROM` (the verified sender) and `APP_URL`, then
   deploy the latest commit. `/api/health` must show `"email":true`.
3. If the logs say "IP not authorized", turn off blocking of unknown IP addresses for API
   keys in Brevo's security settings. Render's outgoing addresses can change.
4. Keep the server awake, or reminders stop with it after 15 minutes: let cron-job.org
   open `https://your-app.onrender.com/api/health` every 10 minutes. One service that
   never sleeps uses up to 744 of the 750 free hours a month, so run only one.

From then on, new members must confirm their email address.

### Optional: Google Meet links

Without these settings every class gets a Jitsi room on meet.ffmuc.net, which needs no
setup and no login. Volunteers run that server without guarantees, and allow teaching but
not selling courses. `JITSI_HOST=meet.jit.si` switches new classes to the main Jitsi
server, where one of the two people has to log in with Google or GitHub.

For Google Meet:

1. On console.cloud.google.com create a project and enable the **Google Meet REST API**.
2. Set up the OAuth consent screen (External) and set it to **In production**. While it is
   in "Testing", Google ends the refresh token after 7 days.
3. Create an OAuth client of the type **Desktop app** and download its JSON file.
4. In `backend` run `npm run google-login`. Allow access in the browser with the Google
   account that should own the meetings. It creates a test meeting and saves the three
   settings in `backend/.env`.
5. On Render set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN`.
   `/api/health` must then show `"video":"google"`.

If Google fails for a class, that class gets a Jitsi room and the reason is in the logs.

## 5. Check TRUST_PROXY (important)

Open `https://your-app.onrender.com/api/health`. `ip` must be **your own** public IP
address (search the web for "what is my ip").

If it is a different address, raise `TRUST_PROXY` by 1 and check again. With a wrong
number, all visitors look like one person, and ten wrong passwords from anybody lock
everybody out for 15 minutes. Do not set it higher than needed: visitors could then fake
their address and avoid the limit.

## 6. First admin and skills

A new database is empty, and the sample data refuses to run in production. That is on
purpose, because its password is public.

1. Register your own account on the live site.
2. On your computer, point `backend/.env` to the Atlas database for a moment (your own IP
   must be allowed in Network Access), then run:
   `cd backend` and `npm run make-admin -- you@example.com`
3. **Change `MONGODB_URI` back to the local database.** Otherwise `npm run seed:reset`
   on your computer would delete the live data.
4. Open `/admin` on the site, log in with that account and add the skills under Skills.
   The admin login is separate: being logged in as a member does not open it.

## 7. Final test

- Register with a real address. The email with the 6-digit code should arrive.
- Use "Forgot your password?" once and log in with the new password. The link in that email
  must open your live site. If it opens `localhost` or a Vercel login, `APP_URL` is wrong.
- Register two test members, make them match, and accept a swap.
- Its classes should be booked by themselves, each with a video link that opens.
- Move a class to less than an hour away. Both should get an email within a minute.
- Check that `/admin` asks for the admin login and refuses a normal member.

## Later

- **Updates**: push to GitHub and Render builds again.
- **Logs**: failed reminders are logged and tried again every minute until class time.
- **Backups**: the free Atlas cluster has none. Use a paid one before real members rely on it.
- **More than one server**: reminders stay correct, because each email is claimed in the
  database first. The login limit is counted per server, in memory.
