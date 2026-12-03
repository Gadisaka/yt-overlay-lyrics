# Contributing

Thanks for helping improve YT Overlay Lyrics.

## Setup
No build step. Clone the repo, then load it unpacked:
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the repo folder.
3. After editing code, click the reload icon on the extension card and refresh the YouTube tab.

## Before opening a pull request
```bash
npm run lint   # syntax check
npm test       # unit tests for parsing helpers (lib.js)
```
- Keep pure logic (title parsing, LRC parsing, matching) in `lib.js` and add a test for it in `test/lib.test.js`.
- Keep network access in `background.js` and restrict it to the allow-listed hosts.
- Keep UI changes inside the Shadow DOM in `content.js` so YouTube's CSS cannot leak in.

## Reporting bugs
Please include the video URL, what you expected, what happened, and any console errors (DevTools, Console tab, filter by the page).
