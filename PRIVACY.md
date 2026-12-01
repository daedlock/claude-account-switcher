# Privacy Policy — Account Switcher for Claude

_Last updated: December 1, 2026_

Account Switcher for Claude ("the extension") lets you switch between your own claude.ai and
Claude Console accounts in Chrome.

## What the extension stores
- **Login cookies** for claude.ai, claude.com and anthropic.com, one copy for each account you
  save. Switching accounts swaps these cookies.
- **Account labels**: the name and email shown for each saved account, read from the site's
  own account endpoint while you're logged in.
- Small preferences, such as which tab of the popup you used last.

Everything is kept in `chrome.storage.local` in your Chrome profile, on your device only.

## What the extension does not do
- It does not send your data anywhere. It has no server, analytics or tracking.
- It only makes network requests to claude.ai and platform.claude.com, to see which account
  you're logged in to.
- It does not read page content, conversations or any other site's data.
- It does not sell or share data with anyone.

## Removing your data
Remove a saved account with the ✕ button in the popup. Uninstalling the extension deletes
everything it stored.

## Security note
Saved cookies give access to those accounts. They are kept unencrypted in your Chrome profile,
the same way Chrome keeps its own cookies. Anyone with access to your computer account could
read them.

## Contact
Open an issue at https://github.com/daedlock/claude-account-switcher/issues

This extension is not affiliated with or endorsed by Anthropic.
