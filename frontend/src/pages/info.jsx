// The three text pages of the footer, downloaded together.
import { useEffect } from 'react';
import { Link } from 'react-router';
import ExampleCircle from '../components/ExampleCircle.jsx';
import PageScene from '../components/PageScene.jsx';
import Rings from '../components/Rings.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

const ISSUES = 'https://github.com/Kalash098676/SkillBarter/issues';
const OWNER = 'Kalash';
const EMAIL = 'kalashtyagi23339@gmail.com';

const EmailLink = () => <a href={`mailto:${EMAIL}`} className="link break-words">{EMAIL}</a>;

function InfoPage({ title, tone = 'brand', aside, children }) {
  usePageTitle(title);
  // The braces matter: scrollTo returns a promise in new browsers, and an effect
  // may only return a function.
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className={`tone-${tone} page-glow isolate flex min-h-dvh flex-col`}>
      <PageScene />
      <SiteHeader />
      <main className="page-steps mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-12">
        <header className="tone-band isolate mb-6 overflow-hidden rounded-xl px-5 py-8 sm:px-8 sm:py-10">
          <Rings className="night-rings drift absolute -top-10 -right-8 -z-10 size-56" />
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
        </header>
        <div className={aside ? 'grid items-start gap-6 lg:grid-cols-[1fr_22rem]' : ''}>
        <div className="card grid min-w-0 gap-4 p-5 sm:p-8 *:max-w-[65ch] [&_h2]:mt-4 [&_h2]:text-xl [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-5 [&>h2:first-child]:mt-0">
          {children}
        </div>
        {aside}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function About() {
  return (
    <InfoPage title="About SkillCircle" aside={<ExampleCircle />}>
      <p>
        SkillCircle helps adults learn from each other online without paying. You list what you can teach and what you
        want to learn, and it looks for people who fit.
      </p>
      <p>
        Often two people do not match: you want what I teach, but I want something else. SkillCircle then looks for a third
        person who closes the loop, so all three teach and all three learn.
      </p>
      <h2>How classes work</h2>
      <ul>
        <li>Every class is one hour, with one teacher and one student, by video call.</li>
        <li>A swap starts only after everyone in it has accepted. Its classes are then booked at hours that fit, and the student can change the time.</li>
        <li>If nobody fits, a credit pays for one hour with any teacher. Teaching an hour earns one back.</li>
        <li>After a class the student can leave a review. Problems go to an admin, who decides about the credit.</li>
      </ul>
      <h2>Who runs SkillCircle</h2>
      <p>SkillCircle is run by {OWNER}. You can write to <EmailLink />.</p>
      <p><Link to="/register" className="btn btn-primary mt-2">Create account</Link></p>
    </InfoPage>
  );
}

// Describes what the code does and is not legal advice. Change the date below
// whenever the text changes.
export function Privacy() {
  return (
    <InfoPage title="Privacy" tone="teal">
      <p>This page explains what SkillCircle stores about you, who can see it, and which other services are involved.</p>
      <p className="text-sm text-ink-soft">Last changed on 26 December 2026</p>
      <h2>Who is responsible</h2>
      <p>{OWNER} runs SkillCircle and is responsible for your data. Write to <EmailLink /> with any question about it.</p>
      <h2>What is stored</h2>
      <ul>
        <li>Your name, email address, city, languages, skills and free hours. Your password is stored only in scrambled form.</li>
        <li>Your swaps, classes, video links, credits, chat messages, reviews and reports.</li>
      </ul>
      <h2>How long it is kept</h2>
      <p>Your data is kept for as long as you have an account. What happens after that is described under “Deleting your account” below.</p>
      <h2>What other members see</h2>
      <ul>
        <li>They can see your name, city, languages, skills, rating and reviews, and how many free hours you share with them. Your email address is never shown to them.</li>
        <li>If you add a new skill to the list, every member can see the skill. Only admins see who added it.</li>
        <li>Chat messages are shown to the two people in the chat. Reports are shown to admins.</li>
      </ul>
      <h2>In your browser</h2>
      <ul>
        <li>One cookie keeps you logged in. There are no advertising or tracking cookies.</li>
        <li>Your browser also remembers small things, such as the two skills you chose on the front page.</li>
        <li>If you use the microphone, your browser turns your voice into text and may send it to its maker for that. SkillCircle gets neither the recording nor the text. Only the skills, languages and times that you then search for or save are sent to us.</li>
      </ul>
      <h2>Other services</h2>
      <ul>
        <li>Vercel and Render run the website, MongoDB stores the data and Brevo sends the emails, for example when you get a request or a class is booked.</li>
        <li>Classes happen on Google Meet or on a Jitsi Meet server, for example the one of the volunteers of Freifunk München (meet.ffmuc.net), under their own privacy terms.</li>
      </ul>
      <h2>Your choices</h2>
      <p>
        You can change your profile at any time. To ask for your data, write to <EmailLink /> from the email address of your account.
      </p>
      <h2>Deleting your account</h2>
      <p>Use “Delete account” at the bottom of your profile. This cannot be undone.</p>
      <ul>
        <li>Your name, email address, password, city, languages, skills, free hours, credits, the messages you sent and the reviews about you are removed.</li>
        <li>Open swaps and future classes are cancelled.</li>
        <li>Finished classes and the reviews you wrote stay visible to the other members, under the name “Deleted member”. So please leave out personal details in a review.</li>
        <li>Reports stay visible to admins, to keep members safe.</li>
        <li>Copies in database backups can remain for a while.</li>
      </ul>
    </InfoPage>
  );
}

export function Contact() {
  return (
    <InfoPage title="Contact" tone="career">
      <h2>Write to us</h2>
      <p>For any question, write to {OWNER} at <EmailLink />.</p>
      <h2>A problem with a member or a class</h2>
      <p>
        Log in and use the report button in Swaps, Classes or Chats. It goes straight to an admin.
      </p>
      <h2>An idea or a bug</h2>
      <p>
        Write an email, or open an issue <a href={ISSUES} target="_blank" rel="noreferrer" className="link">on GitHub</a>. Issues are public, so please leave out
        personal details such as your email address.
      </p>
    </InfoPage>
  );
}
