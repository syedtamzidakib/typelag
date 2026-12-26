# TypeLag

A calm typing speed test that runs in your browser. No login, no adverts, nothing to install.

## What it does

- Tests of 15, 30 or 60 seconds with common English words
- Short quotes from old books and speeches
- Letters change colour as you type. Wrong letters also get an underline
- Shows your speed (WPM), your accuracy and a graph
- Finds the keys you miss most and gives you a practice round for them
- Shows a small keyboard that lights up as you type (you can hide it), and marks your missed keys on it after a test
- Four themes: Lagoon, Paper, Ember and High contrast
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

## How the scores work

- **WPM** = right letters (and the spaces after right words) ÷ 5 ÷ minutes. Five letters count as one word.
- **Accuracy** = right key presses ÷ all key presses. A mistake still counts after you fix it.
- **Practice** picks words with your most missed keys. Old mistakes slowly count for less. Practice rounds do not change your best scores.

## Your data

Your best scores, missed keys and theme are saved only in your own browser. Clearing the browser's site data removes them.

## Files

| File | What is inside |
|---|---|
| `index.html` | The page |
| `style.css` | Colours and layout. The themes are at the top |
| `js/words.js` | The words and quotes |
| `js/app.js` | The typing test |

## Made with

Plain HTML, CSS and JavaScript. Inspired by [Monkeytype](https://monkeytype.com), with its own design and code.
