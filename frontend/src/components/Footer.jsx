export default function Footer() {
  return (
    <footer className="ledger-footer">
      <span>SpendWise &copy; {new Date().getFullYear()}</span>
      <span className="ledger-code" aria-hidden="true" />
    </footer>
  );
}
