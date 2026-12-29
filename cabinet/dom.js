(() => {
  "use strict";

  const metadata = new WeakMap();
  const svgNamespace = "http://www.w3.org/2000/svg";

  function fragment(_attributes, ...children) {
    return children.flat(Infinity);
  }

  function element(tag, attributes, ...children) {
    if (typeof tag === "function") return tag(attributes ?? {}, ...children);
    const node =
      tag === "svg" || tag === "rect"
        ? document.createElementNS(svgNamespace, tag)
        : document.createElement(tag);
    const { key, ...props } = attributes ?? {};
    const events = {};
    for (const [name, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (name.startsWith("on")) {
        const event = name.slice(2).toLowerCase();
        events[event] = value;
        node.addEventListener(event, value);
      } else if (name === "style") {
        Object.assign(node.style, value);
      } else {
        const attribute = { className: "class", htmlFor: "for" }[name] ?? name;
        node.setAttribute(
          attribute,
          value === true && !name.startsWith("aria-") ? "" : value,
        );
      }
    }
    metadata.set(node, {
      key: key ?? node.getAttribute("class")?.match(/^tb-[\w-]+/)?.[0],
      events,
    });
    for (const child of children.flat(Infinity)) {
      if (child != null && typeof child !== "boolean") node.append(child);
    }
    return node;
  }

  function matches(current, next) {
    if (!current || current.nodeName !== next.nodeName) return false;
    return (
      metadata.get(current)?.key === metadata.get(next)?.key &&
      current.id === next.id
    );
  }

  function refresh(current, next) {
    if (current.nodeType === Node.TEXT_NODE) {
      if (current.data !== next.data) current.data = next.data;
      return;
    }
    // Sprites are immutable once their artwork, label and scale match.
    if (
      current.namespaceURI === svgNamespace &&
      current.dataset.sprite === next.dataset.sprite
    )
      return;

    for (const name of current.getAttributeNames()) {
      if (!next.hasAttribute(name)) current.removeAttribute(name);
    }
    for (const { name, value } of next.attributes) {
      if (current.getAttribute(name) !== value)
        current.setAttribute(name, value);
    }

    const before = metadata.get(current);
    const after = metadata.get(next);
    for (const [event, handler] of Object.entries(before.events))
      current.removeEventListener(event, handler);
    for (const [event, handler] of Object.entries(after.events))
      current.addEventListener(event, handler);
    metadata.set(current, after);
    if (current.type === "range" && current.value !== next.value)
      current.value = next.value;

    // The game runtime owns the canvas and controls inside this stable host.
    if (!current.hasAttribute("data-game-host")) reconcile(current, next.childNodes);
  }

  function reconcile(parent, desired) {
    const remaining = [...parent.childNodes];
    let anchor = parent.firstChild;
    for (const next of [...desired]) {
      const index = remaining.findIndex((node) => matches(node, next));
      if (index < 0) {
        parent.insertBefore(next, anchor);
        continue;
      }
      const [current] = remaining.splice(index, 1);
      if (current !== anchor) {
        // Remove stale predecessors without disconnecting an active input.
        while (anchor && anchor !== current && remaining.includes(anchor)) {
          const stale = anchor;
          anchor = anchor.nextSibling;
          remaining.splice(remaining.indexOf(stale), 1);
          stale.remove();
        }
        if (current !== anchor) parent.insertBefore(current, anchor);
      }
      refresh(current, next);
      anchor = current.nextSibling;
    }
    for (const node of remaining) node.remove();
  }

  function patch(root, content) {
    reconcile(root, [content]);
  }

  Object.assign(globalThis.ThunderBucket, { element, fragment, patch });
})();
