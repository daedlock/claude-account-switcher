import { SERVICES, serviceForHost, migrate } from "./core.js";

const $ = (id) => document.getElementById(id);
let svc = "claude";

async function call(type, extra = {}) {
  const r = await chrome.runtime.sendMessage({ type, svc, ...extra });
  if (!r?.ok) throw new Error(r?.error || "Extension error");
  return r.data;
}

function setStatus(t) { $("status").textContent = t; }

function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

async function render() {
  const { accounts, active } = await call("list");
  const list = $("list");
  list.innerHTML = "";

  if (!accounts.length) {
    list.innerHTML = `<div class="empty">No saved accounts yet.<br>Log in on ${SERVICES[svc].site}, then click “Save current”.</div>`;
  }

  for (const p of accounts) {
    const li = document.createElement("li");
    if (p.id === active) li.className = "active";

    const info = document.createElement("div");
    info.className = "info";
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = p.label;
    label.title = "Double-click to rename";
    label.ondblclick = () => {
      label.contentEditable = "true";
      label.focus();
      document.getSelection().selectAllChildren(label);
    };
    label.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); label.blur(); } };
    label.onblur = () => { label.contentEditable = "false"; call("rename", { id: p.id, label: label.textContent }); };
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = [p.email !== p.label ? p.email : null, `saved ${ago(p.savedAt)}`].filter(Boolean).join(" · ");
    info.append(label, meta);

    const sw = document.createElement("button");
    sw.textContent = p.id === active ? "Active" : "Switch";
    sw.disabled = p.id === active;
    if (p.id !== active) sw.className = "primary";
    sw.onclick = async () => {
      setStatus("Switching…");
      await call("switch", { id: p.id });
      window.close();
    };

    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.title = "Remove";
    del.onclick = async () => {
      if (del.classList.contains("confirm")) { await call("remove", { id: p.id }); return render(); }
      del.classList.add("confirm");
      del.textContent = "Sure?";
      setTimeout(() => { del.classList.remove("confirm"); del.textContent = "✕"; }, 3000);
    };

    li.append(info, sw, del);
    list.append(li);
  }
}

async function showCurrent() {
  const mine = svc;
  $("current").textContent = "Checking…";
  const me = await call("whoami");
  if (mine !== svc) return; // user flipped tabs meanwhile
  $("current").textContent = me?.email ? `Logged in as ${me.email}` : me ? "Logged in" : "Not logged in";
}

async function selectService(name) {
  svc = name;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.svc === svc));
  $("title").textContent = SERVICES[svc].title;
  setStatus("");
  chrome.storage.local.set({ lastService: svc });
  render();
  showCurrent();
}

// Open on the service of the current tab, else the last one used.
async function pickInitialService() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const fromTab = tab?.url ? serviceForHost(new URL(tab.url).hostname) : null;
  if (fromTab) return fromTab;
  const { lastService } = await chrome.storage.local.get("lastService");
  return SERVICES[lastService] ? lastService : "claude";
}

$("save").onclick = async () => {
  setStatus("Saving…");
  const id = await call("save");
  setStatus(id ? "Saved." : "You're not logged in.");
  render();
};
$("add").onclick = async () => {
  setStatus("Saving current account…");
  await call("add");
  window.close();
};
document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => selectService(b.dataset.svc)));

migrate().then(pickInitialService).then(selectService);
