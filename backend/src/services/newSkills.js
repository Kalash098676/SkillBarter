import mongoose from 'mongoose';
import { TECH_SKILLS } from '../config/skills.js';
import { Skill } from '../models/index.js';

const DONE = 'tech-skills-2026-12';

// Adds the new skills once to a site that already has skills. The note in the
// database makes sure that a skill an admin removes later does not come back.
export async function addNewSkills() {
  const notes = mongoose.connection.collection('setup');
  if (await notes.findOne({ _id: DONE })) return 0;
  if (!(await Skill.exists({}))) return 0; // an empty database: npm run seed or an admin fills it

  let added = 0;
  for (const skill of TECH_SKILLS) {
    try {
      await Skill.create(skill);
      added += 1;
    } catch (err) {
      if (err.code !== 11000) throw err; // it exists already
    }
  }
  await notes.updateOne({ _id: DONE }, { $set: { doneAt: new Date() } }, { upsert: true });
  return added;
}
