// Is it day or night in Bengaluru right now?
// The desk on the home page follows this: a lamp-lit desk at night,
// a sunlit desk by day. Add ?time=day or ?time=night to the address to test.

export type Daytime = "day" | "night";

export function bengaluruHour(date = new Date()) {
  const h = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(date);
  return Number(h) % 24;
}

export function daytimeNow(): Daytime {
  if (typeof window !== "undefined") {
    const forced = new URLSearchParams(window.location.search).get("time");
    if (forced === "day" || forced === "night") return forced;
  }
  const h = bengaluruHour();
  return h >= 6 && h < 18 ? "day" : "night";
}
