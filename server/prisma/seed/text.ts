// Text helpers for test data: exact lengths for edge cases, and long-post bodies.

/** Repeats `text` (joined by a space) and cuts it to exactly `length` characters. ASCII/Arabic only (no emoji). */
export function exactLength(text: string, length: number): string {
  let out = text;
  while (out.length < length) out += ` ${text}`;
  return out.slice(0, length).replace(/\s$/, '.');
}

const EXTRA_PARAGRAPHS = [
  '## What I would do differently\nI would write down my assumptions on day one and check them every Thursday. Most of the time we lost was spent defending ideas nobody had tested. A short list on a shared page, with a date next to each line, would have saved us at least three weeks of rework and a lot of polite arguments in meetings.',
  '## Working with people outside my team\nThe best ideas came from people who were not designers or engineers: the branch staff, the call-centre team and the drivers. They see problems every day and rarely get asked. A fifteen-minute call with each of them was the cheapest research we did all year, and the most useful.',
  '## Tools that helped\nWe kept the tools simple: one shared board, one document per decision and a weekly summary in plain language. Fancy dashboards came later. When the whole team can read the summary in two minutes on a phone, decisions get made faster and fewer things fall between the cracks.',
  '## Advice for students\nPick one real problem near you and solve a small part of it well. Put it on your DOCV with the numbers: who used it, how often and what changed. Recruiters in Oman told us they read those few lines more carefully than the list of courses, because it shows how you think.',
  '## Measuring the result\nWe agreed on one number before we started and checked it every week. When the number did not move, we stopped and asked why instead of adding features. That habit was uncomfortable at first, but it is the main reason the project finished on time and the team still wanted to work together.',
  '## Thank you\nNone of this happened alone. Thank you to the colleagues who reviewed every draft, to the managers who gave us room to try, and to everyone who answered our questions with patience. If you are working on something similar, send me a message: I am always happy to compare notes.',
];

/** Extends a long-post body with extra paragraphs to the 3,000-character minimum (with a margin). */
export function extendLongBody(body: string): string {
  let out = body;
  for (let i = 0; out.length < 3200; i++) out += `\n\n${EXTRA_PARAGRAPHS[i % EXTRA_PARAGRAPHS.length]}`;
  return out;
}
