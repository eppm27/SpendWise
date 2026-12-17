import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiPlus,
  FiHome,
  FiCoffee,
  FiShoppingBag,
  FiRotateCcw,
  FiX,
  FiArrowUpRight,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { demoRecords, sampleLimits, summarize } from "../services/wallet";
import "./wallet.css";

const colors = ["#ff916a", "#cac2ff", "#d9ec8e", "#ffc980", "#9ddded"];
const pad = (n) => String(n).padStart(2, "0");

export default function Wallet({
  today,
  ledger,
  currency = "USD",
  currencies,
  onCurrency,
  prefs = {},
}) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const demo = !ledger;
  const [sample, setSample] = useState(() => ({
    entries: demoRecords(today),
    limits: sampleLimits,
  }));
  const { entries, limits } = ledger ?? sample;
  function tint(name, index) {
    const background = prefs.tints?.[name] || colors[index % colors.length];
    const [r, g, b] = background
      .slice(1)
      .match(/../g)
      .map((v) => parseInt(v, 16));
    return {
      background,
      color: r * 0.299 + g * 0.587 + b * 0.114 < 138 ? "#fff" : "#20201d",
    };
  }
  const names = [
    ...new Set([...Object.keys(limits), ...entries.map((r) => r.category)]),
  ];
  const order = prefs.order || [];
  names.sort(
    (a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999),
  );
  const [choice, choose] = useState(null);
  const [closed, setClosed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [revision, print] = useState(0);
  const dialog = useRef(null);
  const receipt = useRef(null);
  const { items, spent, cap, remaining } = summarize(entries, limits, choice);
  const money = (n) =>
    (Math.abs(n) / 100).toLocaleString("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    });
  const month = today.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const [whole, fraction] = money(remaining ?? spent).split(".");
  const toggle = () => {
    setClosed(!closed);
    choose(null);
  };
  function open(edit) {
    if (!demo)
      return navigate(
        edit
          ? "/goals?edit=" + encodeURIComponent(choice || "")
          : "/expense?add=" + currency,
      );
    setEditing(edit);
    dialog.current.showModal();
  }
  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const cents = (key) => Math.round(Number(form.get(key)) * 100);
    if (editing) {
      setSample({
        ...sample,
        limits: Object.fromEntries(names.map((n) => [n, cents(n)])),
      });
    } else {
      const category = form.get("category");
      const row = {
        category,
        name: form.get("merchant").trim(),
        day: today.getDate(),
        cents: cents("amount"),
      };
      setSample({ ...sample, entries: [row, ...entries] });
      if (choice) choose(category);
    }
    dialog.current.close();
    print((n) => n + 1);
    if (!editing && window.matchMedia("(max-width:775px)").matches)
      receipt.current.scrollIntoView();
  }
  return (
    <div className="pocket-ledger">
      {demo && (
        <header>
          <div className="sw-brand">
            <div className="sw-logo">
              <b />
              <b />
              <b />
            </div>
            SpendWise
          </div>
          {demo && <span className="sw-label sw-status">Sample wallet</span>}
          <div className="sw-actions">
            {isAuthenticated ? (
              <Link to="/dashboard">My dashboard</Link>
            ) : (
              <>
                <Link to="/login">Log in</Link>
                <Link to="/signup">Sign up</Link>
              </>
            )}
            <button className="sw-pill" onClick={() => open(false)}>
              <FiPlus />
              Add expense
            </button>
          </div>
        </header>
      )}
      <main>
        <section className={closed ? "sw-closed" : ""}>
          <div className="sw-row">
            <h1>{month}</h1>
            <button className="sw-edit" onClick={() => open(true)}>
              Edit budget <FiArrowUpRight />
            </button>
          </div>
          {!demo && (
            <div className="sw-actions">
              {currencies.map((c) => (
                <button
                  key={c}
                  aria-pressed={currency === c}
                  className="ledger-currency"
                  onClick={() => onCurrency(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          <div className="sw-wallet">
            <div className="sw-tabs" aria-hidden={closed}>
              {[null, ...names].map((name, j) => (
                <button
                  key={name ?? "all"}
                  className="sw-tab"
                  style={j ? tint(name, j - 1) : {}}
                  disabled={closed}
                  aria-pressed={choice === name}
                  onClick={() => choose(name)}
                >
                  {name ?? "All"}
                </button>
              ))}
            </div>
            <div className="sw-face">
              <div className="sw-label">
                {choice && choice + " · "}
                {!cap
                  ? "Spent this month"
                  : remaining < 0
                    ? "Over budget"
                    : "Left to spend"}
              </div>
              <div
                className="sw-sum"
                aria-live="polite"
                style={
                  Math.abs(remaining ?? spent) >= 1000000
                    ? { fontSize: 34 }
                    : undefined
                }
              >
                {whole}
                <span>.{fraction}</span>
              </div>
              <button
                className="sw-strap"
                aria-label="Toggle wallet"
                aria-expanded={!closed}
                onClick={toggle}
              >
                <span className="sw-snap" />
              </button>
              {cap ? (
                <>
                  <div className="sw-track">
                    <div
                      className="sw-fill"
                      style={{
                        width: Math.min(100, (spent * 100) / cap) + "%",
                        background: remaining < 0 ? "#ff9566" : "white",
                      }}
                    />
                  </div>
                  <div className="sw-row sw-stats">
                    <span>{money(spent)} spent</span>
                    <span>{money(cap)} limit</span>
                  </div>
                </>
              ) : (
                <p>No monthly limit set · {currency}</p>
              )}
              <div className="sw-row">
                <button
                  className="sw-fold"
                  aria-expanded={!closed}
                  onClick={toggle}
                >
                  {closed ? (
                    <>
                      Open wallet <FiChevronDown />
                    </>
                  ) : (
                    <>
                      Fold wallet <FiChevronUp />
                    </>
                  )}
                </button>
                <div className="sw-serial">SpendWise</div>
              </div>
            </div>
          </div>
          <div className="sw-pockets">
            <div className="sw-row">
              <h2>Budget pockets</h2>
              <small>{demo ? "Remaining" : currency}</small>
            </div>
            <div className="sw-cats">
              {names.map((name, j) => {
                const summary = summarize(entries, limits, name);
                const Icon = /food|dining/i.test(name)
                  ? FiCoffee
                  : /essentials|utilities/i.test(name)
                    ? FiHome
                    : FiShoppingBag;
                return (
                  <button
                    key={name}
                    aria-pressed={choice === name}
                    onClick={() => choose(choice === name ? null : name)}
                  >
                    <span className="sw-chip" style={tint(name, j)}>
                      {prefs.icons?.[name] || <Icon />}
                    </span>
                    {name}
                    <b>
                      {summary.remaining < 0 ? "−" : ""}
                      {money(summary.remaining ?? summary.spent)}
                    </b>
                    <small>
                      {summary.cap
                        ? Math.round((summary.spent * 100) / summary.cap) +
                          "% used"
                        : "spent"}
                    </small>
                  </button>
                );
              })}
            </div>
            {!names.length && <p>No expenses or budgets this month.</p>}
          </div>
        </section>
        <aside ref={receipt}>
          <div className="sw-slot">
            <div />
          </div>
          <div className="sw-paper sw-printing" key={revision + ":" + choice}>
            <div className="sw-center sw-ticket">SPENDWISE</div>
            <p className="sw-center">
              {demo ? "SAMPLE" : "MONTHLY"} RECEIPT · {currency}
            </p>
            <div className="sw-line" />
            <div className="sw-row sw-label">
              <b>{choice ?? "All expenses"}</b>
              <span>
                {today.toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="sw-line" />
            <div className="sw-items">
              {items.map((r, j) => (
                <div className="sw-item" key={j}>
                  <small>
                    {pad(today.getMonth() + 1)}/{pad(r.day)}
                  </small>
                  <span>{r.name}</span>
                  <b>{money(r.cents)}</b>
                </div>
              ))}
              {!items.length && <p>No expenses yet</p>}
            </div>
            <div className="sw-line" />
            <div className="sw-row sw-total">
              <span>TOTAL</span>
              <span>{money(spent)}</span>
            </div>
            <div className="sw-stamp">
              {!cap ? "NO LIMIT" : remaining < 0 ? "OVER BUDGET" : "ON BUDGET"}
            </div>
            <div className="sw-barcode" />
            <p className="sw-center">
              SW · {pad(today.getMonth() + 1)}
              {String(today.getFullYear()).slice(-2)} ·{" "}
              {String(items.length).padStart(3, "0")}{" "}
              {items.length === 1 ? "ITEM" : "ITEMS"}
            </p>
          </div>
          {demo && (
            <button
              className="sw-reset"
              onClick={() => {
                setSample({
                  entries: demoRecords(today),
                  limits: sampleLimits,
                });
                choose(null);
                setClosed(false);
                print((n) => n + 1);
              }}
            >
              <FiRotateCcw />
              Reset sample
            </button>
          )}
        </aside>
      </main>
      {demo && (
        <dialog
          ref={dialog}
          aria-labelledby="wallet-title"
          onClose={() => dialog.current.querySelector("form").reset()}
        >
          <form onSubmit={save} key={String(editing) + revision + choice}>
            <div className="sw-row">
              <h2 id="wallet-title">
                {editing ? "Edit budget" : "Add expense"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => dialog.current.close()}
              >
                <FiX />
              </button>
            </div>
            <p className="mb-4">Sample only. Changes reset on refresh.</p>
            {editing ? (
              names.map((n) => (
                <label key={n}>
                  {n} (USD)
                  <input
                    name={n}
                    required
                    type="number"
                    min=".01"
                    step=".01"
                    max="9999"
                    defaultValue={limits[n] / 100}
                  />
                </label>
              ))
            ) : (
              <>
                <label>
                  Merchant
                  <input
                    name="merchant"
                    required
                    maxLength={28}
                    pattern={".*\\S.*"}
                  />
                </label>
                <label>
                  Amount in USD
                  <input
                    name="amount"
                    required
                    type="number"
                    min=".01"
                    step=".01"
                    max="9999"
                  />
                </label>
                <label>
                  Pocket
                  <select name="category" defaultValue={choice ?? "Food"}>
                    {names.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <button className="sw-pill">
              {editing ? "Save budget" : "Print receipt"}
            </button>
          </form>
        </dialog>
      )}
    </div>
  );
}
