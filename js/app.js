// TypeLag: the typing test.
// The parts: 1 page pieces, 2 saving, 3 making a test, 4 drawing words,
// 5 typing, 6 the clock, 7 results, 8 the graph, 9 the keyboard picture,
// 10 buttons and keys.
"use strict";

// ---------- 1. Page pieces and settings ----------
const $ = (id) => document.getElementById(id);
const box = $("box");
const lines = $("lines");

const MODES = ["words", "quotes", "practice"];
const TIMES = [15, 30, 60];
const MAX_EXTRA = 8;      // most extra letters shown after a word
const KEYS_TO_PRACTISE = 5;

let test = null;          // everything about the test on screen now
let ticker = null;        // the clock
let lastResult = null;    // kept so the graph can be redrawn on resize
let finishedAt = -Infinity;

// ---------- 2. Saving in this browser ----------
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

const options = { mode: "words", time: 30 };
{
  const saved = load("options", {});
  if (MODES.includes(saved.mode)) options.mode = saved.mode;
  if (TIMES.includes(saved.time)) options.time = saved.time;
}
const best = loadNumbers("best");       // like { "words-30": 52 }
let missedEver = loadNumbers("missed"); // like { r: 4, p: 2 }
let practiceKeys = topKeys(missedEver);
if (options.mode === "practice" && !practiceKeys.length) options.mode = "words";

function bestName() {
  return options.mode === "quotes" ? "quotes" : "words-" + options.time;
}

// ---------- 3. Making a test ----------
function topKeys(missed) {
  return Object.keys(missed)
    .filter((key) => /^[a-z]$/.test(key))
    .sort((a, b) => missed[b] - missed[a])
    .slice(0, KEYS_TO_PRACTISE);
}
function pick(list, notThis) {
  let choice;
  do { choice = list[Math.floor(Math.random() * list.length)]; }
  while (choice === notThis && list.length > 1);
  return choice;
}
function makeWords(count, previous) {
  const made = [];
  for (let i = 0; i < count; i++) {
    let list = WORDS;
    if (options.mode === "practice") {
      const key = pick(practiceKeys);
      list = WORDS.filter((word) => word.includes(key));
    }
    previous = pick(list, previous);
    made.push(previous);
  }
  return made;
}

function newTest() {
  clearInterval(ticker);
  const quote = options.mode === "quotes" ? pick(QUOTES, test && test.quote) : null;
  test = {
    quote,
    words: quote ? quote.text.split(" ") : makeWords(100),
    typed: [""],          // what the person typed, word by word
    at: 0,                // which word they are on
    startedAt: null,
    rightKeys: 0,
    wrongKeys: 0,
    missed: {},           // letters missed in this test
    samples: [],          // speed at each second, for the graph
    wrongBySecond: {},
  };
  lines.replaceChildren();
  test.wordElements = [];
  addWordElements(test.words);
  test.trail = addCaret("caret trail");
  test.caret = addCaret("caret");

  document.body.classList.remove("typing");
  $("results").hidden = true;
  $("test").hidden = false;
  box.value = " ";
  showOptions();
  showCounter(0);
  showHint();
  moveCaret();
}

// ---------- 4. Drawing words ----------
function addWordElements(words) {
  for (const word of words) {
    const element = document.createElement("span");
    element.className = "word";
    test.wordElements.push(element);
    lines.append(element, " ");
    drawWord(test.wordElements.length - 1);
  }
}
function addCaret(className) {
  const element = document.createElement("div");
  element.className = className;
  lines.append(element);
  return element;
}
function drawWord(index) {
  const word = test.words[index];
  const typed = test.typed[index] ?? "";
  const left = index < test.at;         // the person has moved past it
  const letters = [];
  for (let i = 0; i < Math.max(word.length, typed.length); i++) {
    const letter = document.createElement("span");
    letter.textContent = word[i] ?? typed[i];
    if (i < typed.length) letter.className = typed[i] === word[i] ? "ok" : "bad";
    else if (left) letter.className = "skipped";
    letters.push(letter);
  }
  test.wordElements[index].classList.toggle("now", index === test.at);
  test.wordElements[index].replaceChildren(...letters);
}
function moveCaret() {
  const letters = test.wordElements[test.at].children;
  const count = test.typed[test.at].length;
  const onLetter = letters[count];
  const letter = onLetter ?? letters[letters.length - 1];
  const x = letter.offsetLeft + (onLetter ? 0 : letter.offsetWidth);
  const y = test.wordElements[test.at].offsetTop;
  test.caret.style.transform = `translate(${x}px, ${y}px)`;
  test.trail.style.transform = `translate(${x}px, ${y}px)`;
  // Keep the line being typed in the middle row.
  const row = $("words").clientHeight / 3;
  lines.style.transform = `translateY(${-Math.max(0, y - row)}px)`;
}

