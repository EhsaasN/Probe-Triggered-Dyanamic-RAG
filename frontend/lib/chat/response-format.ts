function normalizeForComparison(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function cleanAssistantOutput(output: string, prompt: string) {
  const normalizedPrompt = normalizeForComparison(prompt);
  if (!normalizedPrompt) return output;

  const lines: string[] = [];

  for (const originalLine of output.split(/\r?\n/)) {
    const line = originalLine.trim();
    const question = line.match(/^q\s*[.:]\s*(.*)$/i);
    if (
      question &&
      normalizeForComparison(question[1]) === normalizedPrompt
    ) {
      continue;
    }

    const answer = line.match(/^a\s*[.:]\s*(.*)$/i);
    if (answer) {
      const answerText = answer[1].trim();
      const previousText = [...lines].reverse().find((item) => item.trim());
      if (
        answerText &&
        previousText &&
        normalizeForComparison(previousText) ===
          normalizeForComparison(answerText)
      ) {
        continue;
      }
      lines.push(answerText);
      continue;
    }

    lines.push(originalLine);
  }

  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() || output.trim();
}
