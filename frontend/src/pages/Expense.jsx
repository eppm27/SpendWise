import { useEffect, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import api, { expenseRecordService as records } from "../services/api";
import {
  currencies,
  cents,
  csv,
  parseCSV,
  day,
  money,
  total,
} from "../services/finance";
import { Sheet, Categories } from "../components/Tools";

const empty = {
  q: "",
  category: "",
  code: "",
  min: "",
  max: "",
  from: "",
  to: "",
  repeat: false,
};
export default function Expense() {
  const { currency } = useOutletContext(),
    [params, setParams] = useSearchParams();
  const [rows, setRows] = useState(null),
    [categories, setCategories] = useState([]),
    [filters, filter] = useState(empty),
    [draft, edit] = useState(null),
    [error, fail] = useState(""),
    [notice, tell] = useState(""),
    [busy, lock] = useState(false),
    [preview, stage] = useState(null);
  const patch = (change) => edit((prev) => ({ ...prev, ...change }));
  const start = (code) => ({
    expenseDate: day(),
    currency: code,
    amount: "",
    merchant: "",
    description: "",
    isRecurring: false,
    frequency: "MONTHLY",
    categoryId: "",
  });
  async function load() {
    try {
      const [data, cats] = await Promise.all([
        records.getAllRecords(),
        api.get("/api/wallet/categories"),
      ]);
      setRows(data);
      setCategories(cats.data);
    } catch {
      setRows(null);
      fail("Unable to load your receipts. Reload to retry.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    const code = params.get("add");
    if (currencies.includes(code)) {
      edit(start(code));
      setParams({}, { replace: true });
    }
  }, [params, setParams]);
  async function change(task, message) {
    lock(true);
    fail("");
    tell("");
    try {
      await task();
      edit(null);
      stage(null);
      tell(message);
      await load();
    } catch {
      fail("Could not save changes. Check your entries and try again.");
    } finally {
      lock(false);
    }
  }
  function save(e) {
    e.preventDefault();
    const { categoryId, expenseId, frequency, ...body } = draft;
    const payload = {
      ...body,
      category: { categoryId: Number(categoryId || categories[0].id) },
    };
    if (
      current?.isRecurring &&
      !body.isRecurring &&
      !confirm("Stop all future payments and keep previous expenses?")
    )
      return;
    const freq = body.isRecurring ? frequency : null;
    change(
      () =>
        expenseId
          ? records.updateRecord(expenseId, payload, freq)
          : records.createRecord(payload, freq),
      "Expense saved.",
    );
  }
  async function file(e) {
    const input = e.target.files[0];
    e.target.value = "";
    if (!input) return;
    fail("");
    tell("");
    try {
      if (input.size > 1000000) throw Error("Choose a CSV under 1 MB.");
      stage(parseCSV(await input.text(), categories));
    } catch (err) {
      fail(err.message);
    }
  }
  if (!rows) return <div role="status">{error || "Loading receipts…"}</div>;
  const visible = rows
    .filter(
      (r) =>
        (!filters.code || r.currency === filters.code) &&
        (!filters.category || r.category.name === filters.category) &&
        (!filters.repeat || r.isRecurring) &&
        (!filters.min || Number(r.amount) >= Number(filters.min)) &&
        (!filters.max || Number(r.amount) <= Number(filters.max)) &&
        (!filters.from || r.expenseDate >= filters.from) &&
        (!filters.to || r.expenseDate <= filters.to) &&
        [r.category.name, r.description, r.merchant, r.frequency]
          .join(" ")
          .toLowerCase()
          .includes(filters.q.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        b.expenseDate.localeCompare(a.expenseDate) || b.expenseId - a.expenseId,
    );
  const bind = (k) => ({
    value: filters[k],
    onChange: (e) => filter({ ...filters, [k]: e.target.value }),
  });
  const field = (k) => ({
    value: draft[k],
    onChange: (e) => patch({ [k]: e.target.value }),
  });
  const current = rows.find((r) => r.expenseId === draft?.expenseId);
  return (
    <div className="book">
      <div className="line">
        <h1>Expenses</h1>
        <button
          className="ink"
          onClick={() => {
            fail("");
            edit(start(filters.code || currency));
          }}
        >
          + Add expense
        </button>
      </div>
      <div className="ledger-summary">
        {[...new Set(visible.map((r) => r.currency))].map((code) => (
          <div key={code}>
            <p className="uppercase text-xs">
              {Object.values(filters).some(Boolean) ? "Filtered" : "Total"}{" "}
              spending · {code}
            </p>
            <h2>
              {money(total(visible.filter((r) => r.currency === code)), code)}
            </h2>
          </div>
        ))}
      </div>
      <section className="stub">
        <div className="line">
          <h2>Transaction history</h2>
          <Link to="/cashflow" className="under">
            Upcoming payments ↗
          </Link>
        </div>
        <div className="line">
          <input
            type="search"
            aria-label="Search expenses"
            placeholder="Search expenses"
            {...bind("q")}
          />
          <select aria-label="Filter currency" {...bind("code")}>
            <option value="">All currencies</option>
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select aria-label="Filter category" {...bind("category")}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <details>
          <summary>More filters</summary>
          <div className="pair">
            {["from", "to", "min", "max"].map((k, i) => (
              <label key={k}>
                {["From", "To", "Minimum", "Maximum"][i]}
                <input
                  type={i < 2 ? "date" : "number"}
                  step={i < 2 ? 1 : ".01"}
                  {...bind(k)}
                />
              </label>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={filters.repeat}
              onChange={(e) => filter({ ...filters, repeat: e.target.checked })}
            />{" "}
            Recurring only
          </label>
        </details>
        {Object.values(filters).some(Boolean) && (
          <button className="under" onClick={() => filter(empty)}>
            Clear filters
          </button>
        )}
        {notice && <p role="status">{notice}</p>}
        {error && !draft && <p role="alert">{error}</p>}
        {!visible.length && (
          <p>
            {rows.length
              ? "No expenses match these filters."
              : "Add your first expense to start your history."}
          </p>
        )}
        {visible.map((r) => (
          <details key={r.expenseId} className="ticket">
            <summary>
              <span>
                {r.merchant || r.description || r.category.name}
                <small>
                  {r.category.name} · {r.expenseDate}{" "}
                  {r.isRecurring && " · " + r.frequency}
                </small>
              </span>
              <b>
                −{money(cents(r.amount), r.currency)} {r.currency}
              </b>
            </summary>
            <p>{r.description}</p>
            <div className="line">
              <button
                className="under"
                disabled={busy}
                onClick={() => {
                  fail("");
                  edit({
                    expenseId: r.expenseId,
                    categoryId: r.category.id,
                    expenseDate: r.expenseDate,
                    merchant: r.merchant || "",
                    description: r.description || "",
                    amount: r.amount,
                    currency: r.currency,
                    isRecurring: r.isRecurring,
                    frequency: r.frequency || "MONTHLY",
                    updateSeries: false,
                  });
                }}
              >
                Edit
              </button>
              <button
                className="under"
                disabled={busy}
                onClick={() =>
                  confirm(
                    r.isRecurring
                      ? "Delete only this payment? Future payments will continue."
                      : "Delete this expense permanently?",
                  ) &&
                  change(
                    () => records.deleteRecord(r.expenseId, false),
                    "Expense deleted.",
                  )
                }
              >
                {r.isRecurring ? "Delete this payment only" : "Delete"}
              </button>
              {r.isRecurring && (
                <button
                  className="under"
                  disabled={busy}
                  onClick={() =>
                    confirm(
                      "Delete this expense and stop all future payments? Earlier expenses will remain.",
                    ) &&
                    change(
                      () => records.deleteRecord(r.expenseId, true),
                      "Expense deleted and schedule cancelled.",
                    )
                  }
                >
                  Delete & stop repeating
                </button>
              )}
            </div>
          </details>
        ))}
        <details>
          <summary>Import or export CSV</summary>
          <p>
            Export the visible rows or download the header as a template. Import
            adds one-off expenses. Existing rows are kept. Use categories
            already in your wallet.
          </p>
          <div className="line">
            <button
              className="under"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([csv(visible)], { type: "text/csv" }),
                );
                a.download = "spendwise.csv";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              Export CSV
            </button>
            <input
              aria-label="Import CSV"
              type="file"
              accept=".csv"
              onChange={file}
            />
          </div>
          {preview && (
            <div>
              <p>
                Add {preview.length} entries? Existing matches will be
                duplicated.
              </p>
              {preview.slice(0, 4).map((r, i) => (
                <p key={i}>
                  {r.expenseDate} · {r.merchant} · {r.currency} {r.amount}
                </p>
              ))}
              <button
                className="ink"
                disabled={busy}
                onClick={() =>
                  change(
                    () => api.post("/api/wallet/import", preview),
                    "Import complete.",
                  )
                }
              >
                Confirm import
              </button>{" "}
              <button onClick={() => stage(null)}>Cancel</button>
            </div>
          )}
        </details>
      </section>
      {draft && (
        <Sheet
          title={current ? "Edit expense" : "Add expense"}
          close={() => {
            edit(null);
            fail("");
          }}
        >
          <form id="expense" onSubmit={save}>
            <div className="pair">
              <label>
                Amount
                <input
                  required
                  type="number"
                  min=".01"
                  max="9999999999.99"
                  step=".01"
                  placeholder="0.00"
                  {...field("amount")}
                />
              </label>
              <label>
                Currency
                <select {...field("currency")}>
                  {currencies.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Merchant
              <input
                maxLength={100}
                placeholder="Where did you spend?"
                {...field("merchant")}
              />
            </label>
            <div className="pair">
              <label>
                Category
                <select
                  required
                  value={draft.categoryId || categories[0]?.id || ""}
                  onChange={(e) => patch({ categoryId: e.target.value })}
                >
                  {categories.map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input
                  required
                  type="date"
                  min="1900-01-01"
                  max={day()}
                  {...field("expenseDate")}
                />
              </label>
            </div>
            <label>
              Description
              <input
                maxLength={255}
                placeholder="Enter description"
                {...field("description")}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={draft.isRecurring}
                onChange={(e) => patch({ isRecurring: e.target.checked })}
              />{" "}
              Recurring expense
            </label>
            {current?.isRecurring &&
              (!draft.isRecurring ? (
                <p>Saving will cancel future payments and keep past entries.</p>
              ) : (
                <label>
                  Apply changes to
                  <select
                    value={draft.updateSeries ? "series" : "one"}
                    onChange={(e) =>
                      patch({
                        updateSeries: e.target.value === "series",
                        frequency: current.frequency,
                      })
                    }
                  >
                    <option value="one">This payment only</option>
                    <option value="series">This and future payments</option>
                  </select>
                </label>
              ))}
            {draft.isRecurring && (
              <label>
                Frequency
                <select
                  disabled={current?.isRecurring && !draft.updateSeries}
                  {...field("frequency")}
                >
                  {["DAILY", "WEEKLY", "MONTHLY"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            )}
            {error && <p role="alert">{error}</p>}
          </form>
          <Categories
            items={categories}
            select={(categoryId) => patch({ categoryId })}
            refresh={setCategories}
          />
          <button
            className="ink"
            form="expense"
            disabled={busy || !categories.length}
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </Sheet>
      )}
    </div>
  );
}
