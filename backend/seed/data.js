import { TECH_SKILLS } from '../src/config/skills.js';

// Shared password for every sample account. For local testing only.
export const SAMPLE_PASSWORD = 'Password123';

export const skills = [
  ['Guitar', 'Music'], ['Keyboard', 'Music'], ['Singing', 'Music'],
  ['Python', 'Tech'], ['Web Development', 'Tech'], ['Excel', 'Tech'],
  ['Photography', 'Creative'], ['Video Editing', 'Creative'], ['Graphic Design', 'Creative'], ['Drawing', 'Creative'],
  ['Spoken English', 'Languages'], ['French', 'Languages'], ['Hindi', 'Languages'],
  ['Yoga', 'Fitness'], ['Dance', 'Fitness'],
  ['Indian Cooking', 'Lifestyle'], ['Baking', 'Lifestyle'], ['Gardening', 'Lifestyle'],
  ['Public Speaking', 'Career'], ['Digital Marketing', 'Career'],
].map(([name, category]) => ({ name, category })).concat(TECH_SKILLS);

const SUN = 0, MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6;

// slots(SAT, 10, 12) = Saturday 10:00-11:00 and 11:00-12:00
const slots = (day, from, to) =>
  Array.from({ length: to - from }, (_, i) => ({ day, hour: from + i }));

export const users = [
  // Direct pair: Aarav <-> Priya
  { name: 'Aarav Sharma', city: 'Delhi', languages: ['Hindi', 'English'], teaches: ['Guitar'], wants: ['Python', 'Baking'], availability: [...slots(SAT, 10, 13), ...slots(WED, 19, 21)] },
  { name: 'Priya Nair', city: 'Kochi', languages: ['Malayalam', 'English'], teaches: ['Python'], wants: ['Guitar'], availability: [...slots(SAT, 10, 12), ...slots(SUN, 17, 19)] },

  // Circle: Rohan -> Meera -> Kabir -> Rohan
  { name: 'Rohan Verma', city: 'Lucknow', languages: ['Hindi', 'English'], teaches: ['Indian Cooking'], wants: ['Photography'], availability: [...slots(SUN, 10, 13), ...slots(TUE, 19, 21)] },
  { name: 'Meera Iyer', city: 'Chennai', languages: ['Tamil', 'English'], teaches: ['Yoga'], wants: ['Indian Cooking'], availability: [...slots(SUN, 10, 12), ...slots(THU, 7, 9)] },
  { name: 'Kabir Khan', city: 'Mumbai', languages: ['Hindi', 'English', 'Marathi'], teaches: ['Photography', 'Video Editing'], wants: ['Yoga'], availability: [...slots(SUN, 11, 14), ...slots(THU, 7, 9)] },

  // Direct pair: Ananya <-> Vikram
  { name: 'Ananya Das', city: 'Kolkata', languages: ['Bengali', 'English'], teaches: ['Drawing', 'Graphic Design'], wants: ['Web Development'], availability: [...slots(MON, 18, 20), ...slots(SAT, 15, 18)] },
  { name: 'Vikram Reddy', city: 'Hyderabad', languages: ['Telugu', 'English'], teaches: ['Web Development'], wants: ['Graphic Design', 'Public Speaking'], availability: [...slots(MON, 19, 21), ...slots(SAT, 16, 18)] },

  // Circle: Ishita -> Arjun -> Fatima -> Ishita
  { name: 'Ishita Gupta', city: 'Jaipur', languages: ['Hindi', 'English'], teaches: ['Dance'], wants: ['French'], availability: [...slots(FRI, 18, 21), ...slots(SUN, 9, 11)] },
  { name: 'Arjun Patel', city: 'Ahmedabad', languages: ['Gujarati', 'Hindi', 'English'], teaches: ['Digital Marketing', 'Excel'], wants: ['Dance'], availability: [...slots(FRI, 19, 21), ...slots(SAT, 10, 12)] },
  { name: 'Fatima Sheikh', city: 'Pune', languages: ['Hindi', 'Urdu', 'English'], teaches: ['French'], wants: ['Digital Marketing'], availability: [...slots(FRI, 18, 20), ...slots(WED, 19, 21)] },

  // Joins an existing chain: Aarav -> Priya -> Neha -> Aarav
  { name: 'Neha Joshi', city: 'Bengaluru', languages: ['Hindi', 'Kannada', 'English'], teaches: ['Baking', 'Public Speaking'], wants: ['Python'], availability: [...slots(SAT, 11, 13), ...slots(TUE, 19, 21)] },

  // No match on purpose: for testing the empty state, credit classes and "one skill away"
  { name: 'Dev Malhotra', city: 'Chandigarh', languages: ['Punjabi', 'Hindi'], teaches: ['Gardening'], wants: ['Guitar', 'Yoga'], availability: [...slots(SAT, 10, 12), ...slots(THU, 7, 8)] },
].map((user) => ({ ...user, email: `${user.name.split(' ')[0].toLowerCase()}@example.com` }));

export const admin = {
  name: 'Circle Admin',
  email: 'admin@example.com',
  city: 'Delhi',
  languages: ['English'],
  role: 'admin',
};
