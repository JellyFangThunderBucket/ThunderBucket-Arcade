(() => {
  "use strict";

  const existing = globalThis.thunderBucketLauncher;
  if (existing?.host.isConnected) {
    if (existing.ready) existing.button.focus({ preventScroll: true });
    return existing.started;
  }

  const extension = globalThis.browser ?? globalThis.chrome;
  const url = new URL(
    extension?.runtime?.getURL
      ? extension.runtime.getURL("cabinet/index.html?drawer")
      : "./index.html?drawer",
    location.href,
  );
  const origin =
    url.origin === "null" ? `${url.protocol}//${url.host}` : url.origin;
  const host = document.createElement("thunderbucket-arcade");
  host.style.setProperty("all", "initial", "important");
  host.style.setProperty("display", "contents", "important");
  const shadow = host.attachShadow({ mode: "closed" });
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    .dock {
      --near: max(12px, env(safe-area-inset-right));
      --far: max(12px, env(safe-area-inset-left));
      --bottom: max(12px, env(safe-area-inset-bottom));
      --top: max(12px, env(safe-area-inset-top));
      --button: 52px;
      --lift: calc(var(--bottom) + var(--button) + 10px);
      --ink: #293652;
      --cream: #f9f5e6;
      position: fixed;
      z-index: 2147483647;
      right: var(--near);
      bottom: var(--bottom);
      width: var(--button);
      height: var(--button);
      color-scheme: light;
    }

    .dock[data-hand="left"] {
      left: var(--far);
      right: auto;
    }

    button {
      all: unset;
      box-sizing: border-box;
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      border: 3px solid var(--ink);
      background: var(--cream);
      box-shadow: inset 0 2px #fffdf5, 3px 3px var(--ink);
      cursor: pointer;
      touch-action: manipulation;
    }

    button[aria-expanded="true"] {
      background: #edd69f;
    }

    button:focus-visible {
      outline: 3px solid #b67d26;
      outline-offset: 2px;
    }

    button:active {
      transform: translate(2px, 2px);
      box-shadow: 1px 1px var(--ink);
    }

    .bucket {
      width: 28px;
      height: 29px;
      display: grid;
      place-items: center;
      position: relative;
      background: var(--ink);
      clip-path: polygon(0 0, 100% 0, 100% 24%, 88% 24%, 76% 100%, 24% 100%, 12% 24%, 0 24%);
    }

    .bucket::before {
      content: "";
      position: absolute;
      inset: 5px 6px 4px;
      background: linear-gradient(90deg, #d6e1f1 0 25%, var(--cream) 25%);
      clip-path: polygon(0 0, 100% 0, 80% 100%, 20% 100%);
    }

    .bucket::after {
      content: "";
      position: relative;
      width: 15px;
      height: 19px;
      background: #d59b31;
      clip-path: polygon(55% 0, 86% 0, 61% 40%, 100% 40%, 31% 100%, 44% 57%, 0 57%);
    }

    iframe {
      position: fixed;
      bottom: var(--lift);
      right: var(--near);
      width: min(460px, calc(100vw - var(--near) - var(--far)));
      height: min(720px, calc(100dvh - var(--lift) - var(--top)));
      display: block;
      box-sizing: border-box;
      border: 3px solid var(--ink);
      box-shadow: 4px 4px 0 var(--ink);
      background: var(--cream);
    }

    .dock[data-hand="left"] iframe {
      left: var(--far);
      right: auto;
    }

    [hidden] { display: none; }
  `);
  shadow.adoptedStyleSheets = [styles];

  const dock = document.createElement("div");
  dock.className = "dock";
  dock.hidden = true;
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-controls", "thunderbucket-drawer");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Open ThunderBucket Arcade");
  const icon = document.createElement("span");
  icon.className = "bucket";
  icon.setAttribute("aria-hidden", "true");
  button.append(icon);
  const frame = document.createElement("iframe");
  frame.id = "thunderbucket-drawer";
  frame.title = "ThunderBucket Arcade drawer";
  frame.src = url.href;
  frame.hidden = true;

  let complete;
  let open = false;
  const started = new Promise((resolve) => {
    complete = resolve;
  });
  const launcher = { host, button, ready: false, started };

  function detach() {
    clearTimeout(timeout);
    window.removeEventListener("message", applyLayout);
    window.removeEventListener("pagehide", pageHide);
    host.remove();
    complete(false);
  }

  function pageHide(event) {
    if (!event.persisted) detach();
  }

  function applyLayout(event) {
    if (event.source !== frame.contentWindow || event.origin !== origin) return;
    const state = event.data;
    if (
      state?.type !== "thunderbucket:layout" ||
      typeof state.open !== "boolean"
    )
      return;
    clearTimeout(timeout);
    dock.hidden = false;
    launcher.ready = true;
    complete(true);
    dock.dataset.hand = state.hand === "left" ? "left" : "right";
    const focusWasInside =
      document.activeElement === host && shadow.activeElement === frame;
    open = state.open;
    frame.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute(
      "aria-label",
      `${open ? "Close" : "Open"} ThunderBucket Arcade`,
    );
    if (!open && focusWasInside) button.focus({ preventScroll: true });
  }

  button.addEventListener("click", (event) => {
    event.stopPropagation();
    frame.contentWindow?.postMessage(
      { type: "thunderbucket:toggle", open: !open },
      origin,
    );
  });

  const timeout = setTimeout(detach, 4000);
  window.addEventListener("message", applyLayout);
  window.addEventListener("pagehide", pageHide);
  dock.append(button, frame);
  shadow.append(dock);
  document.documentElement.append(host);
  globalThis.thunderBucketLauncher = launcher;
  return started;
})();
