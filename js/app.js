// TypeLag: the typing test.
// The parts: 1 page pieces, 2 choices and scores, 3 making a test, 4 drawing words,
// 5 typing, 6 the clock, 7 results, 8 buttons and keys.
// Helpers live in tools.js, progress.js and extras.js.
"use strict";

// ---------- 1. Page pieces and settings ----------
const box = $("box");
const lines = $("lines");

const MODES = ["words", "quotes", "code", "own", "practice"];
const TIMES = [15, 30, 60];
const MAX_EXTRA = 8;      // most extra letters shown after a word
const KEYS_TO_PRACTISE = 5;

let test = null;          // everything about the test on screen now
let ticker = null;        // the clock
let capsOn = false;       // is Caps Lock on?
let lastResult = null;    // kept so the graph can be redrawn on resize
let finishedAt = -Infinity;

// ---------- 2. Your choices and saved scores ----------
const options = { mode: "words", time: 30, punctuation: false, numbers: false, language: "c" };
{
  const saved = load("options", {});
  if (MODES.includes(saved.mode)) options.mode = saved.mode;
  if (TIMES.includes(saved.time)) options.time = saved.time;
  if (Object.hasOwn(CODE, saved.language)) options.language = saved.language;
  options.punctuation = saved.punctuation === true;
  options.numbers = saved.numbers === true;
}
const best = loadNumbers("best");       // like { "words-30": 52 }
let missedEver = loadNumbers("missed"); // like { r: 4, p: 2 }
let practiceKeys = topKeys(missedEver);
if (options.mode === "practice" && !practiceKeys.length) options.mode = "words";
let ownText = cleanText(load("own-text", ""));
if (options.mode === "own" && !ownText) options.mode = "words";
let soundOn = load("sound", false) === true;
let raceOn = load("race", true) !== false;

