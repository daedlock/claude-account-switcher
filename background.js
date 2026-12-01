import * as core from "./core.js";

chrome.runtime.onInstalled.addListener(() => core.migrate());

// Requests from the popup and the floating menu. Running here (not in the popup)
// means a switch finishes even when the popup closes mid-way.
const handlers = {
  list: ({ svc }) => core.listAccounts(svc),
  switch: ({ svc, id }) => core.switchTo(svc, id),
  save: ({ svc }) => core.saveCurrent(svc),
  add: ({ svc }) => core.addAccount(svc),
  whoami: ({ svc }) => core.whoAmI(svc),
  remove: ({ svc, id }) => core.removeProfile(svc, id),
  rename: ({ svc, id, label }) => core.rename(svc, id, label),
};

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const fn = handlers[msg?.type];
  if (!fn || !core.SERVICES[msg.svc]) return;
  Promise.resolve(fn(msg))
    .then((data) => reply({ ok: true, data }))
    .catch((e) => reply({ ok: false, error: String(e?.message || e) }));
  return true;
});
