# Publishing to the Chrome Web Store

The release workflow can upload and publish every tagged release automatically. Setup is a one-time job.
Based on Google's guide: https://developer.chrome.com/docs/webstore/using-api

## 1. Developer account
1. Register at the Chrome Web Store Developer Dashboard (one-time registration fee).
2. Turn on 2-step verification for that Google account (required to publish).

## 2. First upload (manual, the API cannot create new items)
1. Build the zip: `npm run package`
2. In the dashboard choose **Add new item** and upload `yt-overlay-lyrics.zip`.
3. Fill the listing from `store/LISTING.md`, add screenshots (1280x800) and a privacy policy URL
   (the rendered `PRIVACY.md` on GitHub works), then submit for review.
4. Copy the **Extension ID** from the item page, and your **Publisher ID** from the dashboard's Account section.

## 3. API credentials
1. Open Google Cloud Console, create a project, and enable the **Chrome Web Store API**.
2. Configure the OAuth consent screen (External) and add your own Google account as a test user.
3. Create an **OAuth client ID** (type: Desktop app) and note the Client ID and Client Secret.
4. Get a refresh token for scope `https://www.googleapis.com/auth/chromewebstore`, signed in as the account
   that owns the item (Google's guide shows how, using the OAuth Playground).
   Service accounts are also supported by the API if you prefer them.

## 4. GitHub secrets
Repo, Settings, Secrets and variables, Actions, New repository secret. Add:

| Secret | Value |
| --- | --- |
| `CWS_EXTENSION_ID` | Extension ID from step 2 |
| `CWS_PUBLISHER_ID` | Publisher ID from step 2 |
| `CWS_CLIENT_ID` | OAuth client ID |
| `CWS_CLIENT_SECRET` | OAuth client secret |
| `CWS_REFRESH_TOKEN` | Refresh token from step 3 |

Until `CWS_EXTENSION_ID` exists the store step is skipped, so releases keep working on GitHub alone.

## 5. Release
```bash
npm run release -- patch
```
The tag triggers the workflow: GitHub release, then upload and publish to the store. New versions go through Google's review before users receive them.
