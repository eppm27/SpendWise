export const sampleLimits = { Essentials: 120000, Food: 50000, Leisure: 30000 };
const purchases = [
  ["Fresh Market", 1, 6420, 16],
  ["Metro pass", 0, 4700, 15],
  ["Corner Café", 1, 950, 15],
  ["Movie tickets", 2, 3600, 13],
  ["Internet", 0, 5900, 11],
  ["Little Tokyo", 1, 7280, 8],
  ["Vinyl records", 2, 5950, 5],
  ["Rent", 0, 90000, 1],
];

export function demoRecords(date) {
  const categories = Object.keys(sampleLimits);
  return purchases.map(([name, index, cents, day]) => ({
    name,
    category: categories[index],
    cents,
    day: Math.min(day, date.getDate()),
  }));
}

export function monthlyLedger(records, goals, month, currency) {
  const limits = Object.create(null);
  for (const goal of goals) {
    if (
      (goal.currency || "AUD") !== currency ||
      goal.period !== "MONTHLY" ||
      goal.startDate?.slice(0, 7) > month ||
      goal.endDate?.slice(0, 7) < month ||
      !goal.categoryName
    )
      continue;
    limits[goal.categoryName] = Math.round(Number(goal.targetAmount) * 100);
  }
  const entries = records
    .filter((r) => r.currency === currency && r.date.startsWith(month + "-"))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .map((r) => ({
      name: r.description || r.category,
      category: r.category,
      day: Number(r.date.slice(-2)),
      cents: Math.round(r.amount * 100),
    }));
  return { entries, limits };
}

export function summarize(entries, limits, selected) {
  const items = selected
    ? entries.filter((r) => r.category === selected)
    : entries;
  const spent = items.reduce((sum, r) => sum + r.cents, 0);
  const cap = selected
    ? (limits[selected] ?? 0)
    : Object.values(limits).reduce((a, b) => a + b, 0);
  return { items, spent, cap, remaining: cap ? cap - spent : null };
}
