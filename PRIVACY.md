# Privacy Policy - YT Overlay Lyrics

_Last updated: 2026-12-03_

YT Overlay Lyrics is a browser extension that shows cover art and synced lyrics on youtube.com.

**What it reads.** On `youtube.com/watch` pages it reads the video title, channel name, duration and playback position to find matching lyrics and keep them in sync.

**What it sends.** To show lyrics and cover art it sends the cleaned artist and track name (and the video duration) to:
- `lrclib.net` (lyrics)
- `itunes.apple.com` (album art search)
Cover images are downloaded from `*.mzstatic.com` and `i.ytimg.com`.
These requests contain no account, identity, cookie or browsing-history data.

**Smart sync (optional).** For English lyrics the extension can use Chrome's built-in on-device speech recognition to listen to the video's audio and work out the lyric timing. Recognition runs locally on your computer (`processLocally`), the audio is not sent to any server, and no audio or transcript is stored.

**What it stores.** One setting (Auto-open on/off) in `chrome.storage.local` on your device. Nothing else is stored.

**What it does not do.** No analytics, no tracking, no advertising, no accounts, no sale or sharing of data, and no remote code.

**Third parties.** LRCLIB and Apple operate under their own privacy policies.

**Contact.** Open an issue at the project's GitHub repository.
