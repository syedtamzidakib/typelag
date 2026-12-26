// Small helpers used by the other files: finding page pieces, saving, and graphs.
"use strict";

const $ = (id) => document.getElementById(id);

// ---------- Saving in this browser ----------
function load(name, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem("typelag." + name));
    return value ?? fallback;
  } catch (error) {
    return fallback;      // storage blocked, or the saved text is broken
  }
}
function save(name, value) {
  try {
    localStorage.setItem("typelag." + name, JSON.stringify(value));
  } catch (error) { /* storage blocked: the test still works */ }
}
// Only accept a plain { name: number } object.
function loadNumbers(name) {
  const clean = {};
  const saved = load(name, {});
  if (saved && typeof saved === "object") {
    for (const [key, value] of Object.entries(saved)) {
      if (Number.isFinite(value) && value > 0) clean[key] = value;
    }
  }
  return clean;
}

// ---------- Line graph ----------
function svg(name, attributes, text) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  return element;
}
// points: [{ x, y, tip, wrong }]   ticks: [{ x, text }]   from: the x at the left edge
function drawGraph(holder, { points, ticks, from, label, dots }) {
  const width = holder.clientWidth;
  const height = holder.clientHeight;
  if (!points.length || !width) return;
  const edge = { left: 34, right: 20, top: 12, bottom: 24 };
  const last = points[points.length - 1];
  const highest = Math.max(10, ...points.map((point) => point.y));
  const step = [5, 10, 20, 25, 50, 100, 200, 500, 1000].find((size) => highest / size <= 4) ?? 5000;
  const top = Math.ceil(highest / step) * step;
  const across = width - edge.left - edge.right;
  const x = (value) => edge.left + (last.x > from ? (value - from) / (last.x - from) : 0.5) * across;
  const y = (value) => height - edge.bottom - value / top * (height - edge.top - edge.bottom);

  const picture = svg("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": label });
  for (let value = 0; value <= top; value += step) {
    picture.append(
      svg("line", { class: "grid", x1: edge.left, x2: width - edge.right, y1: y(value), y2: y(value) }),
      svg("text", { x: edge.left - 8, y: y(value) + 4, "text-anchor": "end" }, value));
  }
  for (const tick of ticks) {
    picture.append(svg("text", { x: x(tick.x), y: height - 5, "text-anchor": "middle" }, tick.text));
  }
  picture.append(svg("polyline", { class: "speed",
    points: points.map((point) => `${x(point.x)},${y(point.y)}`).join(" ") }));
  for (const point of dots ? points : [last]) {
    if (!point.wrong) picture.append(svg("circle", { class: "dot", cx: x(point.x), cy: y(point.y), r: 5 }));
  }
  for (const className of ["cross-back", "cross"]) {
    for (const point of points.filter((item) => item.wrong)) {
      const cx = x(point.x), cy = y(point.y), r = 4;
      picture.append(svg("path", { class: className,
        d: `M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx + r} ${cy - r}L${cx - r} ${cy + r}` }));
    }
  }
  const guide = svg("line", { class: "guide", y1: edge.top, y2: height - edge.bottom, visibility: "hidden" });
  picture.append(guide);
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.hidden = true;
  holder.replaceChildren(picture, tip);

  // Point at the graph, or touch it, to read one point.
  holder.onpointermove = holder.onpointerdown = (event) => {
    const mouse = event.clientX - holder.getBoundingClientRect().left;
    const near = points.reduce((a, b) =>
      Math.abs(x(b.x) - mouse) < Math.abs(x(a.x) - mouse) ? b : a);
    const place = x(near.x);
    guide.setAttribute("x1", place);
    guide.setAttribute("x2", place);
    guide.setAttribute("visibility", "visible");
    tip.textContent = near.tip;
    tip.hidden = false;
    const tipLeft = place + 10 + tip.offsetWidth > width ? place - 10 - tip.offsetWidth : place + 10;
    tip.style.left = Math.max(0, tipLeft) + "px";
  };
  holder.onpointerleave = () => {
    guide.setAttribute("visibility", "hidden");
    tip.hidden = true;
  };
}
