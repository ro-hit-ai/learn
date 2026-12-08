// Explains common JavaScript and React errors: what it means and where to look.
// It is a lookup table, not AI. Hints point at the problem; they never contain the fix.

const RULES = [
  {
    match: /infinite loop|took longer than/i,
    title: 'Your code did not finish',
    meaning: 'The run was stopped because it kept going without finishing.',
    hint: () => 'Look at each loop. What makes its condition become false, and does that value really change?',
  },
  {
    match: /Cannot access '(.+?)' before initialization/i,
    title: 'Used before it was declared',
    meaning: 'A let or const variable cannot be used above the line that declares it.',
    hint: (m) => `Find where "${m[1]}" is declared and where it is first used. Which comes first?`,
  },
  {
    match: /Cannot read propert(?:y|ies) of (undefined|null)(?: \(reading '(.+?)'\))?/i,
    title: 'Reading from nothing',
    meaning: 'You asked for a property on a value that is undefined or null.',
    hint: (m) => `Log the value just before ${m[2] ? `".${m[2]}"` : 'the property'}. Why is it ${m[1]}? Think about data that has not arrived yet, a wrong key or an index past the end.`,
  },
  {
    match: /(\S+) is not a function/i,
    title: 'Called something that is not a function',
    meaning: 'Brackets () were put after a value that is not a function.',
    hint: (m) => `Log typeof ${m[1]}. Check the spelling, and whether the method belongs to that kind of value.`,
  },
  {
    match: /(\S+) is not iterable/i,
    title: 'This value cannot be looped over',
    meaning: 'for...of, spread and array destructuring need something like an array.',
    hint: () => 'Log the value. Is it an object, a number or undefined where you expected a list?',
  },
  {
    match: /(\S+) is not defined/i,
    title: 'Unknown name',
    meaning: 'JavaScript cannot find a variable or function with this name where you are using it.',
    hint: (m) => `Check the spelling and capital letters of "${m[1]}". Is it declared, imported, and visible from this block?`,
  },
  {
    match: /Assignment to constant variable/i,
    title: 'Changing a const',
    meaning: 'A name declared with const cannot be pointed at a new value.',
    hint: () => 'Find the line that assigns to it again. Does this value really need to change?',
  },
  {
    match: /has already been declared/i,
    title: 'Declared twice',
    meaning: 'The same name is declared more than once in one scope.',
    hint: () => 'Search for the name. Did you mean to assign to it the second time, or to use a different name?',
  },
  {
    match: /Maximum call stack size exceeded/i,
    title: 'Too much recursion',
    meaning: 'A function kept calling itself until JavaScript ran out of room.',
    hint: () => 'What is the stopping case? Does every call move closer to it?',
  },
  {
    match: /Too many re-renders/i,
    title: 'React is rendering in a loop',
    meaning: 'State is being set during rendering, which starts another render each time.',
    hint: () => 'Look for a state setter that runs while rendering. In event props, are you passing a function or calling it?',
  },
  {
    match: /Objects are not valid as a React child/i,
    title: 'An object was rendered as text',
    meaning: 'React can show strings and numbers, but not a plain object.',
    hint: () => 'Find the {…} in your JSX that holds an object. Which of its properties did you mean to show?',
  },
  {
    match: /Unexpected end of (?:input|JSON)|Unterminated/i,
    title: 'Something is not closed',
    meaning: 'The code or text ended while something was still open.',
    hint: () => 'Count your brackets, braces and quotes. Indenting the code often shows the gap.',
  },
  {
    match: /JSON/,
    title: 'Invalid JSON',
    meaning: 'The text could not be read as JSON.',
    hint: () => 'Log the raw text. JSON needs double quotes around keys and strings, and no trailing commas.',
  },
  {
    match: /SyntaxError|Unexpected (?:token|identifier|string|number)|missing \) after/i,
    title: 'JavaScript could not read the code',
    meaning: 'There is a typo in the structure of the code, so none of it ran.',
    hint: () => 'Look at the reported line and the one above it for a missing comma, bracket, brace or quote.',
  },
];

const FALLBACK = {
  title: 'Your code threw an error',
  meaning: 'The first line of the message names the kind of error and what went wrong.',
  hint: () => 'Add a console.log before the failing line and check each value is what you expect.',
};

export function explainError(message) {
  if (!message) return null;
  const text = String(message);
  for (const rule of RULES) {
    const found = text.match(rule.match);
    if (found) return { title: rule.title, meaning: rule.meaning, hint: rule.hint(found) };
  }
  return { title: FALLBACK.title, meaning: FALLBACK.meaning, hint: FALLBACK.hint() };
}