// ---------- 5. Typing ----------
// The box always starts with one space. If that space disappears, the person
// pressed backspace at the start of a word. Phones do not tell us any other way.
function onType() {
  if (!test || $("test").hidden) return;
  if (timeIsUp()) { finish(); return; }

  let value = box.value
    .replace(/[\u2018\u2019]/g, "'")    // phones may type curly quote marks
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, " ");

  if (value === "" && test.typed[test.at] === "") {
    goBackOneWord();
  } else {
    if (value[0] === " ") value = value.slice(1);
    const before = test.typed[test.at];
    let same = 0;
    while (same < before.length && before[same] === value[same]) same++;
    test.typed[test.at] = before.slice(0, same);
    for (const key of value.slice(same)) {
      if (key === " ") nextWord(); else typeLetter(key);
      if ($("test").hidden) return;     // that key finished the test
    }
  }

  const shouldBe = " " + test.typed[test.at];
  if (box.value !== shouldBe) box.value = shouldBe;
  drawWord(test.at);
  moveCaret();
  if (test.quote) showCounter();
}

function typeLetter(key) {
  const word = test.words[test.at];
  const place = test.typed[test.at].length;
  if (place >= word.length + MAX_EXTRA) return;
  if (test.startedAt === null) start();
  test.typed[test.at] += key;
  countKey(key === word[place], word[place]);
  lightKey(key, key === word[place]);
  // A quote ends with the last letter of its last word.
  if (test.quote && test.at === test.words.length - 1 && place + 1 >= word.length) finish();
}
function nextWord() {
  const typed = test.typed[test.at];
  const word = test.words[test.at];
  if (typed === "") return;             // ignore a space before any letter
  // Space is the right key once the whole word is there, even if a letter in it is wrong.
  countKey(typed.length >= word.length, word[typed.length]);
  lightKey(" ", typed.length >= word.length);
  if (test.at === test.words.length - 1) { finish(); return; }
  test.at++;
  test.typed[test.at] = "";
  drawWord(test.at - 1);
  if (!test.quote && test.words.length - test.at < 50) {
    const more = makeWords(50, test.words[test.words.length - 1]);
    test.words.push(...more);
    addWordElements(more);
  }
}
function goBackOneWord() {
  if (test.at === 0) return;
  test.typed.pop();
  test.at--;
  drawWord(test.at + 1);
}
function countKey(isRight, expected) {
  if (isRight) { test.rightKeys++; return; }
  test.wrongKeys++;
  const second = Math.floor((performance.now() - test.startedAt) / 1000) + 1;
  test.wrongBySecond[second] = (test.wrongBySecond[second] ?? 0) + 1;
  const letter = (expected ?? "").toLowerCase();
  if (/^[a-z]$/.test(letter)) test.missed[letter] = (test.missed[letter] ?? 0) + 1;
}
// Right letters now in the text, plus the space after each fully right word.
function countRightLetters() {
  let total = 0;
  test.typed.forEach((typed, index) => {
    const word = test.words[index];
    for (let i = 0; i < typed.length; i++) if (typed[i] === word[i]) total++;
    if (index < test.at && typed === word) total++;
  });
  return total;
}
// The usual rule: 5 letters count as one word.
function speedAfter(seconds) {
  return seconds > 0 ? countRightLetters() / 5 / (seconds / 60) : 0;
}

