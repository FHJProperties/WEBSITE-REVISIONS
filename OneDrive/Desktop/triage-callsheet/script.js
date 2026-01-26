(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);

  function setBindText(bindName, value) {
    const safe = (value && String(value).trim().length) ? String(value).trim() : null;
    const fallback = bindName === "sellerName" ? "[seller]" : "[address]";
    document.querySelectorAll(`[data-bind="${bindName}"]`).forEach((el) => {
      el.textContent = safe ? safe : fallback;
    });
  }

  function updateScriptBindings() {
    setBindText("sellerName", byId("sellerName")?.value);
    setBindText("propertyAddress", byId("propertyAddress")?.value);
  }

  function toggleBranch(id, show) {
    const el = byId(id);
    if (!el) return;
    el.hidden = !show;
  }

  function branchingLogic() {
    const occ = byId("occupancy")?.value || "";
    toggleBranch("tenantBranch", occ === "tenant");

    const hasMortgage = byId("hasMortgage")?.value || "";
    toggleBranch("mortgageBranch", hasMortgage === "yes");

    const hasLiens = byId("hasLiens")?.value || "";
    toggleBranch("liensBranch", hasLiens === "yes");
  }

  function resetAll() {
    const ok = window.confirm("Reset all fields?");
    if (!ok) return;

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === "select") el.value = "";
      else el.value = "";
    });

    updateScriptBindings();
    branchingLogic();
  }

  function initDefaults() {
    // (Optional) default today’s date/time
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");

    const callDate = byId("callDate");
    const callTime = byId("callTime");
    if (callDate && !callDate.value) callDate.value = `${yyyy}-${mm}-${dd}`;
    if (callTime && !callTime.value) callTime.value = `${hh}:${min}`;
  }

  function bindEvents() {
    // Live update script placeholders
    ["sellerName", "propertyAddress"].forEach((id) => {
      const el = byId(id);
      if (!el) return;
      el.addEventListener("input", updateScriptBindings);
      el.addEventListener("change", updateScriptBindings);
    });

    // Branching controls
    ["occupancy", "hasMortgage", "hasLiens"].forEach((id) => {
      const el = byId(id);
      if (!el) return;
      el.addEventListener("change", branchingLogic);
    });

    // Buttons
    byId("btnPrint")?.addEventListener("click", () => window.print());
    byId("btnReset")?.addEventListener("click", resetAll);
  }

  function boot() {
    initDefaults();
    bindEvents();
    updateScriptBindings();
    branchingLogic();
  }

  // Safe boot
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

