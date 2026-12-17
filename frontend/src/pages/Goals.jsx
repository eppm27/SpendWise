import { useState, useEffect } from "react";
import { useOutletContext, useSearchParams, Link } from "react-router-dom";
import { Categories, Currency, Sheet } from "../components/Tools";
import { day, cents, money, currencies } from "../services/finance";
import api, { goalsService } from "../services/api";
const blank = {
  goalName: "",
  categoryId: "",
  targetAmount: "",
  period: "MONTHLY",
  rollover: true,
};
export default function Goals() {
  const { currency, setCurrency, prefs, save } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState(null),
    [cats, setCats] = useState([]),
    [draft, edit] = useState(null),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  const patch = (change) => edit({ ...draft, ...change });
  async function load() {
    try {
      const [goals, list] = await Promise.all([
        goalsService.listProgress(),
        api.get("/api/wallet/categories"),
      ]);
      setCats(list.data);
      setItems(goals);
    } catch {
      setItems(null);
      fail("Could not load goals. Reload to retry.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (!items || !params.has("edit")) return;
    const choice = params.get("edit");
    const matches = items.filter(
      (g) =>
        g.currency === currency &&
        g.period === "MONTHLY" &&
        (!choice || g.categoryName === choice),
    );
    if (matches.length === 1) edit(matches[0]);
    else if (!matches.length)
      edit({
        ...blank,
        currency,
        categoryId: cats.find((c) => c.name === choice)?.id || "",
      });
    setParams({}, { replace: true });
  }, [items, params, setParams, currency, cats]);
  if (!items) return <div role="status">{error || "Loading budgets…"}</div>;
  const list = items.filter((g) => g.currency === currency);
  const order = prefs.order || [];
  const sorted = [...list].sort(
    (a, b) =>
      (order.indexOf(a.categoryName) + 1 || 999) -
      (order.indexOf(b.categoryName) + 1 || 999),
  );
  const names = [...new Set(sorted.map((g) => g.categoryName))];
  const today = day();
  const active = list.filter(
    (g) => g.startDate <= today && g.endDate >= today && g.period === "MONTHLY",
  );
  async function change(run) {
    lock(true);
    fail("");
    try {
      await run();
      edit(null);
      await load();
    } catch {
      fail(
        "Unable to save. Check for a duplicate category and period, then retry.",
      );
    } finally {
      lock(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    const data = {
      ...draft,
      categoryId: Number(draft.categoryId || cats[0].id),
    };
    if (
      !draft.goalId &&
      items.some(
        (g) => g.categoryId === data.categoryId && g.period === data.period,
      )
    ) {
      fail(
        "This category already has a goal for that period. Edit the existing goal in its currency.",
      );
      return;
    }
    change(async () => {
      if (draft.goalId) await api.put("/api/goals/" + draft.goalId, data);
      else await goalsService.createGoal(data);
      setCurrency(data.currency);
    });
  }
  const fmt = (n) => money(cents(n), currency);
  return (
    <div className="book">
      <div className="line">
        <h1>Spending goals</h1>
        <Currency />
        <button
          className="ink"
          onClick={() => {
            fail("");
            edit({ ...blank, currency });
          }}
        >
          + Add goal
        </button>
      </div>
      <div className="ledger-summary">
        {[
          ["Monthly limits", "targetAmount"],
          ["Spent in monthly pockets", "spentAmount"],
        ].map(([label, key]) => (
          <div key={key}>
            {label}
            <h2>
              {money(
                active.reduce((n, g) => n + cents(g[key]), 0),
                currency,
              )}
            </h2>
          </div>
        ))}
      </div>
      <p>
        Weekly and yearly limits are tracked separately. The wallet counts all
        spending, including purchases outside your pockets.
      </p>
      {error && !draft && <p role="alert">{error}</p>}
      {!list.length && (
        <section className="stub">
          Choose a currency, then add your first monthly pocket.{" "}
          <Link className="under" to="/expense">
            View expenses
          </Link>
        </section>
      )}
      <div className="pair">
        {sorted.map((g) => (
          <section
            className="stub pocket"
            key={g.goalId}
            style={{
              borderTopColor: prefs.tints?.[g.categoryName] || "#cac2ff",
            }}
          >
            <small>
              {g.period} · {g.startDate} – {g.endDate}
            </small>
            <h2>{g.goalName || g.categoryName}</h2>
            <p>
              {g.categoryName} · {fmt(g.spentAmount)} of {fmt(g.targetAmount)}
            </p>
            <progress max="100" value={Math.min(100, g.progressPercent)} />
            <p>
              {g.endDate < day()
                ? "Ended · edit to renew"
                : g.startDate > day()
                  ? "Starts next period"
                  : g.progressPercent >= 100
                    ? "Limit reached"
                    : g.progressPercent >= 80
                      ? "Approaching limit"
                      : fmt(g.remainingAmount) + " left"}{" "}
              · {Math.round(g.progressPercent)}% used
            </p>
            <div className="line">
              <button
                className="under"
                onClick={() => {
                  fail("");
                  edit(g);
                }}
              >
                Edit goal
              </button>
              <button
                disabled={busy}
                className="under"
                onClick={() =>
                  confirm("Delete this goal? Expenses will be kept.") &&
                  change(() => api.delete("/api/goals/" + g.goalId))
                }
              >
                Delete goal
              </button>
              <select
                aria-label={"Pocket symbol for " + g.categoryName}
                value={prefs.icons?.[g.categoryName] || ""}
                onChange={(e) =>
                  save({
                    icons: { ...prefs.icons, [g.categoryName]: e.target.value },
                  })
                }
              >
                <option value="">Auto icon</option>
                {["★", "♥", "✈", "✚", "◆", "☀", "♫", "✿"].map((icon) => (
                  <option key={icon}>{icon}</option>
                ))}
              </select>
              <input
                aria-label={"Pocket colour for " + g.categoryName}
                type="color"
                value={prefs.tints?.[g.categoryName] || "#cac2ff"}
                onChange={(e) =>
                  save({
                    tints: { ...prefs.tints, [g.categoryName]: e.target.value },
                  })
                }
              />
              {names.indexOf(g.categoryName) > 0 && (
                <button
                  className="under"
                  onClick={() =>
                    save({
                      order: [
                        g.categoryName,
                        ...new Set(
                          [...names, ...order].filter(
                            (n) => n !== g.categoryName,
                          ),
                        ),
                      ],
                    })
                  }
                >
                  Move first
                </button>
              )}
            </div>
          </section>
        ))}
      </div>
      {draft && (
        <Sheet
          title={draft.goalId ? "Edit goal" : "New spending goal"}
          close={() => {
            fail("");
            edit(null);
          }}
        >
          <form id="goal" onSubmit={submit}>
            <label>
              Pocket name
              <input
                maxLength={80}
                placeholder="e.g. Lunch money"
                value={draft.goalName || ""}
                onChange={(e) => patch({ goalName: e.target.value })}
              />
            </label>
            <label>
              Category
              <select
                required
                disabled={!!draft.goalId}
                value={draft.categoryId || cats[0]?.id || ""}
                onChange={(e) => patch({ categoryId: e.target.value })}
              >
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="pair">
              <label>
                Limit
                <input
                  required
                  placeholder="0.00"
                  type="number"
                  min="1"
                  step=".01"
                  value={draft.targetAmount}
                  onChange={(e) => patch({ targetAmount: e.target.value })}
                />
              </label>
              <label>
                Currency
                <select
                  value={draft.currency}
                  onChange={(e) => patch({ currency: e.target.value })}
                >
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Period
              <select
                disabled={!!draft.goalId}
                value={draft.period}
                onChange={(e) => patch({ period: e.target.value })}
              >
                {["WEEKLY", "MONTHLY", "YEARLY"].map((period) => (
                  <option key={period}>{period}</option>
                ))}
              </select>
            </label>
            {!draft.goalId && (
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.startNextPeriod}
                  onChange={(e) => patch({ startNextPeriod: e.target.checked })}
                />{" "}
                Start next period
              </label>
            )}
            {draft.period === "MONTHLY" && (
              <label>
                <input
                  type="checkbox"
                  checked={draft.rollover}
                  onChange={(e) => patch({ rollover: e.target.checked })}
                />{" "}
                Renew this limit each month
              </label>
            )}
            {error && <p role="alert">{error}</p>}
          </form>
          {!draft.goalId && (
            <Categories
              items={cats}
              select={(categoryId) => patch({ categoryId })}
              refresh={setCats}
            />
          )}
          <button form="goal" className="ink" disabled={busy}>
            Save goal
          </button>
        </Sheet>
      )}
    </div>
  );
}
