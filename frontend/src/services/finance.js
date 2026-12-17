export const currencies = ["AUD", "USD", "EUR", "GBP"];
export const cents = (n) => Math.round(Number(n) * 100);
export const total = (rows) => rows.reduce((n, r) => n + cents(r.amount), 0);
export const money = (n, code) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(
    n / 100,
  );
export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function isoWeek(value) {
  const d = new Date(value + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const year = d.getUTCFullYear();
  return [year, 1 + Math.floor((d - Date.UTC(year, 0, 1)) / 604800000)];
}
export function monthShift(month, delta) {
  const [y, m] = month.split("-").map(Number);
  return day(new Date(y, m - 1 + delta, 1)).slice(0, 7);
}
export function monthDays(month) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
export function planned(rows, today) {
  const month = today.slice(0, 7);
  let sum = 0;
  for (const row of rows) {
    let d = row.next;
    while (d && d.slice(0, 7) <= month && (!row.end || d <= row.end)) {
      if (d >= today) sum += cents(row.amount);
      if (row.frequency === "MONTHLY") {
        const next = monthShift(d.slice(0, 7), 1);
        d =
          next +
          "-" +
          String(
            Math.min(Number(row.anchor.slice(-2)), monthDays(next)),
          ).padStart(2, "0");
      } else {
        const next = new Date(d + "T12:00:00");
        next.setDate(next.getDate() + (row.frequency === "DAILY" ? 1 : 7));
        d = day(next);
      }
    }
  }
  return sum;
}
export function dailyAllowance(income, cap, spent, reserved, today) {
  if (!income && !cap) return null;
  const available = income && cap ? Math.min(income, cap) : income || cap;
  return Math.max(
    0,
    Math.floor(
      (available - spent - reserved) /
        (monthDays(today.slice(0, 7)) - Number(today.slice(-2)) + 1),
    ),
  );
}
const headings = [
  "date",
  "currency",
  "amount",
  "category",
  "merchant",
  "description",
];
function cell(text) {
  const s = String(text ?? "");
  return (
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
  );
}
export function csv(rows) {
  return [
    headings.join(","),
    ...rows.map((r) =>
      [
        r.expenseDate,
        r.currency,
        Number(r.amount).toFixed(2),
        r.category.name,
        r.merchant,
        r.description,
      ]
        .map(cell)
        .join(","),
    ),
  ].join("\r\n");
}
export function parseCSV(text, categories) {
  const rows = [];
  let field = "",
    row = [],
    quoted = false;
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n") + "\n";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(field.trim());
      field = "";
      if (c === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else field += c;
  }
  if (
    quoted ||
    rows.shift()?.join(",") !== headings.join(",") ||
    !rows.length ||
    rows.length > 500
  )
    throw Error("Use the exported CSV format with 1–500 expenses.");
  return rows.map((fields, i) => {
    const [expenseDate, currency, amount, name, merchant, description] = fields;
    const categoryId = categories.find((c) => c.name === name)?.id;
    const d = new Date(expenseDate + "T12:00:00");
    if (
      fields.length !== 6 ||
      !categoryId ||
      !currencies.includes(currency) ||
      !/^\d{1,10}(\.\d{1,2})?$/.test(amount) ||
      !cents(amount) ||
      day(d) !== expenseDate ||
      expenseDate > day() ||
      merchant.length > 100 ||
      description.length > 255
    )
      throw Error(
        "Check date, currency, amount and category on row " + (i + 2) + ".",
      );
    return {
      expenseDate,
      currency,
      amount,
      category: { categoryId },
      merchant,
      description,
    };
  });
}
