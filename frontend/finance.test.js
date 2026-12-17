import { test } from "node:test";
import assert from "node:assert/strict";
import {
  csv,
  parseCSV,
  isoWeek,
  day,
  planned,
  dailyAllowance,
  total,
} from "./src/services/finance.js";
import { monthlyLedger, summarize } from "./src/services/wallet.js";

test("local dates and ISO week boundaries", () => {
  assert.equal(day(new Date(2026, 0, 1, 0, 1)), "2026-01-01");
  assert.deepEqual(isoWeek("2021-01-01"), [2020, 53]);
  assert.deepEqual(isoWeek("2024-12-30"), [2025, 1]);
});
test("independent budgets and spending in cents", () => {
  const records = ["AUD", "USD"].map((currency, i) => ({
    currency,
    category: "Food",
    amount: [12.5, 30][i],
    date: "2026-01-02",
  }));
  const goals = records.map((r) => ({
    categoryName: r.category,
    currency: r.currency,
    targetAmount: 100,
    period: "MONTHLY",
  }));
  for (const [code, expected] of [
    ["AUD", 8750],
    ["USD", 7000],
  ]) {
    const { entries, limits } = monthlyLedger(records, goals, "2026-01", code);
    assert.equal(summarize(entries, limits).remaining, expected);
  }
  assert.equal(total([{ amount: "0.1" }, { amount: "0.2" }]), 30);
});
test("all remaining recurring entries count once within their date range", () => {
  const bill = {
    amount: 2,
    next: "2024-02-22",
    anchor: "2024-02-01",
    frequency: "WEEKLY",
  };
  assert.equal(planned([bill], "2024-02-20"), 400);
  assert.equal(planned([{ ...bill, end: "2024-02-28" }], "2024-02-20"), 200);
  assert.equal(planned([{ ...bill, frequency: "DAILY" }], "2024-02-20"), 1600);
  assert.equal(planned([{ ...bill, frequency: "MONTHLY" }], "2024-02-20"), 200);
});
test("daily guide uses lower limit, floors cents and never goes negative", () => {
  assert.equal(dailyAllowance(0, 0, 0, 0, "2026-01-01"), null);
  assert.equal(dailyAllowance(14000, 10000, 400, 500, "2026-01-29"), 3033);
  assert.equal(dailyAllowance(10000, 0, 9000, 2000, "2026-01-31"), 0);
});
test("CSV preserves quoted names, newlines and amounts and rejects invalid rows", () => {
  const row = {
    expenseDate: "2024-03-01",
    currency: "AUD",
    amount: 12.5,
    category: { name: "Food" },
    merchant: 'Shop, "West"',
    description: "line\ntwo",
  };
  const cats = [{ id: 2, name: "Food" }],
    file = csv([row]);
  const [result] = parseCSV(file, cats);
  assert.equal(result.merchant, row.merchant);
  assert.equal(result.description, row.description);
  assert.equal(result.category.categoryId, 2);
  assert.equal(result.amount, "12.50");
  for (const bad of ["0", "-1", "2.123", "NaN"])
    assert.throws(() => parseCSV(file.replace("12.50", bad), cats));
  assert.throws(() => parseCSV(file, []));
  assert.throws(() => parseCSV(file.replace("2024-03-01", "2024-02-30"), cats));
});
