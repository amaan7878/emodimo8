/**
 * emodimo8 — Adsterra 9-Unit Ad Configuration
 *
 * You can either:
 *   Option A: Paste your Adsterra <script> tags directly into the labeled
 *             slots in index.html (#adsterra-728x90, #adsterra-320x50, etc.), OR
 *   Option B: Fill in the script URLs / invoke keys below and let this helper
 *             inject them automatically on page load.
 */
(function () {
  const ADSTERRA_SCRIPTS = {
    // 1. Popunder (TOP)
    popunderSrc: "",
    // 2. Social Bar (TOP)
    socialBarSrc: "",
    // 3. Native Banner (paste your Adsterra invoke.js URL + containerId)
    nativeBanner: {
      containerId: "",
      src: "",
    },
    // 4-9. Banner formats (key from Adsterra atOptions)
    banners: {
      "adsterra-728x90": { key: "", width: 728, height: 90, host: "" },
      "adsterra-468x60": { key: "", width: 468, height: 60, host: "" },
      "adsterra-320x50": { key: "", width: 320, height: 50, host: "" },
      "adsterra-300x250": { key: "", width: 300, height: 250, host: "" },
      "adsterra-160x600": { key: "", width: 160, height: 600, host: "" },
      "adsterra-160x300": { key: "", width: 160, height: 300, host: "" },
    },
  };

  function loadScript(src, parent) {
    if (!src) return;
    const s = document.createElement("script");
    s.type = "text/javascript";
    s.src = src;
    s.async = true;
    (parent || document.body).appendChild(s);
  }

  // Hide placeholder text if user manually pasted a script/iframe into a slot
  document.querySelectorAll(".ad-slot").forEach((slot) => {
    const hasCustomChild = Array.from(slot.children).some(
      (el) => !el.classList.contains("ad-placeholder")
    );
    if (hasCustomChild) {
      slot.classList.add("has-ad");
    }
  });

  if (ADSTERRA_SCRIPTS.popunderSrc) {
    loadScript(ADSTERRA_SCRIPTS.popunderSrc, document.head);
  }

  if (ADSTERRA_SCRIPTS.socialBarSrc) {
    loadScript(ADSTERRA_SCRIPTS.socialBarSrc, document.body);
  }

  if (ADSTERRA_SCRIPTS.nativeBanner.src && ADSTERRA_SCRIPTS.nativeBanner.containerId) {
    const nativeSlot = document.getElementById("adsterra-native-banner");
    if (nativeSlot) {
      const container = document.createElement("div");
      container.id = ADSTERRA_SCRIPTS.nativeBanner.containerId;
      nativeSlot.appendChild(container);
      nativeSlot.classList.add("has-ad");
      loadScript(ADSTERRA_SCRIPTS.nativeBanner.src, nativeSlot);
    }
  }

  Object.entries(ADSTERRA_SCRIPTS.banners).forEach(([slotId, cfg]) => {
    if (!cfg.key || !cfg.host) return;
    const slot = document.getElementById(slotId);
    if (!slot) return;
    slot.classList.add("has-ad");
    const inline = document.createElement("script");
    inline.type = "text/javascript";
    inline.text = `atOptions = { 'key': '${cfg.key}', 'format': 'iframe', 'height': ${cfg.height}, 'width': ${cfg.width}, 'params': {} };`;
    slot.appendChild(inline);
    loadScript(`//${cfg.host}/${cfg.key}/invoke.js`, slot);
  });
})();