// ---------- 6. The clock ----------
function secondsPassed() {
  return (performance.now() - test.startedAt) / 1000;
}
function timeIsUp() {
  return !test.quote && test.startedAt !== null && secondsPassed() >= options.time;
}
function start() {
  test.startedAt = performance.now();
  document.body.classList.add("typing");
  $("notice").textContent = "";
  ticker = setInterval(tick, 100);
}
function tick() {
  if (timeIsUp()) { finish(); return; }
  const passed = secondsPassed();
  addSamples(passed);
  showCounter(passed);
}
function addSamples(passed) {
  for (let second = test.samples.length + 1; second <= passed; second++) {
    test.samples.push({ second, wpm: speedAfter(second), wrong: test.wrongBySecond[second] ?? 0 });
  }
}
function showCounter(passed = 0) {
  $("counter").textContent = test.quote
    ? `${test.at}/${test.words.length} words`
    : Math.ceil(options.time - passed);
  // The bar fills up for a quote and runs down for a timed test.
  const part = test.quote ? test.at / test.words.length : 1 - passed / options.time;
  $("bar").style.transform = `scaleX(${part})`;
}

// ---------- 7. Results ----------
function finish() {
  clearInterval(ticker);
  finishedAt = performance.now();
  const seconds = test.quote ? Math.max(secondsPassed(), 0.1) : options.time;
  addSamples(seconds);
  if (seconds > test.samples.length) {  // a quote can end between two seconds
    const last = test.samples.length + 1;
    test.samples.push({ second: seconds, wpm: speedAfter(seconds), wrong: test.wrongBySecond[last] ?? 0 });
  }

  const wpm = Math.round(speedAfter(seconds));
  const allKeys = test.rightKeys + test.wrongKeys;
  // Round down, so 100% always means no mistakes.
  const accuracy = allKeys ? Math.floor(test.rightKeys / allKeys * 100) : 0;

  const isBest = options.mode !== "practice" && wpm > (best[bestName()] ?? 0);
  if (isBest) { best[bestName()] = wpm; save("best", best); }
  rememberMissedKeys();

  document.body.classList.remove("typing");
  $("test").hidden = true;
  $("results").hidden = false;
  $("wpm").textContent = wpm;
  $("accuracy").textContent = accuracy + "%";
  $("new-best").hidden = !isBest;
  $("kind").textContent = test.quote
    ? `Quote from ${test.quote.from}`
    : `${options.time} seconds, ${options.mode === "practice" ? "practice round (not counted as a best score)" : "common words"}`;

  const keys = topKeys(test.missed);
  $("missed").replaceChildren(keys.length ? "Most missed keys:" : "No missed letters. Well done!");
  for (const key of keys) {
    const letter = document.createElement("b");
    letter.textContent = key;
    $("missed").append(letter, " ");
  }
  $("practise").hidden = !keys.length;
  showMissedKeys();

  showOptions();
  lastResult = test.samples;
  $("numbers").replaceChildren(...lastResult.map((sample) => {
    const row = document.createElement("tr");
    for (const value of [Number(sample.second.toFixed(1)), Math.round(sample.wpm), sample.wrong]) {
      row.insertCell().textContent = value;
    }
    return row;
  }));
  drawGraph();
  // Move focus away from the box. This also closes a phone keyboard.
  $("results-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
// Old mistakes slowly count for less, so practice follows how you type now.
function rememberMissedKeys() {
  const next = {};
  for (const [key, count] of Object.entries(missedEver)) {
    if (count * 0.8 > 0.3) next[key] = count * 0.8;
  }
  for (const [key, count] of Object.entries(test.missed)) next[key] = (next[key] ?? 0) + count;
  missedEver = next;
  save("missed", missedEver);
}

// ---------- 8. The graph ----------
function svg(name, attributes, text) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  return element;
}
function drawGraph() {
  const holder = $("graph");
  const width = holder.clientWidth;
  const height = holder.clientHeight;
  const samples = lastResult;
  if (!samples || !width) return;
  const edge = { left: 34, right: 12, top: 12, bottom: 24 };
  const lastSecond = samples[samples.length - 1].second;
  const highest = Math.max(10, ...samples.map((sample) => sample.wpm));
  const step = [5, 10, 20, 25, 50, 100, 200, 500, 1000].find((size) => highest / size <= 4) ?? 5000;
  const top = Math.ceil(highest / step) * step;
  const x = (second) => edge.left + second / lastSecond * (width - edge.left - edge.right);
  const y = (wpm) => height - edge.bottom - wpm / top * (height - edge.top - edge.bottom);

  const picture = svg("svg", { viewBox: `0 0 ${width} ${height}`, role: "img",
    "aria-label": "Graph of your speed during the test. The same numbers are in the table below." });
  for (let value = 0; value <= top; value += step) {
    picture.append(
      svg("line", { class: "grid", x1: edge.left, x2: width - edge.right, y1: y(value), y2: y(value) }),
      svg("text", { x: edge.left - 8, y: y(value) + 4, "text-anchor": "end" }, value));
  }
  const gap = [1, 2, 5, 10, 15, 30, 60, 300, 1200].find((size) => lastSecond / size <= 6) ?? 7200;
  for (let second = gap; second <= lastSecond; second += gap) {
    picture.append(svg("text", { x: x(second), y: height - 5, "text-anchor": "middle" }, second + "s"));
  }
  picture.append(svg("polyline", { class: "speed",
    points: samples.map((sample) => `${x(sample.second)},${y(sample.wpm)}`).join(" ") }));
  const end = samples[samples.length - 1];
  if (!end.wrong) picture.append(svg("circle", { class: "dot", cx: x(end.second), cy: y(end.wpm), r: 5 }));
  for (const className of ["cross-back", "cross"]) {
    for (const sample of samples.filter((item) => item.wrong)) {
      const cx = x(sample.second), cy = y(sample.wpm), r = 4;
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

  // Point at the graph, or touch it, to read one second.
  holder.onpointermove = holder.onpointerdown = (event) => {
    const mouse = event.clientX - holder.getBoundingClientRect().left;
    const near = samples.reduce((a, b) =>
      Math.abs(x(b.second) - mouse) < Math.abs(x(a.second) - mouse) ? b : a);
    const place = x(near.second);
    guide.setAttribute("x1", place);
    guide.setAttribute("x2", place);
    guide.setAttribute("visibility", "visible");
    tip.textContent = `${Number(near.second.toFixed(1))}s: ${Math.round(near.wpm)} WPM` +
      (near.wrong ? `, ${near.wrong} wrong` : "");
    tip.hidden = false;
    const tipLeft = place + 10 + tip.offsetWidth > width ? place - 10 - tip.offsetWidth : place + 10;
    tip.style.left = Math.max(0, tipLeft) + "px";
  };
  holder.onpointerleave = () => {
    guide.setAttribute("visibility", "hidden");
    tip.hidden = true;
  };
}

// ---------- 9. The keyboard picture ----------
const KEY_ROWS = ["qwertyuiop", "asdfghjkl;'", "zxcvbnm,./", " "];
const SAME_KEY = { ":": ";", '"': "'", "?": "/", "<": ",", ">": "." }; // typed with Shift

// Draws a keyboard and returns its keys, like { q: element, w: element }.
function buildKeyboard(holder, rows) {
  const keys = {};
  for (const letters of rows) {
    const row = document.createElement("div");
    for (const letter of letters) {
      const key = document.createElement("span");
      key.textContent = letter;
      if (letter === " ") key.className = "space";
      keys[letter] = key;
      row.append(key);
    }
    holder.append(row);
  }
  return keys;
}
const liveKeys = buildKeyboard($("keyboard"), KEY_ROWS);
const missedKeys = buildKeyboard($("missed-keyboard"), KEY_ROWS.slice(0, 3)); // no space bar

// Light a key for a moment. The CSS then lets the colour fade slowly.
function lightKey(typed, isRight) {
  const key = liveKeys[SAME_KEY[typed] ?? typed.toLowerCase()];
  if (!key) return;
  key.classList.remove("hit", "miss");
  key.classList.add(isRight ? "hit" : "miss");
  clearTimeout(key.timer);
  key.timer = setTimeout(() => key.classList.remove("hit", "miss"), 90);
}
// On the results page, missed keys are redder the more you missed them.
function showMissedKeys() {
  const most = Math.max(...Object.values(test.missed), 1);
  for (const [letter, key] of Object.entries(missedKeys)) {
    const count = test.missed[letter] ?? 0;
    key.classList.toggle("missed-key", count > 0);
    key.style.setProperty("--heat", 10 + 35 * count / most + "%");
    key.textContent = letter;
    if (count) {
      const number = document.createElement("small");
      number.textContent = count;
      key.append(number);
    }
  }
}
function showKeyboard(show) {
  $("keyboard").hidden = !show;
  $("show-keyboard").setAttribute("aria-pressed", show);
}
$("show-keyboard").addEventListener("click", (event) => {
  const show = $("keyboard").hidden;
  showKeyboard(show);
  save("keyboard", show);
  if (event.detail > 0 && !$("test").hidden) box.focus();
});

// ---------- 10. Buttons, keys and small messages ----------
function showOptions() {
  for (const button of document.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", button.dataset.mode === options.mode);
  }
  for (const button of document.querySelectorAll("[data-time]")) {
    button.setAttribute("aria-pressed", Number(button.dataset.time) === options.time);
  }
  $("times").hidden = options.mode === "quotes";
  const score = best[bestName()];
  $("best").textContent = options.mode === "practice" ? "" : `Best: ${score ? score + " WPM" : "none yet"}`;
  $("notice").textContent = options.mode === "practice" && !$("test").hidden
    ? "Practising: " + practiceKeys.join("  ") : "";
}
function showHint() {
  const away = document.activeElement !== box;
  document.body.classList.toggle("away", away);
  const touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
  if (touch) $("hint").textContent = away ? "Tap the words to type" : "The clock starts with your first letter";
  else $("hint").textContent = away ? "Click the words, or just start typing" : "Start typing. Shift + Tab goes to the options.";
}
function restart() {
  newTest();
  box.focus({ preventScroll: true });
}
function changeOptions(change, event) {
  if (change.mode === "practice") {
    const keys = topKeys(missedEver);
    if (!keys.length) {
      $("notice").textContent = "No missed keys yet. Do a words or quotes test first.";
      return;
    }
    practiceKeys = keys;
  }
  Object.assign(options, change);
  save("options", options);
  newTest();
  // After a mouse click, go straight back to typing.
  // Keyboard users stay on the button, and phones wait for a tap.
  if (event.detail > 0 && matchMedia("(pointer: fine)").matches) box.focus();
}
function setTheme(name) {
  document.documentElement.dataset.theme = name;
  const page = getComputedStyle(document.documentElement).getPropertyValue("--page").trim();
  document.querySelector("meta[name=theme-color]").content = page;
}

for (const button of document.querySelectorAll("[data-mode]")) {
  button.addEventListener("click", (event) => changeOptions({ mode: button.dataset.mode }, event));
}
for (const button of document.querySelectorAll("[data-time]")) {
  button.addEventListener("click", (event) => changeOptions({ time: Number(button.dataset.time) }, event));
}
$("restart").addEventListener("mousedown", (event) => event.preventDefault()); // keeps a phone keyboard open
$("restart").addEventListener("click", restart);
$("again").addEventListener("click", restart);
$("practise").addEventListener("click", () => {
  practiceKeys = topKeys(test.missed);
  options.mode = "practice";
  save("options", options);
  restart();
});
$("theme").addEventListener("change", (event) => {
  setTheme(event.target.value);
  try { localStorage.setItem("typelag.theme", event.target.value); } catch (error) { /* storage blocked */ }
});

box.addEventListener("input", onType);
box.addEventListener("focus", showHint);
box.addEventListener("blur", showHint);
// Keep the hidden box's own cursor at the end.
box.addEventListener("click", () => box.setSelectionRange(box.value.length, box.value.length));
for (const name of ["paste", "drop"]) box.addEventListener(name, (event) => event.preventDefault());

document.addEventListener("keydown", (event) => {
  const onButton = event.target.closest?.("button, select, summary");
  if (event.key === "Escape" && !event.target.closest?.("select")) {
    event.preventDefault();
    restart();
  } else if (event.key === "Tab" && !event.shiftKey && event.target === box) {
    event.preventDefault();
    restart();
  } else if (event.target === box && /^(Arrow|Home|End|Page)/.test(event.key)) {
    event.preventDefault();
  } else if (event.key === " " && !onButton && $("test").hidden && performance.now() - finishedAt < 1000) {
    event.preventDefault();             // a late space should not scroll the results
  } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey &&
             !event.altKey && event.target !== box && !event.target.closest?.("select") && !$("test").hidden) {
    box.focus();                        // start typing from anywhere
  }
});
window.addEventListener("resize", () => {
  if ($("test").hidden) drawGraph(); else moveCaret();
});

$("theme").value = document.documentElement.dataset.theme;
setTheme($("theme").value);
showKeyboard(load("keyboard", true) !== false);
newTest();
box.focus({ preventScroll: true });
