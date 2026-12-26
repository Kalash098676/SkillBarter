# SkillCircle: what it is, what makes it different, and how it is tested

**Teach an hour, learn an hour. No money changes hands.**

Website: https://skill-barter-amber.vercel.app

- [The problem](#the-problem)
- [The solution](#the-solution)
- [What makes it different](#what-makes-it-different)
- [What it can do](#what-it-can-do)
- [How it is built](#how-it-is-built)
- [The Safari test, and why it matters](#the-safari-test-and-why-it-matters)
- [Ten challenges](#ten-challenges)
- [What is still open](#what-is-still-open)

## The problem

Many people want to learn something new but cannot or do not want to pay for classes. Most of
them could teach something themselves, so they could trade: one hour of guitar for one hour of
Excel.

A direct trade rarely works out. Asha teaches guitar and wants to learn Hindi. Vikram wants
guitar, but he teaches Excel. Asha has nothing to gain from Vikram, so both go home without a
class. Economists call this the *double coincidence of wants*: two people must each have exactly
what the other one needs, at the same moment.

> **Problem statement:** How can people learn from each other without money, even when no two of
> them want exactly what the other one teaches?

## The solution

SkillCircle also looks for a **third person who closes the loop**.

```mermaid
graph LR
  Asha -- teaches guitar --> Vikram
  Vikram -- teaches Excel --> Leela
  Leela -- teaches Hindi --> Asha
```

Everybody teaches one hour and everybody learns one hour. Nobody pays.

From the first visit to the first class:

1. Say what you can teach, what you want to learn, which languages you speak and when you are free.
2. See your matches, best fit first. They are two-way swaps and three-person circles.
3. Send a request. The swap starts only when everyone in it has accepted.
4. The classes are booked at the first hours that suit both people, each with a video link.
5. After the class the student marks it complete and can leave a review.

## What makes it different

| Usual skill exchange | SkillCircle |
|---|---|
| Needs two people who fit each other exactly | Also finds circles of three |
| You search and write to people yourself | Matches are found and scored for you |
| You agree on a time in a long chat | Classes are booked at hours that suit both people |
| No match means no class | A credit pays for an hour with any teacher, and teaching an hour earns one back |
| You never hear what became of your lesson | The Ripple Tree shows who learned a skill from you, and who learned it from them |

It also tells you which **one skill** to learn next to open the most new matches ("One skill
away"), and it understands spoken **English, Hinglish and Hindi**.

## What it can do

**Finding people**
- Two-way swaps and three-person circles, each with a score out of 100: shared free hours 40,
  common language 30, reviews 20, and 10 for a direct swap
- A search on the front page that works without an account and counts only real members
- Skills chosen by voice, from a list, or added by the member

**Classes**
- Automatic booking, at least 12 hours ahead. The student can change the time.
- A video link for every class: Google Meet if it is set up, otherwise a Jitsi room
- Emails for requests, bookings and changed times, and a reminder in the hour before a class
- Chat between the people of a swap. Before everyone has accepted, each person can send 5 messages.

**Fairness and safety**
- New members start with 2 credits. A credit is held when a class is booked and moves to the
  teacher only when the class is complete.
- If a class goes wrong, either person can report it. The credit stays held until an admin decides.
- One review per class, and only from its student
- Emails are confirmed with a 6-digit code. Logins, codes, messages and requests are limited, so
  nobody can guess or flood.
- Members can delete their account themselves
- A separate admin panel with its own login

**Everyone can use it**
- Made for phones, tablets and computers
- Works with a keyboard and has labels for screen readers
- Respects the "reduce motion" setting, and the front page has a pause button for everything that loops

## How it is built

| Part | Technology | Runs on |
|---|---|---|
| Website | React 19, Vite, Tailwind CSS 4 | Vercel |
| API | Node.js, Express 5 | Render |
| Database | MongoDB with Mongoose | MongoDB Atlas |
| Emails | Brevo | |
| Video calls | Google Meet or Jitsi | |

Matching treats the members as a graph. There is an arrow from one person to another when the
first teaches something the second wants. A swap is then a loop of two or three arrows that
starts and ends with you. The code is in
[`backend/src/services/matching.js`](../backend/src/services/matching.js).

To run the project see the [README](../README.md), to put it online see
[DEPLOYMENT.md](../DEPLOYMENT.md).

## The Safari test, and why it matters

### What it is

A script that uses SkillCircle in **real Safari on a Mac**, like a member would. GitHub lends the
Mac for a few minutes, because Safari does not run on Windows, where this project is written. The
test starts the whole app with its own temporary database, so it never touches real members.

It has two parts:

| Part | Where | File |
|---|---|---|
| Real Safari | Safari on a Mac, in a wide and a narrow window | [`mac.mjs`](../.github/safari/mac.mjs) |
| Phone size | Safari's engine (WebKit) at iPhone size | [`iphone.mjs`](../.github/safari/iphone.mjs) |

The script signs up, enters the email code, fills in a profile, asks for a swap, opens the
classes, chats, completes a class, writes a review, logs out and logs in again. After each step
it checks that the right thing is on the screen.

### Why it matters

- **Browsers differ.** A page can work in Chrome and break in Safari. Dates, cookies, video,
  animations and forms are typical places.
- **Most iPhone users depend on it.** In most countries every browser on an iPhone uses Safari's
  engine, Chrome included. A bug in Safari is then a bug for nearly everybody with an iPhone.
- **Small mistakes lock people out.** If signing up fails in one browser, those visitors simply
  leave, and nobody hears about it.
- **It repeats exactly.** After a change the same steps run again, which nobody would do by hand
  each time.

### What happens if it does not run

Nothing breaks. The website does not depend on the test, and a red cross on GitHub does not take
it offline. It only means that Safari was not checked for that version.

A red cross can have two causes, so open the run and read the message:

| Message | Meaning |
|---|---|
| `The job was not acquired by Runner` | GitHub had no free Mac. The test never started. Run it again later. |
| `FAIL` and the name of a step | The test ran and this step did not work. This needs a look. |

### How to run it

GitHub > **Actions** > **Safari member test** > **Run workflow**. It also starts by itself when
the files of the test change on `main`.

### Results on 26 December 2026

| Run | Phone size | Real Safari |
|---|---|---|
| 5, 6 and 7 | passed | passed |
| 8 | did not start, no free Mac | did not start, no free Mac |
| 10 | passed | everything passed except the last step |

In run 10 the login worked, but after reloading the page right away the dashboard did not appear
within 15 seconds. The step passed in runs 5 to 7, and the same thing worked 131 times out of 131
in Chrome. The cause is not known yet, see [What is still open](#what-is-still-open).

**Not covered:** video calls. On GitHub's Mac not even two Chrome browsers can connect to each
other, so the test cannot say anything about calls in Safari.

### The other tests

| Tests | Number | Command |
|---|---|---|
| Backend: matching, credits, bookings, logins, emails | 146 | `cd backend && npm test` |
| Frontend: times, skills by voice, form checks | 99 | `cd frontend && npm test` |

All of them passed on 26 December 2026.

## Ten challenges

1. **Finding circles quickly.** Trying every pair of members as second and third person gets slow
   as the site grows. The search first lists who can teach me and what they want, and jumps
   straight to people who can complete the loop.
2. **Never paying twice.** Two clicks or two servers could complete the same class at the same
   moment. The class and the credit change together in one database transaction, and a unique
   index allows only one payment per class.
3. **Three people accepting at once.** The last "yes" must start the swap exactly once. Accepting
   and starting are one step in the database, so only one answer can be the last.
4. **No double bookings.** A person can teach in one swap and learn in another. Booking locks both
   people, so two classes can never get the same hour.
5. **Emails on free hosting.** Render's free plan blocks the usual way to send email. The app
   sends through Brevo over HTTPS instead.
6. **Confirmation links that led to the wrong place.** One wrong address in the settings sent
   members to the wrong site. A 6-digit code replaced the link. The setting was corrected as well,
   because password resets still use links.
7. **Video calls without an account.** The first call server asked one person to log in before a
   call could start. New classes use a server that needs no login.
8. **Understanding speech.** People mix Hindi and English, pause in the middle, and say "Java" when
   the list also has "JavaScript". The app works out which skill is taught and which is wanted, and
   always shows what it understood so it can be corrected.
9. **Lively but light.** Animations made scrolling heavier on phones. Decoration that never stops
   was switched off there, and the first download shrank by about a third, from 157 to 107 KB.
10. **Testing Safari without a Mac.** The project is written on Windows. Borrowed Macs on GitHub
    solve this, but they are not always free, and a step that fails only sometimes is hard to
    explain.

## What is still open

- **Login followed at once by a reload in Safari.** It failed in run 10 and worked in runs 5 to 7.
  Next step: let the test record what the page shows and what the server answered.
- **Video calls on a real iPhone or Mac.** Nobody has tested them there yet.
- **Slow first visit.** On Render's free plan the server sleeps after 15 minutes without
  visitors, and the next visitor waits up to a minute. Reminders also stop while it sleeps.
- **More members.** Circles need people. The more members there are, the more often a loop closes.
