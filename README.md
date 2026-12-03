<div align="center">

# YT Overlay Lyrics

**Cover art on the left. Animated, synced lyrics on the right. On regular YouTube.**

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-blue)
![No build step](https://img.shields.io/badge/build-none-lightgrey)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)

<img src="docs/preview.png" alt="YT Overlay Lyrics preview" width="820">

<sub>Preview uses demo data.</sub>

</div>

## Why

Most lyrics extensions target YouTube Music, or just print a highlighted text strip over the video. YT Overlay Lyrics brings an Apple Music-style now-playing view to **youtube.com**: a small square cover, track info, and big lyrics that move with the song.

## Features

- **Now-playing layout**: square cover and track info on the left, lyrics on the right.
- **Animated lyrics**: the current line pops in and glows, nearby lines blur and fade, the block scrolls smoothly, and words fill in karaoke-style.
- **Synced lyrics** from [LRCLIB](https://lrclib.net), no account or API key.
- **Real album art** from the iTunes Search API, falling back to the video thumbnail.
- **Adaptive colors**: background and glow follow the cover.
- **Click a line to seek.**
- **Smart sync (English)**: Chrome's built-in on-device speech recognition listens to the video, matches what it hears to the lyric lines, and locks the sync by itself. It keeps checking, so films with edits stay in sync. Nothing leaves your computer.
- **Singing starts now button** (or press `S`): for videos with a long intro or film, play to where the vocals begin and press it. Lyrics are held back until you do.
- **Smart sync for music videos**: when the video is longer than the audio track (intros, skits), lyrics are auto-aligned. Right-click the line being sung to fix it exactly, and the fix is remembered for that video.
- **Timing offset** in half-second steps (5 s with Shift).
- **Manual search** when the automatic match fails.
- **Mini controls**: play/pause and seek bar inside the overlay.
- **Pulse (beta)**: the cover reacts to the bass.
- **Unicode friendly**: works with non-Latin titles such as Amharic.
- **Private**: no tracking, no accounts, no analytics.

## Install

### From source (developer mode)

```bash
git clone https://github.com/<your-username>/yt-overlay-lyrics.git
```

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the cloned `yt-overlay-lyrics` folder.
3. Open any music video on `youtube.com`.

Works in Chrome and other Chromium browsers (Edge, Brave, Opera, Vivaldi).

## Usage

The overlay opens automatically when synced lyrics are found. You can also open it yourself:

| Action | How |
| --- | --- |
| Toggle overlay | Music-note button in the player controls, or `Alt+L` |
| Close | `Esc`, `Alt+L`, or the ✕ button |
| Seek | Click a lyric line, or the seek bar |
| Fix sync | Right-click the lyric line being sung right now (saved per video) |
| Lyrics earlier / later | `[` / `]` (±0.5 s), `{` / `}` (±5 s) |
| Stop auto-opening | Turn off **Auto-open** in the left panel |
| Wrong or missing lyrics | Use the search box, e.g. `Artist - Song title` |

## How it works

```
youtube.com/watch
      │  oEmbed (title, channel)           ┌────────────┐
      ▼                                    │ LRCLIB     │ synced lyrics
 content.js ──► background.js (fetch proxy)┤ iTunes API │ album art
      │                                    │ i.ytimg.com│ thumbnail fallback
      ▼                                    └────────────┘
 Shadow DOM overlay  ◄── requestAnimationFrame loop reads <video>.currentTime
```

1. The video title and channel are cleaned (`Official Video`, `ft.`, `VEVO`, …) and turned into artist/track guesses.
2. Lyrics are searched on LRCLIB and the result closest to the video's duration is chosen.
3. LRCLIB provides line-level timestamps, so per-word timing is estimated across each line for the karaoke fill.
4. The overlay lives in a Shadow DOM so YouTube's styles cannot affect it.

## Project structure

```
manifest.json   Extension manifest (MV3)
background.js   Service worker: allow-listed fetch proxy (LRCLIB, iTunes, images)
lib.js          Pure helpers: title parsing, LRC parsing, matching (unit-tested)
content.js      Overlay UI, animation loop, YouTube integration
test/           Unit tests for lib.js
```

## Privacy

- No analytics, no accounts, no data stored except one setting (Auto-open) in `chrome.storage.local`.
- Network requests go only to `lrclib.net`, `itunes.apple.com`, `*.mzstatic.com` and `i.ytimg.com`. They carry the cleaned artist and track name, and nothing else.
- Permissions: `storage`, plus host access to the sites above, and the content script runs on `www.youtube.com` only.

## Limitations

- Smart sync needs Chrome 139+ with on-device speech recognition and works for English lyrics only (a one-time speech pack download). Sung vocals over loud music are recognised less reliably than speech, so it can take a while to lock.
- Lyrics depend on LRCLIB coverage. Less common songs may not be available.
- Word-level timing is estimated, not exact.
- Music videos with intros are auto-aligned by an estimate (video length minus track length). If the video also has a long outro the estimate can be off; right-click the line being sung to correct it.
- Pulse (beta) routes the video's audio through the Web Audio API. If audio misbehaves, turn it off and reload the tab.
- The overlay covers the page. The video keeps playing underneath.

## Roadmap

- [ ] Paste your own `.lrc` or plain lyrics when nothing is found
- [ ] Word-level lyric sources
- [ ] Settings page (fonts, size, colors, animation intensity)
- [ ] Remember per-video offsets
- [ ] Translation / romanization
- [ ] Firefox build

## Development

```bash
npm run lint      # syntax checks
npm test          # unit tests
npm run package   # build yt-overlay-lyrics.zip
```

No dependencies and no bundler. Edit, reload the extension, refresh YouTube. See [CONTRIBUTING.md](CONTRIBUTING.md).

### Releasing

Releases are automated with GitHub Actions. From a clean `main`:

```bash
npm run release -- patch    # or minor / major
```

This bumps the version in `manifest.json` and `package.json`, writes the CHANGELOG entry from your commit messages, commits, tags `vX.Y.Z` and pushes. The tag triggers the **Release** workflow, which runs lint and tests, builds `yt-overlay-lyrics-vX.Y.Z.zip` and publishes a GitHub release with notes. Pushes and pull requests to `main` run the **CI** workflow. Use `--no-push` to prepare a release locally first.

## Acknowledgements

- [LRCLIB](https://lrclib.net) for the open synced-lyrics database.
- [Better Lyrics](https://github.com/boidushya/better-lyrics) and [YouLy+](https://github.com/ibratabian17/YouLyPlus) for showing how good lyrics on the web can look. This project shares no code with them.

## Disclaimer

YT Overlay Lyrics is an independent project and is not affiliated with, endorsed by, or sponsored by YouTube or Google. Lyrics are fetched from third-party services and remain the property of their respective rights holders.

## License

[MIT](LICENSE)
