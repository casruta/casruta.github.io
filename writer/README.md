# Writing desk

Open `/write/` on the HTTPS site. The page is intentionally unlisted. It has no analytics, external assets, public feed entry or automatic article submission.

1. Enter the separately issued passcode. Keep it in a password manager.
2. Write a title, optional subtitle and body. Select words to format or link them. The toolbar scrolls on small screens. Use Ctrl or Command with K to add a link, or S to save now.
3. Open **Drafts** to create a new article or switch between saved pieces. **Preview** renders the exported Markdown with the site's typography. **Lock** clears the open desk. It also locks after 15 minutes without activity.
4. Select **Send article**. Review the URL and choose whether to mark the piece as human-written. **Copy & open GitHub** puts the complete Markdown on the clipboard and opens the new file in `casruta/casruta.github.io` under `src/posts/`. Paste, review the filename, and commit to main to trigger the site's publishing workflow. Choose a unique filename for each new article. If the popup is blocked, use the displayed link. GitHub requires its own sign-in and write permission.
5. **Download .md** saves an unencrypted file. Devices with native sharing can also send a copy through the share sheet. Where file sharing is unavailable, the share sheet uses plain text.

## Privacy and recovery

GitHub Pages serves static files. Anyone can inspect the client code and bypass the visual gate. The random passcode derives the local encryption key. The public verifier alone cannot decrypt drafts or grant GitHub write access. No GitHub token, passcode or plaintext drafts belong in this repository. The editor opens GitHub with the filename only. Clipboard, downloads and shared copies leave encrypted storage.

The encrypted collection stays in this browser profile on this origin. It does not sync. Export before using another device, clearing site data, using a private window or rotating credentials. If storage is full or a second tab saves first, preserve your changes with **Download .md** before reloading. Use a trusted browser and site. Same-origin scripts or extensions with access to an unlocked desk could read your work.

To rotate, first export all drafts, keep the old code securely, and verify your exports. Run `node scripts/rotate-writer-code.mjs /absolute/private/unused-file.txt` outside the public output path, with a destination outside this checkout. Deploy the generated verifier. After preserving a backup, remove only the browser's `casruta-writer-v1` storage entry to start a fresh collection. Old drafts still require the old code and verifier. Rotation does not revoke access to previously captured encrypted data.

## Local checks

Use the site's documented report snapshots, run `npm ci`, `npm test` and `npm run build`, then serve `_site` on localhost. Web Crypto requires a secure context. Only `writer/index.html` is copied to the writing route. Styles, scripts and fonts use the site's existing asset paths.
