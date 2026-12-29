const extension = globalThis.browser ?? globalThis.chrome;
const status = document.getElementById("status");
const drawer = document.getElementById("drawer");

drawer.addEventListener("click", async () => {
  drawer.disabled = true;
  try {
    const [tab] = await extension.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.id == null) throw new Error("No active tab");
    const [injection] = await extension.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["cabinet/launcher.js"],
    });
    if (injection?.result === false)
      throw new Error("The drawer did not start");
    window.close();
  } catch {
    status.textContent =
      "This page blocks the drawer. Open the cabinet in its own tab.";
    drawer.disabled = false;
  }
});

document.getElementById("tab").addEventListener("click", async () => {
  try {
    await extension.tabs.create({
      url: extension.runtime.getURL("cabinet/index.html"),
    });
    window.close();
  } catch {
    status.textContent = "Safari could not open the cabinet tab.";
  }
});
