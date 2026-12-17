import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { currencies } from "../services/finance";
import api from "../services/api";
export function Currency() {
  const { currency, setCurrency } = useOutletContext();
  return (
    <select
      aria-label="Wallet currency"
      className="currency-choice"
      value={currency}
      onChange={(e) => setCurrency(e.target.value)}
    >
      {currencies.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
}
export function Sheet({ title, close, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={dialog} className="slip" aria-label={title} onCancel={close}>
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Categories({ items, select, refresh }) {
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  async function create(e) {
    e.preventDefault();
    try {
      const { data } = await api.post("/api/wallet/categories", {
        name: new FormData(e.currentTarget).get("name"),
      });
      refresh([...items, data]);
      select(data.id);
      setAdding(false);
    } catch {
      setError("Use a unique category name of up to 40 characters.");
    }
  }
  return adding ? (
    <form className="line" onSubmit={create}>
      <input
        required
        name="name"
        maxLength={40}
        aria-label="New category"
        placeholder="Category name"
      />
      <button className="ink">Create category</button>
      <button type="button" onClick={() => setAdding(false)}>
        Cancel
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  ) : (
    <button className="under" onClick={() => setAdding(true)}>
      + Custom category
    </button>
  );
}
