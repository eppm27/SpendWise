import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Header from "./Header";
import "../pockets.css";
export default function DashboardLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const key = "spendwise.preferences." + user?.id;
  const [prefs, update] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  });
  function save(change) {
    const next = { ...prefs, ...change };
    update(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Keep the preference in memory if storage is unavailable. */
    }
  }
  const currency = prefs.currency || "AUD";
  return (
    <>
      <Header member currency={currency} />
      <div
        data-wallet={prefs.color}
        data-paper={prefs.paper}
        className={"ledger-page page-" + pathname.slice(1)}
      >
        <Outlet
          context={{
            currency,
            setCurrency: (currency) => save({ currency }),
            prefs,
            save,
          }}
        />
      </div>
    </>
  );
}
