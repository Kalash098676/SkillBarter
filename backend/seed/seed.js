// npm run seed        fills an empty database
// npm run seed:reset  deletes ALL SkillCircle data first, then fills it
import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { isProduction } from '../src/config/env.js';
import * as models from '../src/models/index.js';
import { SAMPLE_PASSWORD, admin, skills, users } from './data.js';
import { addHistory } from './history.js';

const { Skill, User } = models;

async function seed() {
  if (isProduction) throw new Error('Refusing to add sample accounts in production.');

  const { host, name } = await connectDB();
  const reset = process.argv.includes('--reset');

  const existing = (await User.countDocuments()) + (await Skill.countDocuments());
  if (existing > 0 && !reset) {
    throw new Error(
      `Database "${name}" on ${host} already has data. Run "npm run seed:reset" to delete everything and start again.`,
    );
  }
  if (reset) {
    await Promise.all(Object.values(models).map((model) => model.deleteMany({})));
    console.log(`Cleared database "${name}" on ${host}`);
  }

  const savedSkills = await Skill.create(skills);
  const idByName = new Map(savedSkills.map((skill) => [skill.name, skill._id]));
  const toIds = (names) =>
    names.map((skillName) => {
      if (!idByName.has(skillName)) throw new Error(`Unknown skill in seed data: ${skillName}`);
      return idByName.get(skillName);
    });

  const passwordHash = await bcrypt.hash(SAMPLE_PASSWORD, 12);
  await User.create([
    ...users.map((user) => ({
      ...user,
      teaches: toIds(user.teaches),
      wants: toIds(user.wants),
      passwordHash,
    })),
    { ...admin, passwordHash },
  ]);

  const classes = await addHistory();

  console.log(`Added ${skills.length} skills, ${users.length} users, 1 admin and ${classes} completed classes.`);
  console.log(`Log in as aarav@example.com or admin@example.com, password: ${SAMPLE_PASSWORD}`);
}

try {
  await seed();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
