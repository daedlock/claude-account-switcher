# Chrome Web Store listing

Paste these fields into the Chrome Web Store developer dashboard.

## Name
Account Switcher for Claude

## Summary (132 chars max)
Switch between claude.ai and Claude Console accounts in one click, without logging out. Not affiliated with Anthropic.

## Category
Productivity → Tools

## Description
Use several Claude accounts (work, personal, team) without logging out and back in.

Account Switcher for Claude saves each account's login and swaps between them in one click,
from the toolbar or from a small floating button on claude.ai.

• One-click switching on claude.ai and the Claude Console (platform.claude.com)
• Floating switcher on the page, which follows Claude's light and dark mode
• Accounts are detected and named automatically, and you can rename them
• Sessions stay fresh: the account you switch away from is saved again first
• Private: everything stays in your browser. No servers, no analytics.

How to use it
1. Log in to your first account and click "Save current".
2. Click "Add account", log in to the next one and save it.
3. Switch whenever you want.

Tip: don't use Claude's own "Log out" on a saved account, because that ends the saved session.
Use "Add account" instead.

Claude in Chrome keeps its own sign-in. After switching, sign out and back in from its side
panel to move it to the new account.

This is an independent project. It is not affiliated with or endorsed by Anthropic.
Open source: https://github.com/daedlock/claude-account-switcher

## Single purpose
Lets the user switch between their own Claude accounts (claude.ai and Claude Console) by saving
and restoring each account's login cookies.

## Permission justifications
- **cookies**: Read, save and restore the login cookies for claude.ai, claude.com and
  anthropic.com. This is how an account switch works.
- **storage**: Keep the saved accounts and their cookies locally on the user's device.
- **tabs**: Reload open Claude tabs after a switch, and open the login page when adding an
  account.
- **Host permissions (claude.ai, claude.com, anthropic.com)**: Needed to access those sites'
  cookies, to read which account is logged in, and to show the floating switcher on those
  sites only.

## Remote code
No. All code ships in the package.

## Data usage (privacy tab)
- Collects: Authentication information (login cookies), and personally identifiable
  information (the account email and name, used only as labels).
- All data stays on the user's device and is never transferred.
- Certify: not sold, not used for unrelated purposes, not used for creditworthiness.

## Privacy policy URL
https://github.com/daedlock/claude-account-switcher/blob/master/PRIVACY.md

## Assets
- Icon: `icons/icon-128.png`
- Screenshots (1280×800): `store/screenshot-1.png`, `store/screenshot-2.png`
- Small promo tile (440×280): `store/promo-small.png`
