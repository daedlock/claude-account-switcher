# Account Switcher for Claude

![Floating account switcher](store/screenshot-1.png)

Switch between claude.ai and Claude Console (platform.claude.com) accounts with one click
instead of logging out and back in.

## How it works
claude.ai keeps you logged in through cookies (`sessionKey` and others). The extension saves
each account's claude.ai cookies, and when you switch it swaps them in and reloads your
claude.ai tabs. It never calls logout, because logging out ends that session on Claude's servers
and the saved copy would stop working.

## Install
1. Clone or download this repo
2. Open `chrome://extensions`
3. Turn on **Developer mode** (top right)
4. Click **Load unpacked** and pick this folder

## Use
1. Log in to your first account on claude.ai → open the extension → **Save current**
2. Click **+ Add account**. This saves the current account, clears the claude.ai cookies and
   opens the login page.
3. Log in to the next account → **Save current**. Repeat for more accounts.
4. From then on, click **Switch** on any account.

You can switch from the toolbar popup, or from the floating button in the bottom-right corner
of claude.ai and platform.claude.com. That button shows the current account's initial.

Double-click an account name in the popup to rename it. ✕ (click twice) removes a saved account.

## Notes
- **Claude in Chrome** keeps its own sign-in (OAuth tokens in its private storage, which no
  other extension can read or change). After switching, sign out and back in from its side
  panel and it will sign in as whichever account claude.ai is now on.
- **Don't press "Log out" in claude.ai** for an account you saved, because that kills the saved
  session. Use **+ Add account** instead. If a saved session expires, log in to that account
  again and press **Save current**. It updates the existing entry by email.
- Before each switch, the extension re-saves the outgoing account's cookies, so sessions stay fresh.
- Saved cookies live in `chrome.storage.local` on this machine, unencrypted. Anyone with access to
  your Chrome profile can read them, just like Chrome's own cookie store.

## Publishing
`./scripts/package.sh` builds the Chrome Web Store upload zip in `dist/`. The store listing text,
permission justifications and images are in [`store/`](store/listing.md). The privacy policy is
in [PRIVACY.md](PRIVACY.md).

Not affiliated with or endorsed by Anthropic.

MIT licensed.
