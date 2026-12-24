import cron from 'node-cron';
import { env } from '../config/env.js';
import { Session } from '../models/index.js';
import { sendMail, sendsRealMail } from './mailer.js';

const HOUR = 60 * 60 * 1000;

const formatTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
});

function buildMail(session, person, other, isTeacher) {
  const skill = session.skill?.name ?? 'your skill';
  return {
    to: person.email,
    subject: `Reminder: your ${skill} class starts soon`,
    text: [
      `Hi ${person.name},`,
      '',
      isTeacher ? `You teach ${skill} to ${other.name}.` : `You learn ${skill} from ${other.name}.`,
      `Time: ${formatTime.format(session.startTime)} IST`,
      `Google Meet: ${session.meetLink}`,
      '',
      `See your classes: ${env.APP_URL}/classes`,
      '',
      'SkillCircle',
    ].join('\n'),
  };
}

// Emails both people of every class that starts within the next hour.
export async function sendDueReminders({ send = sendMail, now = new Date() } = {}) {
  const sessions = await Session.find({
    status: 'booked',
    startTime: { $gt: now, $lte: new Date(now.getTime() + HOUR) },
    'remindedUsers.1': { $exists: false }, // fewer than two people reminded
  }).populate([
    { path: 'teacher', select: 'name email' },
    { path: 'student', select: 'name email' },
    { path: 'skill', select: 'name' },
  ]);

  let sent = 0;
  for (const session of sessions) {
    for (const [person, other] of [[session.teacher, session.student], [session.student, session.teacher]]) {
      // Claim this email first. If two servers run the job together, only one
      // of them gets modifiedCount 1, so nobody is emailed twice.
      const claim = await Session.updateOne(
        { _id: session._id, status: 'booked', remindedUsers: { $ne: person._id } },
        { $push: { remindedUsers: person._id } },
      );
      if (claim.modifiedCount !== 1) continue;
      try {
        await send(buildMail(session, person, other, person === session.teacher));
        sent++;
      } catch (err) {
        console.error(`Reminder for class ${session.id} failed: ${err.message}`);
        // Give the claim back, so the next run tries again.
        await Session.updateOne({ _id: session._id }, { $pull: { remindedUsers: person._id } });
      }
    }
  }
  return sent;
}

export function startReminders() {
  console.log(sendsRealMail ? 'Email is on.' : 'Email is not set up, so no real emails are sent.');
  return cron.schedule(
    '* * * * *', // every minute
    () => sendDueReminders().catch((err) => console.error('Reminder job failed:', err)),
    { noOverlap: true },
  );
}
