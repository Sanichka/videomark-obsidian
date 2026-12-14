# VideoMark for Obsidian

Sync your [VideoMark](https://videomark.online) AI video notes into your vault with two-way editing, native Properties frontmatter, and built-in protection for original video links.

## Features

- **Easy setup:** Paste your 90-day sync token from VideoMark Telegram Mini App (**Settings → Obsidian Sync**) and click **Sync now**.
- **Clean vault structure:** Organizes notes into `VideoMark/<folder>/<note_title>.md` (configurable root folder, plus an optional flat-folder mode).
- **Native Properties:** Stores `videomark_id`, `title`, `folder`, `source`, `platform`, `language`, `tags`, `created`, and `updated` in YAML frontmatter, while preserving any extra custom properties you add locally (`aliases`, `rating`, `status`, etc.).
- **Safe two-way sync:** Edits to note title, folder, tags, or Markdown body sync back to VideoMark.
- **Protected metadata:** Original video links (`source`), `platform`, `language`, and `created` timestamps are read-only and verified server-side so broken or unsafe URLs can never be pushed back.
- **Safe conflict handling (Mini App priority):** If the same note is edited in both VideoMark Mini App and your vault before syncing, the VideoMark version wins on the canonical file and your local draft is saved as a separate `(Obsidian conflict ...).md` copy so no edits are ever lost.
- **Desktop & Mobile:** Uses Obsidian's native `requestUrl` API (`isDesktopOnly: false`), compatible with Windows, macOS, Linux, iOS, and Android.

## Setup

1. Open the **VideoMark** Telegram Mini App → **Settings** → **Obsidian Sync**.
2. Tap **Generate sync token** and copy the token.
3. In Obsidian, open **Settings → VideoMark**, paste your sync token, and click **Test**.
4. Click the VideoMark ribbon icon or run **VideoMark: Sync notes now** from the Command Palette.

## Installation via BRAT (before Community Plugins listing)

1. Install the **BRAT** community plugin in Obsidian.
2. Open **Settings → BRAT → Add Beta plugin** and enter:
   `Sanichka/videomark-obsidian`
3. Enable **VideoMark** in **Settings → Community plugins**.

## Network use, account & privacy disclosure

- **External service:** By default, this plugin communicates with the VideoMark API at `https://bot.videomark.online` (configurable in settings if you self-host VideoMark).
- **Account & pricing:** Requires a VideoMark account created via the VideoMark Telegram bot (`https://videomark.online`). VideoMark offers a free tier and optional paid plans via Telegram Stars; syncing notes to Obsidian is included without extra charge.
- **Data transmitted:** Only notes located inside your configured VideoMark root folder that carry a `videomark_id` property are ever synced. Unrelated notes in your vault are never read or uploaded. When two-way sync is enabled, only `note_title`, `folder_name`, `tags`, and `markdown_content` are sent back to VideoMark.
- **Credentials:** Your 90-day sync token is stored locally in the plugin's `data.json` inside your vault and sent solely as a `Bearer` token to your configured VideoMark server over HTTPS.

## Development

```bash
npm install
npm test
npm run lint
npm run build
```

For manual installation in a vault during development, copy `main.js`, `manifest.json`, and `styles.css` into `<YourVault>/.obsidian/plugins/videomark/`.

## License

MIT
