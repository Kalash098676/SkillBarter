import assert from 'node:assert/strict';
import { test } from 'node:test';

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://localhost/unused',
  JWT_SECRET: 'test-secret-that-is-long-enough-123456',
  SMTP_HOST: '',
  BREVO_API_KEY: 'test-key',
  MAIL_FROM: '"SkillCircle" <hello@site.test>',
});
const { canSendMail, sendMail } = await import('../src/services/mailer.js');
const mail = { to: 'asha@mail.test', subject: 'Hi', text: 'Hello Asha' };

test('sends through Brevo over HTTPS', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('{"messageId":"1"}', { status: 201 }));
  await sendMail(mail);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(options.headers['api-key'], 'test-key');
  assert.deepEqual(JSON.parse(options.body), {
    sender: { name: 'SkillCircle', email: 'hello@site.test' }, to: [{ email: mail.to }], subject: 'Hi', textContent: 'Hello Asha',
  });
  assert.equal(canSendMail, true);
});

test('a refused email is an error, so reminders try again, and hides the key', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{"code":"unauthorized","message":"IP not authorized"}', { status: 401 }));
  await assert.rejects(sendMail(mail), (err) => /401.*IP not authorized/.test(err.message) && !err.message.includes('test-key'));
});
