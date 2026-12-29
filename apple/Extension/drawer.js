(() => {
  const extension = globalThis.browser ?? globalThis.chrome;
  const existing = globalThis.thunderBucketDrawer;
  if (existing?.host.isConnected) {
    existing.open();
    return existing.ready;
  }

  const host = document.createElement("thunderbucket-arcade");
  host.style.setProperty("all", "initial", "important");
  host.style.setProperty("display", "contents", "important");
  const shadow = host.attachShadow({ mode: "closed" });
  const frame = document.createElement("iframe");
  const url = extension.runtime.getURL("cabinet/index.html?drawer");
  const address = new URL(url);
  const origin =
    address.origin === "null"
      ? `${address.protocol}//${address.host}`
      : address.origin;
  let finish;
  const ready = new Promise((resolve) => {
    finish = resolve;
  });
  const timeout = setTimeout(() => {
    detach();
    finish(false);
  }, 2500);
  frame.title = "ThunderBucket Arcade";
  frame.allowFullscreen = true;
  frame.src = url;
  Object.assign(frame.style, {
    position: "fixed",
    display: "block",
    border: "0",
    left: "auto",
    right: "0",
    bottom: "0",
    width: "min(100%, 480px)",
    height: "86dvh",
    zIndex: "2147483647",
    colorScheme: "normal",
    background: "transparent",
  });

  const applyLayout = (event) => {
    if (event.source !== frame.contentWindow || event.origin !== origin) return;
    const data = event.data;
    if (data?.type !== "thunderbucket:layout") return;
    clearTimeout(timeout);
    finish(true);
    const left = data.hand === "left";
    const launcher = data.shell === "launcher";
    const full = data.shell === "cabinet";
    const drawerHeight = Number.isFinite(data.drawer)
      ? Math.min(0.96, Math.max(0.55, data.drawer))
      : 0.86;
    const side = launcher ? (data.floating ? "10px" : "0") : "0";
    Object.assign(frame.style, {
      left: left ? side : "auto",
      right: left ? "auto" : side,
      top: launcher ? "40%" : "auto",
      bottom: launcher ? "auto" : "0",
      width: launcher
        ? data.floating
          ? "80px"
          : "56px"
        : full
          ? "100%"
          : "min(100%, 480px)",
      height: launcher
        ? "80px"
        : full
          ? "100dvh"
          : `${Math.round(drawerHeight * 100)}dvh`,
    });
  };

  const pageHide = (event) => {
    if (!event.persisted) detach();
  };
  const detach = () => {
    clearTimeout(timeout);
    window.removeEventListener("message", applyLayout);
    window.removeEventListener("pagehide", pageHide);
    host.remove();
  };
  window.addEventListener("message", applyLayout);
  window.addEventListener("pagehide", pageHide);
  shadow.append(frame);
  document.documentElement.append(host);
  globalThis.thunderBucketDrawer = {
    host,
    ready,
    open() {
      frame.contentWindow?.postMessage({ type: "thunderbucket:open" }, origin);
    },
  };
  return ready;
})();
