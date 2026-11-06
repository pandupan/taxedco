export const PASSING_SCORE = 70;

type Question = { id: string; answer: number; options: unknown };

export function gradeQuiz(
  questions: Question[],
  answers: Record<string, number>,
) {
  if (!questions.length || Object.keys(answers).length !== questions.length) {
    throw new Error("Jawab seluruh pertanyaan sebelum mengirim tes.");
  }
  let correct = 0;
  for (const question of questions) {
    const selected = answers[question.id];
    if (
      !Array.isArray(question.options) ||
      !Number.isInteger(selected) ||
      selected < 0 ||
      selected >= question.options.length
    ) {
      throw new Error("Pilihan jawaban tidak valid.");
    }
    if (selected === question.answer) correct += 1;
  }
  const score = Math.round((correct / questions.length) * 100);
  return { score, passed: score >= PASSING_SCORE };
}

export function canTakePostTest(
  hasPreTest: boolean,
  lessonIds: string[],
  completedIds: string[],
) {
  return (
    hasPreTest &&
    lessonIds.length > 0 &&
    lessonIds.every((id) => completedIds.includes(id))
  );
}
