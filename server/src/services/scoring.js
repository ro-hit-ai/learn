// Pure functions: easy to unit test, no database.

const norm = (s) =>
  String(s ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');

export function isCorrect(question, given) {
  if (given === undefined || given === null || given === '') return false;
  switch (question.type) {
    case 'mcq':
      return Number(given) === Number(question.answer);
    case 'multi': {
      if (!Array.isArray(given)) return false;
      const a = [...new Set(given.map(Number))].sort();
      const b = [...new Set(question.answer.map(Number))].sort();
      return a.length === b.length && a.every((v, i) => v === b[i]);
    }
    case 'predict-output':
      return norm(given) === norm(question.answer);
    case 'short': {
      const accepted = Array.isArray(question.answer) ? question.answer : [question.answer];
      const g = norm(given).toLowerCase();
      return accepted.some((a) => g.includes(norm(a).toLowerCase()));
    }
    default:
      return false;
  }
}

export function gradeQuestions(questions, answers = {}, passMark = 70) {
  const results = questions.map((q) => ({
    key: q.key,
    answer: answers[q.key] ?? null,
    correct: isCorrect(q, answers[q.key]),
  }));
  const correctCount = results.filter((r) => r.correct).length;
  const score = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
  const weakTags = [
    ...new Set(questions.filter((q, i) => !results[i].correct && q.tag).map((q) => q.tag)),
  ];
  return { results, score, passed: score >= passMark, weakTags };
}

// What the client may see before answering.
export function publicQuestion(q) {
  return { key: q.key, type: q.type, prompt: q.prompt, code: q.code, options: q.options ?? [] };
}
