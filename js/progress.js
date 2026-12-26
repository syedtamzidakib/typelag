// The progress page: past tests, a graph of each day, and days in a row.
"use strict";

const MOST_SAVED = 1000;  // older tests are dropped after this many

// Each saved test looks like { when: 1767000000000, type: "words-30", wpm: 48, accuracy: 96 }
let pastTests = loadHistory();

function loadHistory() {
  const saved = load("history", []);
  if (!Array.isArray(saved)) return [];
  return saved.filter((item) => item && typeof item.type === "string" &&
    [item.when, item.wpm, item.accuracy].every(Number.isFinite));
}
function addToHistory(type, wpm, accuracy) {
  pastTests = loadHistory();             // another tab may have added tests
  pastTests.push({ when: Date.now(), type, wpm, accuracy });
  pastTests = pastTests.slice(-MOST_SAVED);
  save("history", pastTests);
}

// "words-30-punctuation" becomes "Words, 30s, punctuation"
function typeLabel(type) {
  const names = { words: "Words", quotes: "Quotes", own: "My text", practice: "Practice",
    code: "Code", c: "C", python: "Python" };
  return type.split("-")
    .map((part) => names[part] ?? (/^\d+$/.test(part) ? part + "s" : part))
    .join(", ");
}
// Days counted by the person's own calendar, as whole numbers.
function dayNumber(when) {
  const date = new Date(when);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
function dayText(day) {
  return new Date(day * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
// Today does not break the row until the day is over.
function daysInARow(tests, today) {
  const days = new Set(tests.map((item) => dayNumber(item.when)));
  let day = days.has(today) ? today : today - 1;
  let count = 0;
  while (days.has(day)) { count++; day--; }
  return count;
}
function average(numbers) {
  return numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
}

function showProgress() {
  pastTests = loadHistory();
  const any = pastTests.length > 0;
  $("progress-empty").hidden = any;
  $("progress-full").hidden = !any;
  $("filter-label").hidden = !any;
  $("clear-history").hidden = !any;
  if (!any) return;

  // The menu lists only the kinds of test this person has done.
  const types = [...new Set(pastTests.map((item) => item.type))].sort();
  const chosen = types.includes($("filter").value) ? $("filter").value : "";
  $("filter").replaceChildren(new Option("All tests", ""), ...types.map((type) => new Option(typeLabel(type), type)));
  $("filter").value = chosen;
  const tests = pastTests.filter((item) => !chosen || item.type === chosen);

  $("streak").textContent = daysInARow(pastTests, dayNumber(Date.now()));
  $("test-count").textContent = tests.length;
  $("top-wpm").textContent = Math.max(...tests.map((item) => item.wpm));
  $("recent-wpm").textContent = Math.round(average(tests.slice(-10).map((item) => item.wpm)));

  const byDay = new Map();
  for (const item of tests) {
    const day = dayNumber(item.when);
    byDay.set(day, [...(byDay.get(day) ?? []), item.wpm]);
  }
  const points = [...byDay].sort((a, b) => a[0] - b[0]).slice(-60).map(([day, speeds]) => ({
    x: day, y: average(speeds),
    tip: `${dayText(day)}: ${Math.round(average(speeds))} WPM, ${speeds.length} ${speeds.length === 1 ? "test" : "tests"}`,
  }));
  const first = points[0].x, last = points[points.length - 1].x;
  const gap = Math.max(1, Math.ceil((last - first) / 4));
  const ticks = [];
  for (let day = last; day >= first; day -= gap) ticks.push({ x: day, text: dayText(day) });
  drawGraph($("days-graph"), { points, ticks, from: first, dots: points.length <= 31,
    label: "Graph of your average speed each day" });
  $("days-note").textContent = points.length === 1 ? "Come back on another day and this will become a line." : "";

  $("latest").replaceChildren(...tests.slice(-10).reverse().map((item) => {
    const row = document.createElement("tr");
    for (const value of [dayText(dayNumber(item.when)), typeLabel(item.type), item.wpm, item.accuracy + "%"]) {
      row.insertCell().textContent = value;
    }
    return row;
  }));
}
$("filter").addEventListener("change", showProgress);
$("clear-history").addEventListener("click", () => {
  if (!confirm("Delete all past tests from this browser? Your best scores will stay.")) return;
  pastTests = [];
  save("history", pastTests);
  showProgress();
  $("progress-title").focus();
});
