const koreanSentences = new Intl.Segmenter('ko', { granularity: 'sentence' });

function excerpts(values: (string | undefined)[], min: number, max: number) {
  const sentences = [...new Set(values.flatMap(value => Array.from(
    koreanSentences.segment(value?.replace(/\s+/gu, ' ').trim() ?? ''),
    ({ segment }) => segment.trim(),
  )))];
  if (!sentences.length) return '';
  let result = sentences[0];
  if (result.length > max) {
    const boundary = result.lastIndexOf(' ', max - 1);
    return result.slice(0, boundary >= min ? boundary : max - 1).replace(/[\s,·:;–—-]+$/u, '') + '…';
  }
  for (const sentence of sentences.slice(1)) {
    if (result.length >= min) break;
    if (result.length + sentence.length + 1 <= max && !result.includes(sentence)) {
      result += ' ' + sentence;
    }
  }
  return result;
}

/** Build a snippet from distinct statements already supported by the page. */
export function searchDescription(value: string, ...context: (string | undefined)[]): string {
  return excerpts([value, ...context], 125, 155);
}

/** Keep the initial answer readable and use only existing case or guide details. */
export function answerSummary(value: string, ...context: (string | undefined)[]): string {
  const answer = excerpts([value, ...context], 50, 159);
  return answer && !/[.!?。]$/u.test(answer) ? answer.replace(/…$/u, '') + '.' : answer;
}
