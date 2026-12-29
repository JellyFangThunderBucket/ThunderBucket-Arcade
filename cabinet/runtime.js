(() => {
  "use strict";
  const Arcade = (globalThis.ThunderBucket ??= {});
  const { cartridgeById } = Arcade;
  const extras = [];
  let active = null;
  const pauseListeners = new Set();
  function registerCartridge(cartridge) {
    const { id, installed, create } = cartridge;
    if (typeof id !== "string" || !/^[a-z0-9-]{1,48}$/.test(id)) {
      throw new TypeError("Invalid cartridge identifier");
    }
    if (
      extras.some((item) => item.id === id) ||
      (cartridgeById(id) && !(installed && typeof create === "function"))
    ) {
      throw new Error(`Cartridge already registered: ${id}`);
    }
    extras.push(cartridge);
  }
  function listRegistered() {
    return [...extras];
  }
  /** Test-only reset so registry checks do not leak between cases. */
  function clearRegistered() {
    extras.splice(0, extras.length);
  }
  function inspectCartridge(id) {
    const found = extras.find((item) => item.id === id) ?? cartridgeById(id);
    if (!found) return { ok: false, reason: "missing" };
    if (!found.installed || typeof found.create !== "function") {
      return { ok: false, reason: "not-installed" };
    }
    return { ok: true, cartridge: found };
  }

  function loadCartridge(id, ctx) {
    if (active) return { ok: false, reason: "busy" };
    const result = inspectCartridge(id);
    if (!result.ok) return result;
    active = { id, session: null };
    try {
      const session = result.cartridge.create(ctx);
      active.session = session;
      return { ok: true, session };
    } catch (error) {
      active = null;
      throw error;
    }
  }
  function releaseActive() {
    if (!active?.session) return;
    try {
      active.session.stop();
    } finally {
      active = null;
    }
  }
  function activeCartridgeId() {
    return active?.id ?? null;
  }
  function notifyPause() {
    for (const fn of pauseListeners) fn();
  }
  function onCabinetPause(fn) {
    pauseListeners.add(fn);
    return () => pauseListeners.delete(fn);
  }

  Object.assign(Arcade, {
    registerCartridge,
    listRegistered,
    clearRegistered,
    inspectCartridge,
    loadCartridge,
    releaseActive,
    activeCartridgeId,
    notifyPause,
    onCabinetPause,
  });
})();
