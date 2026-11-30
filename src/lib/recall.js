import { M, describeEntry } from './messages.js';
import { addDays } from './dateUtils.js';
/** Answers ONLY from saved entries. Never invents history. */
export function answerRecall(p, entries, today) {
  if (!entries.length) return M.emptyDiary;
  const f = entries.filter((e) => (!p.crop || e.crop === p.crop) && (!p.activity || e.activity === p.activity)
    && (!p.dateFound || e.date === p.date)
    && (!p.rangeDays || (e.date >= addDays(today, -p.rangeDays) && e.date <= today)));
  if (!f.length) return M.notFound;
  const s = [...f].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const tag = (e) => describeEntry(e, today) + (e.sample ? ' (नमुना)' : '');
  if (p.rangeDays && !p.activity) return `गेल्या ${p.rangeDays} दिवसांतील नोंदी: ` + s.slice(0, 8).map(tag).join('. ') + '.';
  if (p.activity) return `शेवटची नोंद: ${tag(s[0])}.`;
  return s.slice(0, 5).map(tag).join('. ') + '.';
}