function hasBest() {
  return options.mode !== "practice" && options.mode !== "own";
}
// A name for this kind of test, like "words-30-numbers" or "code-python".
function typeName() {
  if (options.mode === "code") return "code-" + options.language;
  if (options.mode === "practice") return "practice-" + options.time;
  if (options.mode !== "words") return options.mode;
  return "words-" + options.time + (options.punctuation ? "-punctuation" : "") + (options.numbers ? "-numbers" : "");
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
// lastShown is the word before these ones. It tells us if a sentence just ended.
function makeWords(count, lastShown = ".") {
  const made = [];
  let previous = "";
  for (let i = 0; i < count; i++) {
    let list = WORDS;
    if (options.mode === "practice") {
      const key = pick(practiceKeys);
      list = WORDS.filter((word) => word.includes(key));
    }
    previous = pick(list, previous);
    let word = previous;
    if (options.mode === "words") {
      if (options.numbers && Math.random() < 0.15) word = String(Math.floor(Math.random() * 10 ** pick([1, 2, 3, 4])));
      if (options.punctuation) word = addPunctuation(word, lastShown);
    }
    lastShown = word;
    made.push(word);
  }
  return made;
}
function addPunctuation(word, before) {
  const newSentence = /[.?!]$/.test(before);
  if (newSentence) word = word[0].toUpperCase() + word.slice(1);
  const chance = Math.random();
  if (chance < 0.10) return word + ",";
  if (newSentence) return word;         // no sentences of one word
  if (chance < 0.19) return word + ".";
  if (chance < 0.22) return word + "?";
  if (chance < 0.24) return word + "!";
  if (chance < 0.27) return '"' + word + '"';
  if (chance < 0.29) return word + ";";
  return word;
}
// Keep only letters this test can handle, on one line.
function cleanText(text) {
  return plainMarks(String(text).normalize("NFC"))
    .replace(/[^\x20-\x7E\u00C0-\u024F]+/g, " ")
    .replace(/ +/g, " ").trim().slice(0, 5000).trim();
}
// Phones and documents use curly quotes and long dashes. Change them to plain ones.
function plainMarks(text) {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, "--")
    .replace(/\u2013/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ");
}
// Split code into words, and remember where lines end and how far they are indented.
function readCode(text) {
  const words = [], lineEnds = new Set(), indents = {};
  for (const line of text.split("\n")) {
    indents[words.length] = line.length - line.trimStart().length;
    words.push(...line.trim().split(/ +/));
    lineEnds.add(words.length - 1);
  }
  return { words, lineEnds, indents };
}

function newTest() {
  clearInterval(ticker);
  const quote = options.mode === "quotes" ? pick(QUOTES, test && test.quote) : null;
  const code = options.mode === "code" ? pick(CODE[options.language], test && test.code) : null;
  const lineInfo = code ? readCode(code) : { lineEnds: new Set(), indents: {} };
  let words;
  if (code) words = lineInfo.words;
  else if (quote) words = quote.text.split(" ");
  else if (options.mode === "own") words = ownText.split(" ");
  else words = makeWords(100);
  test = {
    quote,
    code,
    words,
    lineInfo,
    fixed: !["words", "practice"].includes(options.mode), // ends at its last word, not by time
    raceSpeed: raceOn && hasBest() ? best[typeName()] ?? 0 : 0,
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
  lines.style.transition = "none";      // jump back to the top at once
  test.wordElements = [];
  addWordElements(test.words);
  $("words").classList.toggle("code", Boolean(code));
  test.race = addCaret("race");
  test.race.hidden = !test.raceSpeed;
  test.trail = addCaret("caret trail");
  test.caret = addCaret("caret");

  document.body.classList.remove("typing");
  showPart("test");
  box.value = " ";
  showOptions();
  showCounter(0);
  showHint();
  moveCaret();
  if (test.raceSpeed) moveRace(0);
  lines.offsetHeight;                   // makes the browser apply the jump now
  lines.style.transition = "";
}
function showPart(name) {
  for (const part of ["test", "results", "progress"]) $(part).hidden = part !== name;
}

// ---------- 4. Drawing words ----------
function addWordElements(words) {
  for (const word of words) {
    const element = document.createElement("span");
    element.className = "word";
    const index = test.wordElements.push(element) - 1;
    lines.append(element, " ");
    if (test.lineInfo.indents[index]) element.style.marginLeft = test.lineInfo.indents[index] * 0.6 + "em";
    if (test.lineInfo.lineEnds.has(index)) {
      element.classList.add("line-end");
      lines.append(document.createElement("br"));
    }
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
  const view = $("words").clientHeight;
  const row = view / Number(getComputedStyle($("words")).getPropertyValue("--rows"));
  const furthest = Math.max(0, lines.offsetHeight - view);
  lines.style.transform = `translateY(${-Math.min(furthest, Math.max(0, y - row))}px)`;
}
// Move the pale block to where your best speed would be by now.
function moveRace(passed) {
  let letters = Math.floor(test.raceSpeed * 5 * passed / 60);
  let index = 0;
  while (index < test.words.length - 1 && letters > test.words[index].length) {
    letters -= test.words[index].length + 1;
    index++;
  }
  const word = test.wordElements[index];
  const letter = word.children[Math.min(letters, test.words[index].length - 1)];
  test.race.style.width = letter.offsetWidth + "px";
  test.race.style.transform = `translate(${letter.offsetLeft}px, ${word.offsetTop}px)`;
}

// ---------- 5. Typing ----------
// The box always starts with one space. If that space disappears, the person
// pressed backspace at the start of a word. Phones do not tell us any other way.
function onType() {
  if (!test || $("test").hidden) return;
  if (timeIsUp()) { finish(); return; }

  let value = plainMarks(box.value);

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
  if (test.fixed) showCounter();
}

function typeLetter(key) {
  const word = test.words[test.at];
  const place = test.typed[test.at].length;
  if (place >= word.length + MAX_EXTRA) return;
  if (test.startedAt === null) start();
  test.typed[test.at] += key;
  countKey(key === word[place], word[place]);
  // A quote, code or your own text ends with the last letter of its last word.
  if (test.fixed && test.at === test.words.length - 1 && place + 1 >= word.length) finish();
}
function nextWord() {
  const typed = test.typed[test.at];
  const word = test.words[test.at];
  if (typed === "") return;             // ignore a space before any letter
  // Space is the right key once the whole word is there, even if a letter in it is wrong.
  countKey(typed.length >= word.length, word[typed.length]);
  if (test.at === test.words.length - 1) { finish(); return; }
  test.at++;
  test.typed[test.at] = "";
  drawWord(test.at - 1);
  if (!test.fixed && test.words.length - test.at < 50) {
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
  if (soundOn) playKey(isRight);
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
  return !test.fixed && test.startedAt !== null && secondsPassed() >= options.time;
}
function start() {
  test.startedAt = performance.now();
  document.body.classList.add("typing");
  showNotice();
  ticker = setInterval(tick, 100);
}
function tick() {
  if (timeIsUp()) { finish(); return; }
  const passed = secondsPassed();
  addSamples(passed);
  showCounter(passed);
  if (test.raceSpeed) moveRace(passed);
}
function addSamples(passed) {
  for (let second = test.samples.length + 1; second <= passed; second++) {
    test.samples.push({ second, wpm: speedAfter(second), wrong: test.wrongBySecond[second] ?? 0 });
  }
}
function showCounter(passed = 0) {
  $("counter").textContent = test.fixed
    ? `${test.at}/${test.words.length} words`
    : Math.ceil(options.time - passed);
  // The bar fills up for a set text and runs down for a timed test.
  const part = test.fixed ? test.at / test.words.length : 1 - passed / options.time;
  $("bar").style.transform = `scaleX(${part})`;
}

// ---------- 7. Results ----------
function finish() {
  clearInterval(ticker);
  finishedAt = performance.now();
  const seconds = test.fixed ? Math.max(secondsPassed(), 0.1) : options.time;
  addSamples(seconds);
  if (seconds > test.samples.length) {  // a set text can end between two seconds
    const last = test.samples.length + 1;
    test.samples.push({ second: seconds, wpm: speedAfter(seconds), wrong: test.wrongBySecond[last] ?? 0 });
  }

  const wpm = Math.round(speedAfter(seconds));
  const allKeys = test.rightKeys + test.wrongKeys;
  // Round down, so 100% always means no mistakes.
  const accuracy = allKeys ? Math.floor(test.rightKeys / allKeys * 100) : 0;

  const isBest = hasBest() && wpm > (best[typeName()] ?? 0);
  if (isBest) { best[typeName()] = wpm; save("best", best); }
  if (wpm > 0) addToHistory(typeName(), wpm, accuracy);
  rememberMissedKeys();

  document.body.classList.remove("typing");
  showPart("results");
  $("wpm").textContent = wpm;
  $("accuracy").textContent = accuracy + "%";
  $("new-best").hidden = !isBest;
  $("kind").textContent = test.quote ? `Quote from ${test.quote.from}`
    : typeLabel(typeName()) + (hasBest() ? "" : " (not counted as a best score)");

  const keys = topKeys(test.missed);
  $("missed").replaceChildren(keys.length ? "Most missed keys:" : "No missed letters. Well done!");
  for (const key of keys) {
    const letter = document.createElement("b");
    letter.textContent = key;
    $("missed").append(letter, " ");
  }
  $("practise").hidden = !keys.length;

  showOptions();
  lastResult = { wpm, accuracy, kind: typeLabel(typeName()), samples: test.samples };
  $("numbers").replaceChildren(...test.samples.map((sample) => {
    const row = document.createElement("tr");
    for (const value of [Number(sample.second.toFixed(1)), Math.round(sample.wpm), sample.wrong]) {
      row.insertCell().textContent = value;
    }
    return row;
  }));
  drawResultGraph();
  // Move focus away from the box. This also closes a phone keyboard.
  $("results-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function drawResultGraph() {
  const { samples } = lastResult;
  const end = samples[samples.length - 1].second;
  const gap = [1, 2, 5, 10, 15, 30, 60, 300, 1200].find((size) => end / size <= 6) ?? 7200;
  const ticks = [];
  for (let second = gap; second <= end; second += gap) ticks.push({ x: second, text: second + "s" });
  drawGraph($("graph"), {
    from: 0, ticks,
    label: "Graph of your speed during the test. The same numbers are in the table below.",
    points: samples.map((sample) => ({
      x: sample.second, y: sample.wpm, wrong: sample.wrong,
      tip: `${Number(sample.second.toFixed(1))}s: ${Math.round(sample.wpm)} WPM` +
        (sample.wrong ? `, ${sample.wrong} wrong` : ""),
    })),
  });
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

// ---------- 8. Buttons, keys and small messages ----------
function showOptions() {
  for (const button of document.querySelectorAll("[data-mode]")) {
    button.setAttribute("aria-pressed", button.dataset.mode === options.mode);
  }
  for (const button of document.querySelectorAll("[data-time]")) {
    button.setAttribute("aria-pressed", Number(button.dataset.time) === options.time);
  }
  for (const button of document.querySelectorAll("[data-extra]")) {
    button.setAttribute("aria-pressed", options[button.dataset.extra]);
  }
  for (const button of document.querySelectorAll("[data-language]")) {
    button.setAttribute("aria-pressed", button.dataset.language === options.language);
  }
  $("times").hidden = !["words", "practice"].includes(options.mode);
  $("extras").hidden = options.mode !== "words";
  $("languages").hidden = options.mode !== "code";
  const score = best[typeName()];
  $("best").textContent = !hasBest() ? "" : `Best: ${score ? score + " WPM" : "none yet"}`;
  showNotice();
}
function showNotice() {
  let notice = "";
  if (!$("test").hidden) {
    if (capsOn) notice = "Caps Lock is on. TypeLag ignores it, so keep typing.";
    else if (test.startedAt !== null) notice = "";
    else if (test.raceSpeed) notice = `Race the pale block: your best, ${test.raceSpeed} WPM`;
    else if (options.mode === "practice") notice = "Practising: " + practiceKeys.join("  ");
  }
  $("notice").textContent = notice;
}
// Caps Lock is easy to press by mistake, so it should not cause wrong letters.
// Shift still makes capitals. Returns true if it typed the letter itself.
function typeWithoutCaps(event) {
  if (!capsOn || !/^\p{L}$/u.test(event.key) || event.ctrlKey || event.altKey || event.metaKey) return false;
  event.preventDefault();
  box.value += event.shiftKey ? event.key.toUpperCase() : event.key.toLowerCase();
  onType();
  return true;
}
function checkCaps(event) {
  const isOn = event.getModifierState?.("CapsLock") ?? false;
  if (isOn === capsOn) return;
  capsOn = isOn;
  showNotice();
}
function showHint() {
  const away = document.activeElement !== box;
  document.body.classList.toggle("away", away);
  if (isTouch()) $("hint").textContent = away ? "Tap the words to type" : "The clock starts with your first letter";
  else $("hint").textContent = away ? "Click the words, or just start typing" : options.mode === "code"
    ? "Press Enter or Space at the end of a line. Spaces at the start are done for you."
    : "Start typing. Shift + Tab goes to the options.";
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
  if (change.mode === "own") { openOwnText(); return; }
  Object.assign(options, change);
  save("options", options);
  newTest();
  // After a mouse click, go straight back to typing.
  // Keyboard users stay on the button, and phones wait for a tap.
  if (event.detail > 0 && matchMedia("(pointer: fine)").matches) box.focus();
}
// Leave the typing test safely before opening another page or window.
function stopTest() {
  if (!$("test").hidden && test.startedAt !== null) newTest();
}
function openProgress() {
  stopTest();
  showPart("progress");
  $("notice").textContent = "";
  showProgress();
  $("progress-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function openOwnText() {
  stopTest();
  $("own-text").value = ownText;
  $("own-note").textContent = "";
  $("own").showModal();
}
function backToTyping() {
  if (!$("test").hidden && !isTouch()) box.focus();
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
for (const button of document.querySelectorAll("[data-extra]")) {
  const name = button.dataset.extra;
  button.addEventListener("click", (event) => changeOptions({ [name]: !options[name] }, event));
}
for (const button of document.querySelectorAll("[data-language]")) {
  button.addEventListener("click", (event) => changeOptions({ language: button.dataset.language }, event));
}
$("open-progress").addEventListener("click", openProgress);
$("back").addEventListener("click", restart);
$("picture").addEventListener("click", () => savePicture(lastResult));
$("picture").textContent = isTouch() ? "Share picture" : "Save picture";

$("open-settings").addEventListener("click", () => { stopTest(); $("settings").showModal(); });
$("settings").addEventListener("close", backToTyping);
$("own").addEventListener("close", backToTyping);
$("sound").checked = soundOn;
$("sound").addEventListener("change", () => {
  soundOn = $("sound").checked;
  save("sound", soundOn);
  if (soundOn) playKey(true);           // let the person hear it
});
$("race").checked = raceOn;
$("race").addEventListener("change", () => {
  raceOn = $("race").checked;
  save("race", raceOn);
  if (!$("test").hidden) newTest();
});
$("cancel-own").addEventListener("click", () => $("own").close());
$("use-own").addEventListener("click", () => {
  const text = cleanText($("own-text").value);
  if (!text) {
    $("own-note").textContent = "Please add some text in English letters first.";
    return;
  }
  ownText = text;
  save("own-text", ownText);
  options.mode = "own";
  save("options", options);
  newTest();
  $("own").close();
  backToTyping();
});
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

for (const name of ["keydown", "keyup", "mousedown"]) document.addEventListener(name, checkCaps);
document.addEventListener("keydown", (event) => {
  if (document.querySelector("dialog[open]")) return;   // the window handles its own keys
  const onButton = event.target.closest?.("button, select, summary");
  if (event.key === "Escape" && !event.target.closest?.("select")) {
    event.preventDefault();
    restart();
  } else if (event.key === "Tab" && !event.shiftKey && event.target === box) {
    event.preventDefault();
    restart();
  } else if (event.target === box && event.key === "Enter" && test.code) {
    event.preventDefault();             // Enter works like Space at the end of a line
    box.value += " ";
    onType();
  } else if (event.target === box && /^(Arrow|Home|End|Page)/.test(event.key)) {
    event.preventDefault();
  } else if (event.key === " " && !onButton && $("test").hidden && performance.now() - finishedAt < 1000) {
    event.preventDefault();             // a late space should not scroll the results
  } else if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey &&
             !event.altKey && event.target !== box && !event.target.closest?.("select") && !$("test").hidden) {
    box.focus();                        // start typing from anywhere
    typeWithoutCaps(event);
  } else if (event.target === box) {
    typeWithoutCaps(event);
  }
});
window.addEventListener("resize", () => {
  if (!$("test").hidden) moveCaret();
  else if (!$("results").hidden) drawResultGraph();
  else showProgress();
});

$("theme").value = document.documentElement.dataset.theme;
setTheme($("theme").value);
newTest();
box.focus({ preventScroll: true });
