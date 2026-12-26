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
  { name: 'JavaScript', say: 'JavaScript', words: 'java ?script|js|react|node js|जावास्क्रिप्ट|जावा स्क्रिप्ट' },
  { name: 'Java', say: 'Java', words: 'java|जावा' },
  { name: 'C++', say: 'C plus plus', words: 'cpp|c plus plus|c programming|सी प्लस प्लस' },
  { name: 'Data Structures', say: 'data structures', words: 'data structures?(?: and algorithms?)?|dsa|algorithms?|डेटा स्ट्रक्चर' },
  { name: 'Data Science', say: 'data science', words: 'data science|data scientist|data analy(?:sis|tics)|डेटा साइंस' },
  { name: 'Machine Learning', say: 'machine learning', words: 'machine learning|artificial intelligence|ai|ml|मशीन लर्निंग|एआई' },
  { name: 'App Development', say: 'app development', words: '(?:mobile |android )?app development|android|mobile apps?|ऐप डेवलपमेंट|एप डेवलपमेंट' },
  { name: 'SQL', say: 'SQL', words: 'my ?sql|sql|databases?|एसक्यूएल|डेटाबेस' },
  { name: 'UI/UX Design', say: 'UI and UX design', words: 'ui ?ux(?: design(?:ing)?)?|(?:ui|ux) design(?:ing)?|figma|यूआई यूएक्स' },
  { name: 'Cyber Security', say: 'cyber security', words: 'cyber ?security|(?:ethical )?hacking|साइबर सिक्योरिटी|हैकिंग' },
  { name: 'Cloud Computing', say: 'cloud computing', words: 'cloud computing|cloud|aws|क्लाउड(?: कंप्यूटिंग)?' },
  { name: 'Git and GitHub', say: 'Git and GitHub', words: 'git and git ?hub|git ?hub|git|गिटहब' },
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

