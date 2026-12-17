import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { Currency } from "../components/Tools";
import { expenseRecordService as service, goalsService } from "../services/api";
import {
  money,
  cents,
  total,
  day,
  isoWeek,
  monthShift,
  monthDays,
} from "../services/finance";

export default function Reports() {
  const { currency } = useOutletContext();
  const today = day(),
    [wy, wn] = isoWeek(today);
  const [period, choose] = useState("Monthly"),
    [month, setMonth] = useState(today.slice(0, 7)),
    [year, setYear] = useState(+today.slice(0, 4)),
    [week, setWeek] = useState(wy + "-W" + String(wn).padStart(2, "0"));
  const [budgets, setBudgets] = useState([]);
  const [rows, setRows] = useState(null),
    [error, fail] = useState(""),
    [version, reload] = useState(0);
  useEffect(() => {
    let live = true;
    fail("");
    setRows(null);
    goalsService
      .listProgress()
      .then((goals) => {
        if (live) setBudgets(goals);
      })
      .catch(() => {
        if (live) setBudgets([]);
      });
    service
      .getAllRecords()
      .then((data) => {
        if (live) setRows(data);
      })
      .catch(() => {
        if (live) fail("Unable to load expenses.");
      });
    return () => {
      live = false;
    };
  }, [version]);
  const monthly = period === "Monthly";
  const label = monthly ? month : period === "Weekly" ? week : year;
  const fmt = (n) => money(n, currency);
  const entries = (rows || []).filter((r) => r.currency === currency);
  const selected = entries.filter((r) => {
    const d = r.expenseDate;
    if (monthly) return d.startsWith(month);
    if (period === "Yearly") return d.startsWith(String(year));
    const [y, w] = isoWeek(d);
    return y === +week.slice(0, 4) && w === +week.slice(-2);
  });
  const previous = total(
    entries.filter((r) => r.expenseDate.startsWith(monthShift(month, -1))),
  );
  const sum = total(selected);
  const groups = new Map();
  for (const r of selected)
    groups.set(
      r.category.name,
      (groups.get(r.category.name) || 0) + cents(r.amount),
    );
  const lines = Array.from(groups).sort((a, b) => b[1] - a[1]);
  const limit = budgets
    .filter(
      (g) =>
        g.currency === currency &&
        g.period === "MONTHLY" &&
        g.startDate.slice(0, 7) === month &&
        g.startDate <= today &&
        g.endDate >= today,
    )
    .reduce((n, g) => n + cents(g.targetAmount), 0);
  const delta = sum - previous;
  const recap =
    delta === 0
      ? "Same spending as last month"
      : fmt(Math.abs(delta)) +
        (delta > 0 ? " more" : " less") +
        " than " +
        monthShift(month, -1);
  const largest = selected.reduce(
    (max, r) => (!max || +r.amount > +max.amount ? r : max),
    null,
  );
  async function download() {
    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();
      pdf.setFont("courier", "bold");
      pdf.setFontSize(19);
      pdf.text("SPENDWISE", 20, 24);
      pdf.setFontSize(12);
      pdf.text(period + " statement / " + label + " / " + currency, 20, 36);
      let y = 51;
      for (const [name, n] of [...lines, ["TOTAL", sum]]) {
        if (y > 265) {
          pdf.addPage();
          y = 22;
        }
        const parts = pdf.splitTextToSize(name, 100);
        pdf.text(parts, 20, y);
        pdf.text(currency + " " + (n / 100).toFixed(2), 190, y, {
          align: "right",
        });
        y += Math.max(10, parts.length * 6);
      }
      if (monthly && limit > 0) {
        if (y > 265) {
          pdf.addPage();
          y = 22;
        }
        pdf.text("Budget remaining", 20, y);
        pdf.text(currency + " " + ((limit - sum) / 100).toFixed(2), 190, y, {
          align: "right",
        });
      }
      pdf.save("SpendWise-" + label + "-" + currency + ".pdf");
    } catch {
      fail("Could not create the PDF. Please retry.");
    }
  }
  return (
    <div className="book">
      <div className="line">
        <h1>{period} statement</h1>
        <Currency />
      </div>
      <div className="period-tabs">
        {["Weekly", "Monthly", "Yearly"].map((p) => (
          <button key={p} aria-pressed={p === period} onClick={() => choose(p)}>
            {p}
          </button>
        ))}
      </div>
      <section className="stub">
        <div className="line">
          {monthly ? (
            <input
              aria-label="Month"
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
              }}
            />
          ) : period === "Weekly" ? (
            <input
              type="week"
              aria-label="ISO week"
              value={week}
              onChange={(e) => {
                if (e.target.value) setWeek(e.target.value);
              }}
            />
          ) : (
            <select
              aria-label="Year"
              value={year}
              onChange={(e) => setYear(+e.target.value)}
            >
              {[
                ...new Set([
                  year,
                  ...Array.from(
                    { length: 6 },
                    (_, i) => +today.slice(0, 4) - i,
                  ),
                  ...entries.map((r) => +r.expenseDate.slice(0, 4)),
                ]),
              ]
                .sort((a, b) => b - a)
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </select>
          )}
          <button className="under" onClick={() => reload(version + 1)}>
            Refresh
          </button>
          <button
            className="ink"
            disabled={!selected.length}
            onClick={download}
          >
            Export PDF
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!rows && !error ? (
          <p>Loading statement…</p>
        ) : (
          rows && (
            <>
              <small>
                SPENDWISE · {label} · {currency} · {selected.length}{" "}
                {selected.length === 1 ? "expense" : "expenses"}
              </small>
              <h1>{fmt(sum)}</h1>
              {monthly && (
                <>
                  <p>{recap}</p>
                  {limit > 0 && (
                    <p>
                      {fmt(Math.abs(limit - sum))}{" "}
                      {sum > limit ? "over your budget" : "left in your budget"}
                    </p>
                  )}
                </>
              )}
              {!lines.length && (
                <p>No expenses for this period in {currency}.</p>
              )}
              {lines.map(([name, n]) => (
                <div key={name} className="ticket">
                  <div className="line">
                    <strong>{name}</strong>
                    <b>{fmt(n)}</b>
                  </div>
                  <progress aria-label={name} max={sum} value={n} />
                </div>
              ))}
              {largest && (
                <p>
                  Largest purchase ·{" "}
                  {largest.merchant ||
                    largest.description ||
                    largest.category.name}{" "}
                  · {fmt(cents(largest.amount))}
                </p>
              )}
              {monthly && (
                <>
                  <h2>Spending calendar</h2>
                  <small>
                    Dots mark past days with no recorded spending in {currency}.
                  </small>
                  <div className="calendar">
                    {["M", "T", "W", "T", "F", "S", "S"].map((n, i) => (
                      <b key={i}>{n}</b>
                    ))}
                    {Array.from({ length: monthDays(month) }, (_, i) => {
                      const date = month + "-" + String(i + 1).padStart(2, "0"),
                        spent = total(
                          selected.filter((r) => r.expenseDate === date),
                        );
                      return (
                        <div
                          key={date}
                          style={
                            !i
                              ? {
                                  gridColumnStart:
                                    new Date(date + "T12:00:00").getDay() || 7,
                                }
                              : undefined
                          }
                          className={spent ? "spent" : ""}
                          title={date + " · " + fmt(spent)}
                        >
                          {i + 1}
                          <small>
                            {spent
                              ? (spent / 100).toFixed(2)
                              : date < today
                                ? "●"
                                : ""}
                          </small>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )
        )}
      </section>
    </div>
  );
}
