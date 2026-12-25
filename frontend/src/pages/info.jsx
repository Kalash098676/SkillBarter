// The three text pages of the footer, downloaded together.
import { useEffect } from 'react';
import { Link } from 'react-router';
import SiteFooter from '../components/SiteFooter.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

const ISSUES = 'https://github.com/Kalash098676/SkillBarter/issues';

function InfoPage({ title, children }) {
  usePageTitle(title);
  // The braces matter: scrollTo returns a promise in new browsers, and an effect
  // may only return a function.
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="page-in mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:py-14">
        <div className="grid max-w-[65ch] gap-4 [&_h2]:mt-4 [&_h2]:text-xl [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-5">
          <h1 className="text-2xl sm:text-3xl">{title}</h1>
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

// TODO(owner): add two or three sentences about who runs SkillCircle and why.
export function About() {
  return (
    <InfoPage title="About SkillCircle">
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
        <li>Every class is one hour, with one teacher and one student, on Google Meet.</li>
        <li>A swap starts only after everyone in it has accepted.</li>
        <li>If nobody fits, a credit pays for one hour with any teacher. Teaching an hour earns one back.</li>
        <li>After a class the student can leave a review. Problems go to an admin, who decides about the credit.</li>
      </ul>
      <p><Link to="/register" className="btn btn-primary mt-2">Create account</Link></p>
    </InfoPage>
  );
}

// TODO(owner): check this text before launch, and add the name of the person or
// company responsible, an address for privacy requests, how long data is kept
// and the date of the last change. It describes what the code does and is not
// legal advice.
export function Privacy() {
  return (
    <InfoPage title="Privacy">
      <p>This page explains what SkillCircle stores about you, who can see it, and which other services are involved.</p>
      <h2>What is stored</h2>
      <ul>
        <li>Your name, email address, city, languages, skills and free hours. Your password is stored only in scrambled form.</li>
        <li>Your swaps, classes, Google Meet links, credits, chat messages, reviews and reports.</li>
      </ul>
      <h2>What other members see</h2>
      <ul>
        <li>They can see your name, city, languages, skills, rating and reviews, and how many free hours you share with them. Your email address is never shown to them.</li>
        <li>Chat messages are shown to the two people in the chat. Reports are shown to admins.</li>
      </ul>
      <h2>In your browser</h2>
      <ul>
        <li>One cookie keeps you logged in. There are no advertising or tracking cookies.</li>
        <li>Your browser also remembers small things, such as the two skills you chose on the front page.</li>
        <li>If you use the microphone on the front page, your browser turns your voice into text and may send it to its maker for that. SkillCircle gets neither the recording nor the text.</li>
      </ul>
      <h2>Other services</h2>
      <ul>
        <li>Vercel and Render run the website, MongoDB stores the data and Brevo sends the emails.</li>
        <li>Classes happen on Google Meet, under Google’s own privacy terms.</li>
      </ul>
      <h2>Your choices</h2>
      <p>
        You can change your profile at any time. To ask for your data or to have your account deleted,
        use the <Link to="/contact" className="link">contact page</Link>.
      </p>
    </InfoPage>
  );
}

// TODO(owner): add a contact email address. Until then GitHub is the only way,
// and it is public, so private requests such as account deletion need the email.
export function Contact() {
  return (
    <InfoPage title="Contact">
      <h2>A problem with a member or a class</h2>
      <p>
        Log in and use the report button in Swaps, Classes or Chats. It goes straight to an admin.
      </p>
      <h2>A question, an idea or a bug</h2>
      <p>
        Open an issue <a href={ISSUES} target="_blank" rel="noreferrer" className="link">on GitHub</a>. Issues are public, so please leave out
        personal details such as your email address.
      </p>
    </InfoPage>
  );
}
