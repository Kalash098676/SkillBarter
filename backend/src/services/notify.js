import { env } from '../config/env.js';
import { Session, Swap } from '../models/index.js';
import { formatInIndia } from '../utils/time.js';
import { sendMail } from './mailer.js';
import { joinHelp } from './videoLinks.js';

const PEOPLE = { path: 'members', select: 'name email isDemo isBlocked' };
const SKILLS = { path: 'links.skill', select: 'name' };
const isReal = (user) => !user.isDemo && !user.isBlocked;
const skillOf = (item) => item.skill?.name ?? 'a skill';

// Nobody waits for the mail server, and a failed email never undoes a swap.
const inBackground = (work) => {
  work().catch((err) => console.error(`Notification failed: ${err.message}`));
};

async function mailTo(person, subject, lines) {
  try {
    await sendMail({ to: person.email, subject, text: [`Hi ${person.name},`, '', ...lines, '', 'SkillCircle'].join('\n') });
  } catch (err) {
    console.error(`Notification failed: ${err.message}`); // the others still get theirs
  }
}

const nameIn = (swap, id) => swap.members.find((member) => member._id.equals(id)).name;
const teaching = (swap, link, me) => {
  const name = (id) => (id.equals(me._id) ? 'you' : nameIn(swap, id));
  const teacher = name(link.teacher);
  return `- ${teacher === 'you' ? 'You teach' : `${teacher} teaches`} ${skillOf(link)} to ${name(link.student)}`;
};

// To everyone who still has to answer.
export const notifyRequest = (swapId) => inBackground(async () => {
  const swap = await Swap.findOne({ _id: swapId, status: 'pending' }).populate([PEOPLE, SKILLS]);
  if (!swap) return;
  const sender = swap.members.find((member) => member._id.equals(swap.acceptedBy[0]));
  const waiting = swap.members.filter((member) => isReal(member) && !swap.acceptedBy.some((id) => member._id.equals(id)));
  await Promise.all(waiting.map((person) => mailTo(person, `${sender.name} sent you a swap request`, [
    `${sender.name} would like to swap skills with you:`,
    ...swap.links.map((link) => teaching(swap, link, person)),
    '',
    `Accept or decline: ${env.APP_URL}/swaps`,
  ])));
});

// To everyone in a swap that just became active.
export const notifyActive = (swapId) => inBackground(async () => {
  const swap = await Swap.findOne({ _id: swapId, status: 'active' }).populate([PEOPLE, SKILLS]);
  if (!swap) return;
  const classes = await Session.find({ swap: swapId, status: 'booked' });
  await Promise.all(swap.members.filter(isReal).map((person) => {
    const mine = swap.links.filter((link) => link.teacher.equals(person._id) || link.student.equals(person._id));
    const isBooked = mine.some((link) => classes.some((item) => item.teacher.equals(link.teacher)));
    return mailTo(person, isBooked ? 'Your classes are booked' : 'Your swap is active', [
      'Everybody accepted, so your swap is active.',
      ...mine.flatMap((link) => {
        const found = classes.find((item) => item.teacher.equals(link.teacher));
        const time = found
          ? [
            `  Time: ${formatInIndia(found.startTime)} IST`,
            `  Video link: ${found.meetLink}`,
            ...joinHelp(found.meetLink, link.teacher.equals(person._id), nameIn(swap, link.teacher)).map((line) => `  ${line}`),
          ]
          : [link.student.equals(person._id) ? '  No shared free hour was found. Choose a time on the Swaps page.' : '  The student still has to choose a time.'];
        return ['', teaching(swap, link, person), ...time];
      }),
      '',
      `See your classes: ${env.APP_URL}/classes`,
    ]);
  }));
});

// To the teacher, after the student chose another time.
export const notifyMoved = (sessionId) => inBackground(async () => {
  const session = await Session.findOne({ _id: sessionId, status: 'booked' }).populate([
    { path: 'teacher', select: PEOPLE.select }, { path: 'student', select: 'name' }, { path: 'skill', select: 'name' },
  ]);
  if (!session || !isReal(session.teacher)) return;
  await mailTo(session.teacher, 'A class has a new time', [
    `${session.student.name} moved your ${skillOf(session)} class.`,
    `New time: ${formatInIndia(session.startTime)} IST`,
    `Video link (unchanged): ${session.meetLink}`,
    ...joinHelp(session.meetLink, true),
    '',
    `See your classes: ${env.APP_URL}/classes`,
  ]);
});
