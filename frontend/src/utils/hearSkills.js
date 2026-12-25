// Finds which skill somebody teaches and which one they want in a spoken
// sentence: English, Hinglish or Hindi. No server and no AI, only word lists.

// name matches the skills in the app, say is the name inside a sentence.
// The words are written without nukta, see clean() below.
export const spokenSkills = [
  { name: 'Guitar', say: 'guitar', words: 'guitar|gitar|गिटार' },
  { name: 'Keyboard', say: 'keyboard', words: 'keyboard|piano|कीबोर्ड|पियानो' },
  { name: 'Singing', say: 'singing', words: 'singing|sing|songs?|gaana gaana|gana gana|gaana|gaane|gana|सिंगिंग|गाना गाना|गाना|गाने|गायन|संगीत' },
  { name: 'Python', say: 'Python', words: 'python|पाइथन|पायथन' },
  { name: 'Web Development', say: 'web development', words: 'web development|web developer|web design(?:ing)?|websites?|coding|programming|वेब डेवलपमेंट|वेब डिजाइन(?:िंग)?|वेबसाइट|कोडिंग|प्रोग्रामिंग' },
  { name: 'Excel', say: 'Excel', words: 'excel|spreadsheets?|एक्सेल' },
  { name: 'Photography', say: 'photography', words: 'photography|photos?|फोटोग्राफी|फोटो' },
  { name: 'Video Editing', say: 'video editing', words: 'video editing|edit(?:ing)? videos?|editing|वीडियो एडिटिंग|विडियो एडिटिंग|एडिटिंग' },
  { name: 'Graphic Design', say: 'graphic design', words: 'graphics? design(?:ing)?|design(?:ing)?|ग्राफिक्स? डिजाइन(?:िंग)?|डिजाइन(?:िंग)?' },
  { name: 'Drawing', say: 'drawing', words: 'drawing|draw|sketching|sketch|painting|chitrakala|ड्राइंग|ड्रॉइंग|स्केचिंग|पेंटिंग|चित्रकला|चित्रकारी' },
  { name: 'Spoken English', say: 'spoken English', words: 'spoken english|english speaking|english|angrezi|angreji|स्पोकन इंग्लिश|इंग्लिश स्पीकिंग|इंग्लिश|अंग्रेजी' },
  { name: 'French', say: 'French', words: 'french|फ्रेंच' },
  { name: 'Hindi', say: 'Hindi', words: 'hindi|हिंदी|हिन्दी' },
  { name: 'Yoga', say: 'yoga', words: 'yoga|yog|योगा|योग' },
  { name: 'Dance', say: 'dance', words: 'dancing|dance|naachna|nachna|डांसिंग|डांस|नाचना|नृत्य' },
  { name: 'Indian Cooking', say: 'Indian cooking', words: 'indian cooking|cooking|cook|kh?aana banaa?na|khana pakana|khana banana|इंडियन कुकिंग|कुकिंग|खाना बनाना|खाना बनाने|खाना पकाना' },
  { name: 'Baking', say: 'baking', words: 'cake baking|baking|bake|cakes?|केक बनाना|बेकिंग|केक' },
  { name: 'Gardening', say: 'gardening', words: 'gardening|plants?|baa?gwani|गार्डनिंग|बागवानी' },
  { name: 'Public Speaking', say: 'public speaking', words: 'public speaking|speeches|speech|पब्लिक स्पीकिंग|भाषण' },
  { name: 'Digital Marketing', say: 'digital marketing', words: 'digital marketing|marketing|डिजिटल मार्केटिंग|मार्केटिंग' },
];

export const sayName = (name) => spokenSkills.find((skill) => skill.name === name)?.say ?? name;

// Signs that somebody can teach or wants to learn. The first match wins, so
// "want to teach" and "teach me" stand before "want" and "teach".
// comesFirst: English says "I teach guitar", Hindi says "guitar aata hai".
const SIGNS = [
  [true, 'teach', '(?:want|like|love|happy|ready|wish) to teach'],
  [true, 'want', 'teach(?:es)? me|(?:don t|dont|do not|cannot|can t) (?:know|do|play)|(?:want|like|love|wish) to (?:learn|know|try|get better at)|learn(?:ing)?|interested in|looking for|curious about|want|need'],
  [true, 'teach', 'teach(?:ing)?|know|good at|great at|expert in|(?:can|i) play|i do'],
  // "seekh" is to learn, "sikha" is to teach, and "sikha do" is "teach me".
  [false, 'want', 'na?hin? (?:aa?ta|aa?ti|aa?te|jaa?nta|jaa?nti)|s(?:i|ee|e)kha ?(?:o|do|de|dijiye|dijie|iye|ye)|s(?:i|ee|e)kh(?!a)\\p{L}*(?: chaa?ht\\p{L}*)?'],
  [false, 'unsure', 's(?:i|ee|e)kha(?:a)?n[aie](?: chaa?ht\\p{L}*)?'],
  [false, 'teach', 's(?:i|ee|e)kha\\p{L}*|padha sakt\\p{L}*|aa?t[aie]|jaa?nt[aie]|baja(?:a)?t[aie]|kart[aie] (?:hu|hoo|hun|hoon)'],
  [false, 'want', 'chahiye|chaa?ht[aie]'],
  [false, 'want', 'नहीं (?:आता|आती|आते|जानता|जानती)|सिखा (?:दो|दे|दीजिए|दीजिये)|सिखा(?:ओ|ए|ये|इए|इये)|सीख[\\p{L}\\p{M}]*(?: चाहत[\\p{L}\\p{M}]*)?'],
  [false, 'teach', 'सिखा[\\p{L}\\p{M}]*(?: चाहत[\\p{L}\\p{M}]*)?|पढा सकत[\\p{L}\\p{M}]*|आता|आती|आते|जानता|जानती|बजाता|बजाती'],
  [false, 'want', 'चाहिए|चाहिये|चाहता|चाहती'],
];

