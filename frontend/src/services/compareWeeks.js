export function compareWeeks(current, previous) {
  const difference = Math.round(current * 100) - Math.round(previous * 100);
  const neutral = { tone: "text-gray-600 dark:text-gray-300", symbol: "" };
  if (!difference) {
    return { ...neutral, label: "0%", caption: "Same as previous week" };
  }
  if (!previous) {
    return { ...neutral, label: "New activity", caption: "No spending the prior week" };
  }
  const higher = difference > 0;
  return {
    label: (Math.abs(difference) / previous).toFixed(1) + "%",
    caption: higher ? "Higher than previous week" : "Lower than previous week",
    symbol: higher ? "↑" : "↓",
    tone: higher ? "text-rose-600" : "text-emerald-600",
  };
}
