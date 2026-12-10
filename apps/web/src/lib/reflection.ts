/** Питання для рефлексії: стабільне для дати, тексти — у словнику (i18n). */
export function reflectionQuestion(date: string, questions: readonly string[]): string {
  const seed = date.split("-").reduce((sum, part) => sum + Number(part), 0);
  return questions[seed % questions.length] ?? questions[0] ?? "";
}
