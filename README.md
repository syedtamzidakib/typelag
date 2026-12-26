# TypeLag

A calm typing speed test that runs in your browser. No login, no adverts, nothing to install.

**Try it here: https://syedtamzidakib.github.io/typelag/**

## What it does

- Tests of 15, 30 or 60 seconds with common English words
- Short quotes from old books and speeches
- Letters change colour as you type. Wrong letters also get an underline
- Shows your speed (WPM), your accuracy and a graph
- Punctuation and numbers, to make the words harder
- Short pieces of C and Python code
- Your own text: paste class notes and type them
- Race your best: a pale block moves at your best speed
- A progress page with your past tests, your speed each day and how many days in a row you practised
- Saves your result as a picture to share
- Soft key sounds (off until you turn them on)
- Finds the keys you miss most and gives you a practice round for them
- Four themes: Lagoon, Paper, Ember and High contrast
- Ignores Caps Lock, so pressing it by mistake does not spoil your test
- Works with a computer keyboard or a phone keyboard

## Open it on your computer

1. Download or clone this project.
2. Open `index.html` in your browser.

## Keys

| Key | What it does |
|---|---|
| Any letter | Starts the test |
| Tab | New test, while you are typing |
| Esc | New test, from anywhere |
| Shift + Tab | Moves to the options |
| Enter or Space | Ends a line of code |

## How the scores work

- **WPM** = right letters (and the spaces after right words) ÷ 5 ÷ minutes. Five letters count as one word.
- **Accuracy** = right key presses ÷ all key presses. A mistake still counts after you fix it.
- **Practice** picks words with your most missed keys. Old mistakes slowly count for less. Practice rounds and your own text do not change your best scores.

## Your data

Your scores, past tests, missed keys, own text and settings are saved only in your own browser. Clearing the browser's site data removes them.

## Files

| File | What is inside |
|---|---|
| `index.html` | The page |
| `style.css` | Colours and layout. The themes are at the top |
| `js/words.js` | The words, quotes and code |
| `js/tools.js` | Saving, and drawing graphs |
| `js/progress.js` | The progress page |
| `js/extras.js` | Key sounds and the result picture |
| `js/app.js` | The typing test |

## Made with

Plain HTML, CSS and JavaScript. Inspired by [Monkeytype](https://monkeytype.com), with its own design and code.
