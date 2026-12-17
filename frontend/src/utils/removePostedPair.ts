interface PostedLine {
  type: 'Dr' | 'Cr';
  ledger_id: number;
  debit_amount: string;
  credit_amount: string;
  narration: string;
}

/**
 * Removes the Dr/Cr lines that a Receipt or Payment entry added to the accounting grid.
 * They are adjacent and follow the first two (bill) lines. Returns the rows unchanged
 * when the entry was never posted.
 */
export function removePostedPair<T extends PostedLine>(
  rows: T[],
  entry: { ledger_id: number; amount: string; narration: string; payment_mode: string },
  kind: 'Receipt' | 'Payment'
): T[] {
  const amount = (parseFloat(entry.amount) || 0).toFixed(2);
  const narration = entry.narration || `${kind} (${entry.payment_mode})`;
  const matches: number[] = [];
  for (let i = 2; i < rows.length - 1; i++) {
    const dr = rows[i];
    const cr = rows[i + 1];
    const account = kind === 'Payment' ? cr : dr;
    if (
      dr.type === 'Dr' && cr.type === 'Cr' && account.ledger_id === entry.ledger_id &&
      (parseFloat(dr.debit_amount) || 0).toFixed(2) === amount &&
      (parseFloat(cr.credit_amount) || 0).toFixed(2) === amount
    ) matches.push(i);
  }
  const at = matches.find((i) => rows[i].narration.trim() === narration.trim()) ?? matches[0];
  return at === undefined ? rows : rows.filter((_, i) => i !== at && i !== at + 1);
}
