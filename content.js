// Floating account switcher on claude.ai and platform.claude.com.
(() => {
  if (window.top !== window || document.getElementById("cas-root")) return;

  const host = location.hostname;
  const svc = /(^|\.)claude\.ai$/.test(host) ? "claude" : "console";

  const call = async (type, extra = {}) => {
    const r = await chrome.runtime.sendMessage({ type, svc, ...extra });
    if (!r?.ok) throw new Error(r?.error || "Extension error");
    return r.data;
  };

  const root = document.createElement("div");
  root.id = "cas-root";
  const shadow = root.attachShadow({ mode: "closed" });
  shadow.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
  .wrap {
    --bg: #ffffff; --fg: #1f1e1d; --muted: #73726c; --line: rgba(31,30,29,.12);
    --hover: rgba(31,30,29,.05); --accent: #c96442; --shadow: 0 8px 30px rgba(0,0,0,.12), 0 1px 3px rgba(0,0,0,.08);
    position: fixed; right: 20px; bottom: 20px; z-index: 2147483646;
    display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
  }
  .wrap.dark {
    --bg: #30302e; --fg: #f5f4ee; --muted: #a6a39b; --line: rgba(255,255,255,.1);
    --hover: rgba(255,255,255,.06); --shadow: 0 8px 30px rgba(0,0,0,.45);
  }
  .fab {
    width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--line);
    background: var(--bg); color: var(--fg); box-shadow: var(--shadow); cursor: pointer;
    display: grid; place-items: center; font-size: 13px; font-weight: 600;
    opacity: .7; transition: opacity .15s, transform .15s;
  }
  .fab:hover, .fab.open { opacity: 1; transform: scale(1.06); }
  .fab svg { width: 16px; height: 16px; }
  .menu {
    width: 260px; background: var(--bg); color: var(--fg); border: 1px solid var(--line);
    border-radius: 12px; box-shadow: var(--shadow); padding: 6px; font-size: 13px;
    transform-origin: bottom right; animation: pop .14s ease-out;
  }
  .menu[hidden] { display: none; }
  @keyframes pop { from { opacity: 0; transform: scale(.96) translateY(4px); } }
  .head { padding: 6px 8px 8px; color: var(--muted); font-size: 11px; letter-spacing: .02em; }
  .row {
    display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 8px;
    border: 0; background: none; color: inherit; text-align: left; border-radius: 8px; cursor: pointer; font-size: 13px;
  }
  .row:hover { background: var(--hover); }
  .row:disabled { cursor: default; }
  .row:disabled:hover { background: none; }
  .av {
    width: 26px; height: 26px; border-radius: 50%; flex: none; display: grid; place-items: center;
    font-size: 11px; font-weight: 600; color: #fff;
  }
  .txt { flex: 1; min-width: 0; }
  .name, .mail { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .name { font-weight: 500; }
  .mail { color: var(--muted); font-size: 11px; }
  .check { color: var(--accent); flex: none; width: 16px; height: 16px; }
  .sep { height: 1px; background: var(--line); margin: 6px 2px; }
  .icon { width: 26px; height: 26px; flex: none; display: grid; place-items: center; color: var(--muted); }
  .icon svg { width: 15px; height: 15px; }
  .empty { padding: 4px 8px 8px; color: var(--muted); font-size: 12px; line-height: 1.4; }
  .busy { pointer-events: none; opacity: .6; }
  .toast {
    background: var(--bg); color: var(--fg); border: 1px solid var(--line); box-shadow: var(--shadow);
    border-radius: 10px; padding: 10px 12px; font-size: 12.5px; max-width: 280px; line-height: 1.4;
    animation: pop .2s ease-out;
  }
  .toast small { display: block; color: var(--muted); margin-top: 4px; font-size: 11.5px; }
</style>
<div class="wrap">
  <div class="menu" hidden></div>
  <button class="fab" title="Switch account" aria-label="Switch account"></button>
</div>`;

  const wrap = shadow.querySelector(".wrap");
  const fab = shadow.querySelector(".fab");
  const menu = shadow.querySelector(".menu");

  const ICON = {
    swap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4"/><path d="M3 8h13"/><path d="m17 20 4-4-4-4"/><path d="M21 16H8"/></svg>`,
    check: `<svg class="check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>`,
  };

  const COLORS = ["#c96442", "#5a7fbf", "#4f9a6f", "#a3609e", "#c2913a", "#4b8f9c", "#8a6bc2"];
  const colorFor = (s) => COLORS[[...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % COLORS.length];
  const initial = (s) => (s.trim()[0] || "?").toUpperCase();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  // Follow claude.ai's own light/dark mode, falling back to the OS setting.
  function syncTheme() {
    const el = document.documentElement;
    const mode = el.dataset.mode || el.dataset.theme || (el.classList.contains("dark") ? "dark" : "");
    const dark = mode ? mode === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    wrap.classList.toggle("dark", dark);
  }
  syncTheme();
  new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-mode", "data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncTheme);

  let state = { accounts: [], active: null };

  function paintFab() {
    const cur = state.accounts.find((a) => a.id === state.active);
    if (cur) {
      fab.innerHTML = esc(initial(cur.label));
      fab.style.background = colorFor(cur.email || cur.label);
      fab.style.color = "#fff";
      fab.style.borderColor = "transparent";
      fab.title = `${cur.label} — switch account`;
    } else {
      fab.innerHTML = ICON.swap;
      fab.style.background = fab.style.color = fab.style.borderColor = "";
      fab.title = "Switch account";
    }
  }

  function paintMenu() {
    const rows = state.accounts.map((a) => `
      <button class="row" data-id="${esc(a.id)}" ${a.id === state.active ? "disabled" : ""}>
        <span class="av" style="background:${colorFor(a.email || a.label)}">${esc(initial(a.label))}</span>
        <span class="txt"><div class="name">${esc(a.label)}</div>${a.email && a.email !== a.label ? `<div class="mail">${esc(a.email)}</div>` : ""}</span>
        ${a.id === state.active ? ICON.check : ""}
      </button>`).join("");
    menu.innerHTML = `
      <div class="head">${svc === "claude" ? "CLAUDE ACCOUNTS" : "CONSOLE ACCOUNTS"}</div>
      ${rows || `<div class="empty">No saved accounts yet. Save this one to get started.</div>`}
      <div class="sep"></div>
      <button class="row" data-act="add"><span class="icon">${ICON.plus}</span><span class="txt">Add another account</span></button>
      <button class="row" data-act="save"><span class="icon">${ICON.save}</span><span class="txt">Save current session</span></button>`;
  }

  async function refresh() {
    try { state = await call("list"); } catch { /* extension reloaded; keep last state */ }
    paintFab();
    if (!menu.hidden) paintMenu();
  }

  function toggle(open = menu.hidden) {
    menu.hidden = !open;
    fab.classList.toggle("open", open);
    if (open) { paintMenu(); refresh(); }
  }

  fab.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });

  menu.addEventListener("click", async (e) => {
    e.stopPropagation();
    const row = e.target.closest(".row");
    if (!row || row.disabled) return;
    menu.classList.add("busy");
    try {
      if (row.dataset.id) await call("switch", { id: row.dataset.id }); // page reloads
      else if (row.dataset.act === "add") await call("add");
      else if (row.dataset.act === "save") {
        const id = await call("save");
        toast(id ? "Session saved." : "You're not logged in.");
        await refresh();
      }
    } catch (err) {
      toast(`Couldn't do that: ${err.message}`);
    } finally {
      menu.classList.remove("busy");
    }
  });

  document.addEventListener("click", () => !menu.hidden && toggle(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && !menu.hidden && toggle(false));

  function toast(html, ms = 3500) {
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = html;
    wrap.insertBefore(t, menu);
    setTimeout(() => t.remove(), ms);
  }

  // Confirm a switch that just happened (the page reloads as part of it).
  chrome.storage.local.get("justSwitched").then(({ justSwitched: j }) => {
    if (!j || j.svc !== svc || Date.now() - j.at > 20000) return;
    chrome.storage.local.remove("justSwitched");
    const note = svc === "claude"
      ? `<small>Claude in Chrome keeps its own sign-in. To move it to this account, sign out and back in from its side panel.</small>`
      : "";
    toast(`Switched to <b>${esc(j.label)}</b>${note}`, note ? 7000 : 3500);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes[`profiles_${svc}`] || changes[`active_${svc}`]) refresh();
  });

  (document.body || document.documentElement).append(root);
  refresh();
})();
