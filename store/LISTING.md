# Chrome Web Store listing (copy and paste)

**Name:** YT Overlay Lyrics
**Category:** Entertainment (or Productivity)
**Language:** English

**Summary (max 132 chars):**
Cover art on the left, animated synced lyrics on the right, for music on YouTube. Karaoke-style, no account needed.

**Description:**
YT Overlay Lyrics turns any music video on youtube.com into a now-playing screen.

- Square cover art and track info on the left, big animated lyrics on the right
- Lyrics glow and pop in time with the song; nearby lines blur and fade; words fill karaoke-style
- Real album art with adaptive background colors
- Click any line to jump to it
- Adjust timing with [ and ] if a song is slightly off
- Manual search when the automatic match is wrong
- Open or close with the button in the player or Alt+L
- No account, no tracking, no ads

Lyrics are provided by the free LRCLIB database. Availability varies by song.

Not affiliated with YouTube or Google.

**Single purpose:** Display synchronized lyrics and cover art for music playing on YouTube.

**Permission justifications**
- `storage`: saves the Auto-open preference.
- Host `https://www.youtube.com/*` (content script): reads the video title, duration and playback time and draws the lyrics overlay on the page.
- Host `https://lrclib.net/*`: fetches synchronized lyrics.
- Host `https://itunes.apple.com/*` and `https://*.mzstatic.com/*`: finds and downloads album artwork.
- Host `https://i.ytimg.com/*`: downloads the video thumbnail used as a cover-art fallback.

**Remote code:** No.
**Data usage:** Does not collect user data. Privacy policy: link to PRIVACY.md on GitHub (raw or rendered URL).

**Assets**
- Icon 128x128: `icons/icon128.png`
- Screenshots 1280x800 (1 to 5): replace the demo shot in `store/screenshots/` with real ones before submitting.
