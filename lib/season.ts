// Is it winter in Bengaluru? The desk gets snowed on from December to February.
// Add ?snow (or ?nosnow) to the address to see the other season.
export function isWinter() {
  const q = new URLSearchParams(window.location.search);
  if (q.has("snow")) return true;
  if (q.has("nosnow")) return false;
  const month = new Intl.DateTimeFormat("en-GB", { month: "numeric", timeZone: "Asia/Kolkata" }).format(new Date());
  return ["12", "1", "2"].includes(String(Number(month)));
}