// Lower case, "C++" as a word, no punctuation, and no nukta, because ड़ and ड are often mixed up.
const clean = (text) =>
  text.toLowerCase().replace(/\bc ?\+ ?\+/g, 'cpp').normalize('NFD').replaceAll('\u093c', '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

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

// Which sign belongs to each thing in the text. Returns the things with a role
// (undefined if it is not clear) and the sign's own words.
function giveRoles(text, things, signPatterns) {
  // A sign inside a skill name, such as "dance karti", does not count twice.
  let signs = findAll(text, signPatterns, byRank)
    .filter((sign) => things.every((thing) => sign.end <= thing.start || sign.start >= thing.end));
  // "sikhani" is heard both for "to teach" and "to learn". If the sentence
  // already says what the person teaches, it must be the other one. "Hindi aati
  // hai" says that only where languages are not asked for.
  const isAboutLanguage = (sign) => things.findLast((thing) => thing.end <= sign.start)?.isLanguage;
  const saysTeach = signs.some((sign) => sign.role === 'teach' && !isAboutLanguage(sign));
  signs = signs.map((sign) => (sign.role === 'unsure' ? { ...sign, role: saysTeach ? 'want' : 'teach' } : sign));
  if (signs.length === 0) return things;

  // The other word order: "guitar I can teach", "mujhe aata hai guitar".
  const isOneLanguage = signs.every((sign) => sign.comesFirst === signs[0].comesFirst);
  const startsWithSign = signs[0].start < things[0].start;
  const endsWithSign = signs.at(-1).start > things.at(-1).start;
  const isTurned = isOneLanguage && startsWithSign !== endsWithSign && startsWithSign !== signs[0].comesFirst;

  return things.map((thing) => {
    const before = signs.findLast((sign) => sign.end <= thing.start);
    const after = signs.find((sign) => sign.start >= thing.end);
    const options = [];
    if (before && before.comesFirst !== isTurned) options.push([thing.start - before.end, before]);
    if (after && after.comesFirst === isTurned) options.push([after.start - thing.end, after]);
    const sign = options.sort((a, b) => a[0] - b[0])[0]?.[1];
    return { ...thing, role: sign?.role, sign: sign && text.slice(sign.start, sign.end) };
  });
}

// The answer has teach and want (a skill name or null) and heard, every skill
// in the sentence. When it is not clear who does what, both stay null.
export function hearSkills(sentence) {
  const text = clean(sentence);
  const skills = findAll(text, getPatterns().skills, byLength);
  const heard = [...new Set(skills.map((skill) => skill.name))];
  const answer = { teach: null, want: null, heard };
  if (skills.length === 0) return answer;

  for (const { name, role } of giveRoles(text, skills, getPatterns().signs)) {
    if (role && !answer[role] && name !== answer.teach && name !== answer.want) answer[role] = name;
  }

  // Two skills and one is clear: the other one has the other role.
  if (heard.length === 2 && Boolean(answer.teach) !== Boolean(answer.want)) {
    const other = heard.find((name) => name !== answer.teach && name !== answer.want);
    answer[answer.teach ? 'want' : 'teach'] = other;
  }
  return answer;
}

// The languages of the profile form.
const LANGUAGES = [
  ['Assamese', 'assamese|asamiya|असमिया'],
  ['Bengali', 'bengali|bangla|बंगाली|बांग्ला'],
  ['English', 'english|angrezi|angreji|इंग्लिश|अंग्रेजी'],
  ['Gujarati', 'gujarati|गुजराती'],
  ['Hindi', 'hindi|हिंदी|हिन्दी'],
  ['Kannada', 'kannada|कन्नड|कन्नडा'],
  ['Malayalam', 'malayalam|मलयालम'],
  ['Marathi', 'marathi|मराठी'],
  ['Odia', 'odia|oriya|उडिया|ओडिया'],
  ['Punjabi', 'punjabi|panjabi|पंजाबी'],
  ['Tamil', 'tamil|तमिल'],
  ['Telugu', 'telugu|तेलुगु|तेलुगू'],
  ['Urdu', 'urdu|उर्दू'],
];
const SPEAK_SIGNS = [
  [true, 'speak', '(?:can |i )?speak|speaking|fluent in|talk in|my languages? (?:is|are)|languages?'],
  [false, 'speak', 'bol(?:ta|ti|te|leta|leti| sakt\\p{L}*| let\\p{L}*)|baat kar\\p{L}*'],
  [false, 'speak', 'बोल(?:ता|ती|ते| सकत[\\p{L}\\p{M}]*| लेत[\\p{L}\\p{M}]*)|बात कर[\\p{L}\\p{M}]*'],
];
const LESSON = /teach|sikha|seekha|sekha|padha|सिखा|पढा/;

let profilePatterns;
const getProfilePatterns = () => {
  profilePatterns ??= {
    // Hindi and English are languages and skills. findAll keeps the first one
    // for the same words, and hearProfile() decides by what is said about it.
    things: [
      ...LANGUAGES.map(([name, words]) => ({ name, isLanguage: true, pattern: wholeWord(words) })),
      ...getPatterns().skills,
    ],
    signs: [...SPEAK_SIGNS.map(([comesFirst, role, words]) => ({ comesFirst, role, pattern: wholeWord(words) })), ...getPatterns().signs],
  };
  return profilePatterns;
};
const SKILL_OF_LANGUAGE = { English: 'Spoken English', Hindi: 'Hindi' };

// Every skill and language in a longer sentence, for the profile form. A skill
// without a clear role goes into `unclear`.
export function hearProfile(sentence) {
  const text = clean(sentence);
  const things = findAll(text, getProfilePatterns().things, byLength);
  const lists = { teach: new Set(), want: new Set(), speak: new Set(), unclear: new Set() };
  if (things.length > 0) {
    for (const { name, isLanguage, role, sign } of giveRoles(text, things, getProfilePatterns().signs)) {
      if (!isLanguage) {
        lists[role === 'teach' || role === 'want' ? role : 'unclear'].add(name);
      } else if (role === 'want' || (role === 'teach' && LESSON.test(sign))) {
        // "I teach Hindi" is a skill, "I know Hindi" is a language. There is no
        // such skill for the other languages, so those are left out.
        if (SKILL_OF_LANGUAGE[name]) lists[role].add(SKILL_OF_LANGUAGE[name]);
      } else {
        lists.speak.add(name);
      }
    }
  }
  return {
    teaches: [...lists.teach],
    wants: [...lists.want].filter((name) => !lists.teach.has(name)),
    languages: [...lists.speak],
    unclear: [...lists.unclear].filter((name) => !lists.teach.has(name) && !lists.want.has(name)),
  };
}
