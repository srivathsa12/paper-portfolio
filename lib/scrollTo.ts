// Scrolls smoothly to a section by its id, using Lenis when it's running.

type LenisLike = { scrollTo: (target: Element, opts?: { offset?: number; duration?: number }) => void };

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  if (lenis) lenis.scrollTo(el, { offset: -80, duration: 1.6 });
  else el.scrollIntoView({ behavior: "smooth" });
  history.replaceState(null, "", `#${id}`);
}
