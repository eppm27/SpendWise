import test from "node:test";
import assert from "node:assert/strict";
import { compareWeeks } from "./src/services/compareWeeks.js";
import { sampleLedger } from "./src/services/sampleLedger.js";

test("equal totals including empty weeks and rounding noise are unchanged", () => {
  for (const [a, b] of [
    [0, 0],
    [5, 5],
    [0.1 + 0.2, 0.3],
  ]) {
    assert.equal(compareWeeks(a, b).caption, "Same as previous week");
  }
});

test("new spending and decreases have distinct comparisons", () => {
  assert.equal(compareWeeks(3, 0).label, "New activity");
  assert.equal(compareWeeks(75, 100).label, "25.0%");
  assert.equal(compareWeeks(75, 100).symbol, "↓");
});

test("a sample purchase affects only this month's groceries and is reversible", () => {
  const today = new Date(2026, 0, 1);
  const original = sampleLedger(today);
  const updated = sampleLedger(today, 25);
  assert.equal(original.records[1].expenseDate, "2025-12-31");
  assert.equal(updated.goals[0].spentAmount, 89);
  assert.deepEqual(updated.goals.slice(1), original.goals.slice(1));
  assert.deepEqual(updated.records.slice(1), original.records);
  assert.deepEqual(sampleLedger(today), original);
});

test("the sample covers leap days in local time", () => {
  const sample = sampleLedger(new Date(2024, 1, 29));
  assert.equal(sample.goals[0].endDate, "2024-02-29");
  assert.equal(new Set(sample.records.map((r) => r.expenseDate)).size, 184);
});
import {
  demoRecords,
  sampleLimits,
  monthlyLedger,
  summarize,
} from "./src/services/wallet.js";

test("the receipt reconciles to the sample wallet in cents", () => {
  const rows = demoRecords(new Date(2026, 0, 1));
  assert.ok(rows.every((r) => r.day === 1));
  assert.equal(summarize(rows, sampleLimits).remaining, 75200);
  assert.equal(summarize(rows, sampleLimits, "Food").spent, 14650);
  assert.equal(summarize(rows, { Food: 5000 }, "Food").remaining, -9650);
});

test("only current monthly AUD goals and matching currency records affect a wallet", () => {
  const row = {
    date: "2026-12-01",
    category: "Food",
    currency: "AUD",
    amount: 25.25,
  };
  const records = [
    row,
    { ...row, currency: "USD", amount: 40 },
    { ...row, date: "2026-11-30" },
  ];
  const goal = { categoryName: "Food", targetAmount: 100, period: "MONTHLY" };
  const goals = [
    goal,
    { ...goal, period: "WEEKLY", targetAmount: 5 },
    { ...goal, startDate: "2027-01-01", targetAmount: 20 },
  ];
  const aud = monthlyLedger(records, goals, "2026-12", "AUD");
  assert.equal(summarize(aud.entries, aud.limits).remaining, 7475);
  const usd = monthlyLedger(records, goals, "2026-12", "USD");
  assert.equal(summarize(usd.entries, usd.limits).remaining, null);
  assert.equal(summarize(usd.entries, usd.limits).spent, 4000);
});
