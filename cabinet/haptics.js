(() => {
  "use strict";
  const Arcade = (globalThis.ThunderBucket ??= {});
  const PATTERNS = {
    selection: [12],
    confirm: [18, 30, 18],
    coin: [10, 28, 22, 28, 32],
    warning: [36, 40, 36],
    achievement: [12, 28, 12, 28, 30],
    record: [20, 36, 20, 36, 44],
  };
  function nativeHandler() {
    const webkit = window.webkit;
    return webkit?.messageHandlers?.haptic ?? null;
  }
  function hapticSupport() {
    const vibrate =
      typeof navigator !== "undefined" &&
      typeof navigator.vibrate === "function";
    return { native: !!nativeHandler(), vibrate, visual: true };
  }
  function pulse(kind, enabled) {
    const support = hapticSupport();
    if (!enabled) return support;
    const pattern = PATTERNS[kind];
    try {
      nativeHandler()?.postMessage({ pattern: kind, ms: pattern });
    } catch {
      /* bridge missing or refused */
    }
    if (support.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch {
        /* some browsers throw when blocked */
      }
    }
    return support;
  }
  function hapticLabel(support) {
    if (support.native) return "Native haptic bridge is present.";
    if (support.vibrate)
      return "This browser exposes the Vibration API. iOS Safari usually does not.";
    return "No haptic hardware path here. The cabinet uses a visual pulse and sound instead.";
  }

  Object.assign(Arcade, { hapticSupport, pulse, hapticLabel });
})();
