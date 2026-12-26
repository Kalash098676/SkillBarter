// The categories a member can choose from when adding a skill. The colours of
// the pages belong to these names, see SkillIcon.jsx.
export const CATEGORIES = ['Music', 'Tech', 'Creative', 'Languages', 'Fitness', 'Lifestyle', 'Career', 'Other'];

// Added on 26 December 2026. services/newSkills.js brings them to a site that is
// already running.
export const TECH_SKILLS = [
  'JavaScript', 'Java', 'C++', 'Data Structures', 'Data Science', 'Machine Learning', 'App Development', 'SQL',
  'UI/UX Design', 'Cyber Security', 'Cloud Computing', 'Git and GitHub',
].map((name) => ({ name, category: 'Tech' }));
