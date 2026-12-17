import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiArrowUpRight, FiPlus } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import SideBar from "./SideBar";

export default function Header({ member = false, currency = "AUD" }) {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="ledger-header">
      <Link className="ledger-brand" to={member ? "/dashboard" : "/"}>
        <span aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        SpendWise
      </Link>
      {member ? (
        <>
          <SideBar key={pathname} />
          {pathname !== "/expense" && (
            <button
              className="ledger-add"
              aria-label="Add expense"
              onClick={() =>
                navigate(`/expense?add=${encodeURIComponent(currency)}`)
              }
            >
              <FiPlus />
              <span>Add expense</span>
            </button>
          )}
        </>
      ) : (
        <Link
          className="ledger-preview"
          to={isAuthenticated ? "/dashboard" : "/"}
        >
          {isAuthenticated ? "My wallet" : "Sample wallet"} <FiArrowUpRight />
        </Link>
      )}
    </header>
  );
}
