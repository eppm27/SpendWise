const purchases = [
  ["Groceries", "Fresh market", 64],
  ["Transport", "Train pass", 34],
  ["Dining", "Lunch with friends", 26],
  ["Bills", "Internet", 59],
  ["Dining", "Corner cafe", 8],
  ["Groceries", "Local bakery", 16],
];

export function sampleLedger(today, extra = 0) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();
  const dateKey = date => [date.getFullYear(), date.getMonth()+1, date.getDate()]
    .map(value => String(value).padStart(2, "0")).join("-");
  const records = Array.from({ length: 184 }, (_, i) => {
    const [name, description, base] = purchases[i % purchases.length];
    return {
      id: 184 - i, description, category: { name }, currency: "USD",
      expenseDate: dateKey(new Date(year, month, day - i)),
      amount: base + (i * 13 % 17) + Math.floor(i / 30) % 3 * 6,
    };
  });
  if (extra) records.unshift({
    id: 185, description: "Sample grocery shop", category: { name: "Groceries" },
    expenseDate: dateKey(today), currency: "USD", amount: extra,
  });
  const startDate = dateKey(new Date(year, month, 1));
  const endDate = dateKey(new Date(year, month + 1, 0));
  const goals = [["Groceries", 500], ["Dining", 240], ["Transport", 250]]
    .map(([categoryName, targetAmount], goalId) => {
      const spentAmount = records
        .filter(r => r.expenseDate >= startDate && r.category.name === categoryName)
        .reduce((sum, r) => sum + r.amount, 0);
      const progressPercent = 100 * spentAmount / targetAmount;
      return {
        goalId, categoryName, targetAmount, spentAmount, progressPercent,
        remainingAmount: targetAmount - spentAmount, period: "MONTHLY", startDate, endDate,
        health: progressPercent > 100 ? "OVERSPENT" : progressPercent >= 80 ? "AT_RISK" : "ON_TRACK",
      };
    });
  return { records, goals };
}
