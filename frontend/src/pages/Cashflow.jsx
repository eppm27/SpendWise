import { useState, useEffect } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { Currency, Sheet } from "../components/Tools";
import {
  day,
  cents,
  total,
  money,
  planned,
  dailyAllowance,
} from "../services/finance";
import api from "../services/api";
export default function Cashflow({ embedded = false, spent = 0, cap = 0 }) {
  const { currency } = useOutletContext();
  const [data, setData] = useState(null),
    [error, fail] = useState(""),
    [adding, open] = useState(false),
    [busy, lock] = useState(false);
  async function load() {
    try {
      const [a, b] = await Promise.all(
        ["income", "schedules"].map((path) => api.get("/api/wallet/" + path)),
      );
      setData([a.data, b.data]);
    } catch {
      fail("Could not load income or schedules.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  if (!data) return <div role="status">{error || "Loading cash flow…"}</div>;
  const today = day(),
    month = today.slice(0, 7),
    fmt = (n) => money(n, currency);
  const [income, bills] = data.map((rows) =>
    rows.filter((r) => r.currency === currency),
  );
  const earned = total(income.filter((r) => r.date.startsWith(month)));
  const reserved = planned(bills, today);
  const daily = dailyAllowance(earned, cap, spent, reserved, today);
  async function change(request) {
    lock(true);
    fail("");
    try {
      await request();
      open(false);
      await load();
    } catch {
      fail("The change could not be saved. Please retry.");
    } finally {
      lock(false);
    }
  }
  function add(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    change(() => api.post("/api/wallet/income", { ...fields, currency }));
  }
  if (embedded)
    return (
      <section className="stub">
        <div className="line">
          <h2>Daily spending guide</h2>
          <Link className="under" to="/cashflow">
            Income & bills ↗
          </Link>
        </div>
        <div className="figures">
          <p>
            Income<b>{fmt(earned)}</b>
          </p>
          <p>
            Upcoming this month<b>{fmt(reserved)}</b>
          </p>
          <p>
            Available per day<b>{daily === null ? "—" : fmt(daily)}</b>
          </p>
        </div>
        <small>
          Estimate from the lower of recorded monthly income and budget when
          both exist, less spending and scheduled payments. Includes today.{" "}
          {daily === null && "Add income or a monthly limit to start."}
        </small>
      </section>
    );
  return (
    <div className="book">
      <div className="line">
        <h1>Income & bills</h1>
        <Currency />
        <button className="ink" onClick={() => open(true)}>
          Add income
        </button>
      </div>
      <div className="ledger-summary">
        <div>
          Income this month<h2>{fmt(earned)}</h2>
        </div>
        <div>
          Upcoming this month<h2>{fmt(reserved)}</h2>
        </div>
      </div>
      {error && !adding && <p role="alert">{error}</p>}
      <section className="stub">
        <h2>Subscriptions & recurring expenses</h2>
        <p>These entries repeat in SpendWise. No money is transferred.</p>
        {!bills.length && (
          <p>
            No recurring payments in {currency}.{" "}
            <Link className="under" to={"/expense?add=" + currency}>
              Add an expense
            </Link>
          </p>
        )}
        {bills.map((r) => (
          <article key={r.id} className="ticket line">
            <div>
              <strong>{r.merchant || r.description || r.category}</strong>
              <p>
                {r.frequency} · Next {r.next}
              </p>
            </div>
            <b>{fmt(cents(r.amount))}</b>
            <button
              className="under"
              disabled={busy}
              onClick={() =>
                confirm("Stop future entries and keep existing expenses?") &&
                change(() => api.delete("/api/wallet/schedules/" + r.id))
              }
            >
              Cancel schedule
            </button>
          </article>
        ))}
      </section>
      <section className="stub">
        <h2>Income history</h2>
        {!income.length && <p>No income recorded in {currency}.</p>}
        {income.map((r) => (
          <div className="ticket line" key={r.id}>
            <div>
              {r.source}
              <p>{r.date}</p>
            </div>
            <b>{fmt(cents(r.amount))}</b>
            <button
              disabled={busy}
              className="under"
              onClick={() =>
                confirm("Remove this income entry?") &&
                change(() => api.delete("/api/wallet/income/" + r.id))
              }
            >
              Remove
            </button>
          </div>
        ))}
      </section>
      {adding && (
        <Sheet title="Add income" close={() => open(false)}>
          <form onSubmit={add}>
            <label>
              Source
              <input
                name="source"
                required
                maxLength={80}
                pattern={".*\\S.*"}
              />
            </label>
            <label>
              Amount · {currency}
              <input
                type="number"
                name="amount"
                min=".01"
                step=".01"
                required
              />
            </label>
            <label>
              Date
              <input
                type="date"
                name="date"
                defaultValue={today}
                max={today}
                required
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="ink">
              Save income
            </button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
