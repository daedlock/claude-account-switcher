// Account storage and cookie swapping, shared by the popup and the background worker.

export const SERVICES = {
  claude: {
    title: "Claude.ai accounts",
    site: "claude.ai",
    domains: ["claude.ai"],
    tabs: ["https://claude.ai/*", "https://*.claude.ai/*"],
    home: "https://claude.ai/new",
    login: "https://claude.ai/login",
    api: "https://claude.ai/api/account",
  },
  console: {
    title: "Console accounts",
    site: "platform.claude.com",
    // console.anthropic.com now redirects to platform.claude.com
    domains: ["claude.com", "anthropic.com"],
    tabs: ["https://platform.claude.com/*", "https://console.anthropic.com/*"],
    home: "https://platform.claude.com/",
    login: "https://platform.claude.com/login",
    api: "https://platform.claude.com/api/account",
  },
};

export function serviceForHost(host) {
  if (/(^|\.)claude\.ai$/.test(host)) return "claude";
  if (/(^|\.)(claude\.com|anthropic\.com)$/.test(host)) return "console";
  return null;
}

// ---------- storage ----------
const pKey = (svc) => `profiles_${svc}`;
const aKey = (svc) => `active_${svc}`;

export async function load(svc) {
  const r = await chrome.storage.local.get([pKey(svc), aKey(svc)]);
  return { profiles: r[pKey(svc)] || {}, active: r[aKey(svc)] || null };
}

function persist(svc, { profiles, active }) {
  const o = {};
  if (profiles !== undefined) o[pKey(svc)] = profiles;
  if (active !== undefined) o[aKey(svc)] = active;
  return chrome.storage.local.set(o);
}

// v1.0 stored claude.ai accounts under "profiles"/"active"
export async function migrate() {
  const old = await chrome.storage.local.get(["profiles", "active"]);
  if (!old.profiles) return;
  await chrome.storage.local.set({ profiles_claude: old.profiles, active_claude: old.active || null });
  await chrome.storage.local.remove(["profiles", "active"]);
}

// ---------- cookies ----------
async function getCookies(svc) {
  const all = await Promise.all(SERVICES[svc].domains.map((domain) => chrome.cookies.getAll({ domain })));
  return all.flat();
}
const cookieUrl = (c) => `https://${c.domain.replace(/^\./, "")}${c.path}`;

async function clearCookies(svc) {
  for (const c of await getCookies(svc)) {
    const d = { url: cookieUrl(c), name: c.name, storeId: c.storeId };
    if (c.partitionKey) d.partitionKey = c.partitionKey;
    await chrome.cookies.remove(d);
  }
}

async function restoreCookies(cookies) {
  const now = Date.now() / 1000;
  for (const c of cookies) {
    if (c.expirationDate && c.expirationDate < now) continue;
    const d = {
      url: cookieUrl(c), name: c.name, value: c.value, path: c.path,
      secure: c.secure, httpOnly: c.httpOnly,
    };
    if (!c.hostOnly) d.domain = c.domain;
    if (c.sameSite && c.sameSite !== "unspecified") d.sameSite = c.sameSite;
    if (!c.session && c.expirationDate) d.expirationDate = c.expirationDate;
    if (c.partitionKey) d.partitionKey = c.partitionKey;
    try { await chrome.cookies.set(d); } catch (e) { console.warn("cookie restore failed", c.name, e); }
  }
}

// ---------- account detection ----------
export async function whoAmI(svc) {
  try {
    const r = await fetch(SERVICES[svc].api, { credentials: "include" });
    if (!r.ok) return null;
    const j = await r.json();
    const email = j.email_address || j.email || j.account?.email_address || null;
    const name = j.full_name || j.display_name || j.name || j.account?.full_name || null;
    return email || name ? { email, name } : null;
  } catch { return null; }
}

// ---------- actions ----------

// Saves the browser's current session into a profile (matched by email,
// falling back to the active profile). Returns the profile id, or null if logged out.
export async function saveCurrent(svc) {
  const cookies = await getCookies(svc);
  const me = await whoAmI(svc);
  if (!me && !cookies.some((c) => c.name === "sessionKey")) return null;
  const state = await load(svc);

  let id = me?.email && Object.values(state.profiles).find((p) => p.email === me.email)?.id;
  if (!id && !me?.email && state.active) id = state.active;
  if (!id) id = crypto.randomUUID();

  const prev = state.profiles[id] || {};
  state.profiles[id] = {
    id,
    label: prev.label || me?.name || me?.email || `Account ${Object.keys(state.profiles).length + 1}`,
    email: me?.email || prev.email || null,
    cookies,
    savedAt: Date.now(),
  };
  state.active = id;
  await persist(svc, state);
  return id;
}

async function reloadTabs(svc) {
  const tabs = await chrome.tabs.query({ url: SERVICES[svc].tabs });
  if (tabs.length) for (const t of tabs) chrome.tabs.reload(t.id);
  else chrome.tabs.create({ url: SERVICES[svc].home });
}

export async function switchTo(svc, id) {
  await saveCurrent(svc); // keep the outgoing account's refreshed cookies
  const { profiles } = await load(svc);
  const target = profiles[id];
  if (!target) throw new Error("Unknown account");
  await clearCookies(svc);
  await restoreCookies(target.cookies);
  await persist(svc, { active: id });
  await chrome.storage.local.set({ justSwitched: { svc, label: target.label, at: Date.now() } });
  await reloadTabs(svc);
}

export async function addAccount(svc) {
  await saveCurrent(svc);
  await clearCookies(svc); // drop cookies locally — do NOT hit logout, that kills the saved session
  await persist(svc, { active: null });
  const [tab] = await chrome.tabs.query({ url: SERVICES[svc].tabs });
  if (tab) await chrome.tabs.update(tab.id, { url: SERVICES[svc].login, active: true });
  else await chrome.tabs.create({ url: SERVICES[svc].login });
}

export async function removeProfile(svc, id) {
  const state = await load(svc);
  delete state.profiles[id];
  if (state.active === id) state.active = null;
  await persist(svc, state);
}

export async function rename(svc, id, label) {
  const { profiles } = await load(svc);
  if (!profiles[id] || !label.trim()) return;
  profiles[id].label = label.trim();
  await persist(svc, { profiles });
}

// Accounts without their cookies — what the UI needs.
export async function listAccounts(svc) {
  const { profiles, active } = await load(svc);
  const accounts = Object.values(profiles)
    .map(({ id, label, email, savedAt }) => ({ id, label, email, savedAt }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return { accounts, active };
}
