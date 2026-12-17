import { useRef, useState, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  FiMenu,
  FiX,
  FiChevronDown,
  FiUser,
  FiSettings,
  FiAward,
  FiTrendingUp,
  FiRepeat,
  FiCreditCard,
  FiLogOut,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";

const primary = [
  ["dashboard", "Wallet"],
  ["expense", "Expenses"],
  ["goals", "Goals"],
  ["reports", "Reports"],
];
const secondary = [
  ["cashflow","Income & bills",<FiRepeat/>],
  ["suggestions", "Suggestions", <FiTrendingUp />],
  ["currency-conversion", "Currency converter", <FiRepeat />],
  ["achievements", "Achievements", <FiAward />],
  ["account", "Account", <FiUser />],
  ["settings", "Settings", <FiSettings />],
  ["", "Sample wallet", <FiCreditCard />],
];

export default function SideBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const toggle = useRef(null);
  const current = secondary.find(([path]) => pathname === "/" + path);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!menu.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const links = primary.map(([path, name]) => (
    <NavLink key={path} to={"/" + path} onClick={() => setOpen(false)}>
      {name}
    </NavLink>
  ));
  return (
    <nav className="ledger-nav" aria-label="SpendWise">
      <div className="ledger-primary">{links}</div>
      <div ref={menu}>
        <button
          ref={toggle}
          className="ledger-menu"
          aria-expanded={open}
          aria-label="Navigation menu"
          onClick={() => setOpen(!open)}
        >
          <span>
            {current?.[1] ?? "More"} <FiChevronDown />
          </span>
          {open ? <FiX /> : <FiMenu />}
        </button>
        {open && (
          <div className="ledger-popover">
            <div className="ledger-mobile">{links}</div>
            {secondary.map(([path, label, icon]) => (
              <NavLink
                key={path}
                to={"/" + path}
                onClick={() => setOpen(false)}
              >
                {icon}
                {label}
              </NavLink>
            ))}
            <button
              onClick={async () => {
                try {
                  await logout();
                  navigate("/login", { replace: true });
                } catch {
                  navigate("/login", {
                    replace: true,
                    state: {
                      message:
                        "Session ended locally. Server sign-out could not be confirmed.",
                    },
                  });
                }
              }}
            >
              <FiLogOut />
              Sign out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
