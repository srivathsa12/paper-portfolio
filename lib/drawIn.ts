// Makes a pen drawing (an SVG) draw itself, line by line, like a ballpoint on paper.
// Lines are revealed with stroke-dashoffset; filled shapes and words fade in after them.

import gsap from "gsap";

export function drawIn(svg: SVGSVGElement, delay = 0) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const lines: SVGGeometryElement[] = [];
  const fills: SVGElement[] = [];

  svg.querySelectorAll<SVGElement>("path, rect, circle, line, polyline, text").forEach((el) => {
    if (el.closest("defs, clipPath")) return;
    const stroke = el.getAttribute("stroke");
    const dashed = el.getAttribute("stroke-dasharray");
    const isLine = stroke && stroke !== "none" && !dashed && el instanceof SVGGeometryElement;
    if (isLine) lines.push(el as SVGGeometryElement);
    else fills.push(el);
  });

  lines.forEach((el) => {
    const length = el.getTotalLength();
    el.style.strokeDasharray = `${length}`;
    el.style.strokeDashoffset = `${length}`;
  });
  gsap.set(fills, { opacity: 0 });

  const tl = gsap.timeline({ delay });
  tl.to(lines, {
    strokeDashoffset: 0,
    duration: 0.7,
    ease: "power2.inOut",
    stagger: { amount: Math.min(1.1, lines.length * 0.06) },
  });
  tl.to(fills, { opacity: 1, duration: 0.4, stagger: { amount: 0.4 } }, "-=0.5");
  // put everything back to normal afterwards
  tl.add(() => lines.forEach((el) => el.style.removeProperty("stroke-dasharray")));
  return tl;
}