const wholeWord = (words) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${words})(?![\\p{L}\\p{M}])`, 'gu');
// Built for the first sentence, because they take a slow phone a moment.
let patterns;
const getPatterns = () => {
  patterns ??= {
    skills: spokenSkills.map(({ name, words }) => ({ name, pattern: wholeWord(words) })),
    signs: SIGNS.map(([comesFirst, role, words]) => ({ comesFirst, role, pattern: wholeWord(words) })),
  };
  return patterns;
};

// Lower case, no punctuation, and no nukta, because ड़ and ड are often mixed up.
const clean = (text) =>
  text.toLowerCase().normalize('NFD').replaceAll('\u093c', '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

// Every match with its place in the text. A place is used once, by `better` first.
function findAll(text, choices, better) {
  const found = choices.flatMap(({ pattern, ...rest }, rank) =>
    [...text.matchAll(pattern)].map((match) => ({ ...rest, rank, start: match.index, end: match.index + match[0].length })));
  const kept = [];
  for (const item of found.sort(better)) {
    if (kept.every((other) => item.end <= other.start || item.start >= other.end)) kept.push(item);
  }
  return kept.sort((a, b) => a.start - b.start);
}

const byLength = (a, b) => b.end - b.start - (a.end - a.start);
const byRank = (a, b) => a.rank - b.rank || byLength(a, b);

// The answer has teach and want (a skill name or null) and heard, every skill
// in the sentence. When it is not clear who does what, both stay null.
export function hearSkills(sentence) {
  const text = clean(sentence);
  const skills = findAll(text, getPatterns().skills, byLength);
  const heard = [...new Set(skills.map((skill) => skill.name))];
  const answer = { teach: null, want: null, heard };
  if (skills.length === 0) return answer;

  // A sign inside a skill name, such as "dance karti", does not count twice.
  let signs = findAll(text, getPatterns().signs, byRank)
    .filter((sign) => skills.every((skill) => sign.end <= skill.start || sign.start >= skill.end));
  // "sikhani" is heard both for "to teach" and "to learn". If the sentence
  // already says what the person teaches, it must be the other one.
  const saysTeach = signs.some((sign) => sign.role === 'teach');
  signs = signs.map((sign) => (sign.role === 'unsure' ? { ...sign, role: saysTeach ? 'want' : 'teach' } : sign));
  if (signs.length === 0) return answer;

  // The other word order: "guitar I can teach", "mujhe aata hai guitar".
  const isOneLanguage = signs.every((sign) => sign.comesFirst === signs[0].comesFirst);
  const startsWithSign = signs[0].start < skills[0].start;
  const endsWithSign = signs.at(-1).start > skills.at(-1).start;
  const isTurned = isOneLanguage && startsWithSign !== endsWithSign && startsWithSign !== signs[0].comesFirst;

  for (const skill of skills) {
    const before = signs.findLast((sign) => sign.end <= skill.start);
    const after = signs.find((sign) => sign.start >= skill.end);
    const options = [];
    if (before && before.comesFirst !== isTurned) options.push([skill.start - before.end, before]);
    if (after && after.comesFirst === isTurned) options.push([after.start - skill.end, after]);
    const role = options.sort((a, b) => a[0] - b[0])[0]?.[1].role;
    if (role && !answer[role] && skill.name !== answer.teach && skill.name !== answer.want) answer[role] = skill.name;
  }

  // Two skills and one is clear: the other one has the other role.
  if (heard.length === 2 && Boolean(answer.teach) !== Boolean(answer.want)) {
    const other = heard.find((name) => name !== answer.teach && name !== answer.want);
    answer[answer.teach ? 'want' : 'teach'] = other;
  }
  return answer;
}
