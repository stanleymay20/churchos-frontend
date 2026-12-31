// Resolve explicit chapter/verse requests only. A transcript remains editable.
const ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function number(s: string): number | undefined {
  if (/^\d{1,3}$/.test(s)) return Number(s);
  const parts = s.split(' ');
  let sum = 0;
  if (parts[0] === 'one' && parts[1] === 'hundred') {
    sum = 100; parts.splice(0, parts[2] === 'and' ? 3 : 2);
    if (!parts.length) return sum;
  }
  const a = ones.indexOf(parts[0]), b = tens.indexOf(parts[0]);
  if (parts.length === 1 && a > 0) return sum + a;
  if (b >= 2 && parts.length <= 2) {
    const extra = parts.length === 2 ? ones.indexOf(parts[1]) : 0;
    if (extra >= 0 && extra < 10) return sum + b*10 + extra;
  }
}
export function spokenReference(input: string) {
  const text = input.toLowerCase().replace(/[-,]/g, ' ').replace(/[?.!]$/,'').replace(/\s+/g,' ').trim()
    .replace(/^(?:please )?(?:read |show me |what does )/, '').replace(/ say$/, '')
    .replace(/^first /,'1 ').replace(/^second /,'2 ').replace(/^third /,'3 ');
  const match = /^([123]? ?[a-z]+|song of (?:songs|solomon)) (?:chapter )?(.+?) verses? (.+?)(?: (?:through|to) (.+))?$/.exec(text);
  if (!match) return input;
  const [, book, ch, v, end] = match;
  const a = number(ch), b = number(v), c = end && number(end);
  if (!a || !b || (end && !c)) return input;
  return book + ' ' + a + ':' + b + (c ? '-' + c : '');
}
