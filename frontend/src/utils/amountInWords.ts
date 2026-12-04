const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const GROUP_NAMES = ['', 'Thousand', 'Lakh', 'Crore', 'Arab', 'Kharab', 'Neel', 'Padma'];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return TENS[t] + (o ? ' ' + ONES[o] : '');
}

function threeDigitWords(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (rest) parts.push(twoDigitWords(rest));
  return parts.join(' ');
}

/**
 * Converts a numeric amount into Indian-system English words, e.g.
 * 50000 => "Fifty Thousand Rupees Only"
 * 1234567.89 => "Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Rupees and Eighty Nine Paise Only"
 */
export function amountInWordsIndian(value: number): string {
  if (!isFinite(value)) return '';
  const negative = value < 0;
  const abs = Math.abs(value);

  let rupees = Math.floor(abs + 1e-9);
  let paise = Math.round((abs - rupees) * 100);
  if (paise === 100) { paise = 0; rupees += 1; }

  let words: string;
  if (rupees === 0) {
    words = 'Zero';
  } else {
    // Split into Indian groups: first group of up to 3 digits, then 2-digit groups.
    const groups: { value: number; name: string }[] = [];
    let remaining = rupees;
    groups.push({ value: remaining % 1000, name: GROUP_NAMES[0] });
    remaining = Math.floor(remaining / 1000);
    let idx = 1;
    while (remaining > 0 && idx < GROUP_NAMES.length) {
      groups.push({ value: remaining % 100, name: GROUP_NAMES[idx] });
      remaining = Math.floor(remaining / 100);
      idx += 1;
    }

    const parts: string[] = [];
    for (let i = groups.length - 1; i >= 0; i -= 1) {
      const g = groups[i];
      if (!g.value) continue;
      const word = i === 0 ? threeDigitWords(g.value) : twoDigitWords(g.value);
      parts.push(g.name ? `${word} ${g.name}` : word);
    }
    words = parts.join(' ');
  }

  let result = `${words} Rupees`;
  if (paise > 0) result += ` and ${twoDigitWords(paise)} Paise`;
  result += ' Only';
  return negative ? `Minus ${result}` : result;
}
