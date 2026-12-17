import { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import Header from "./Header";

export default function AccessLayout() {
  const { pathname } = useLocation();
  const [registration, setRegistration] = useState(null);
  useEffect(() => {
    if (pathname !== "/security-questions") setRegistration(null);
  }, [pathname]);
  return (
    <>
      <Header />
      <main className="ledger-access" data-page={pathname}>
        <Outlet context={{ registration, setRegistration }} />
      </main>
    </>
  );
}

export function MissingPage() {
  return (
    <div>
      <section>
        <h1>Page not found</h1>
        <p>This page may have moved.</p>
        <Link to="/">Return to SpendWise</Link>
      </section>
    </div>
  );
}
