(function () {
  "use strict";

  // ----------------------------
  // Helpers
  // ----------------------------
  const byId = (id) => document.getElementById(id);

  function toggleBranch(id, show) {
    const el = byId(id);
    if (!el) return;
    el.hidden = !show;
  }

  function safeText(v, fallback) {
    const s = (v ?? "").toString().trim();
    return s.length ? s : fallback;
  }

  // ----------------------------
  // Script binding: [seller] + [address]
  // ----------------------------
  function setBindText(bindName, value) {
    const fallback = bindName === "sellerName" ? "[seller]" : "[address]";
    const text = safeText(value, fallback);

    document.querySelectorAll(`[data-bind="${bindName}"]`).forEach((el) => {
      el.textContent = text;
    });
  }

  function updateScriptBindings() {
    setBindText("sellerName", byId("sellerName")?.value);
    setBindText("propertyAddress", byId("propertyAddress")?.value);
  }

  // ----------------------------
  // Balloon date helper (Subject-To section)
  // ----------------------------
  function computeBalloonDate() {
    const monthsEl = byId("balloonMonths");
    const dateEl = byId("balloonDate");
    if (!monthsEl || !dateEl) return;

    const months = parseInt(monthsEl.value || "60", 10);
    const base = new Date();
    const d = new Date(base.getFullYear(), base.getMonth() + months, base.getDate());

    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");

    dateEl.value = `${yyyy}-${mm}-${dd}`;
  }

  // ----------------------------
  // Negotiation scripts
  // ----------------------------
  function renderNegotiationScript(choice) {
    const wrap = byId("negotiationScriptText");
    if (!wrap) return;

    const seller = safeText(byId("sellerName")?.value, "[seller]");
    const addr = safeText(byId("propertyAddress")?.value, "[address]");

    const scripts = {
      cap_low: `
        <p><strong>Response:</strong> “I understand, ${seller}. The cap is driven by the numbers—condition, any liens, and monthly carrying costs.
        I don’t want to overpromise and retrade later.”</p>
        <p><strong>Pivot:</strong> “What we <em>can</em> flex is structure—would you be open to <strong>some now and some later</strong>,
        so you can hit your number without pressure up front?”</p>
      `,
      needs_cash: `
        <p><strong>Response:</strong> “Totally fair. When cash at closing goes up, the purchase price usually has to come down to keep it workable.”</p>
        <p><strong>Pivot:</strong> “If we kept the process simple and you got relief quickly, would you be open to <strong>part now and part later</strong>?”</p>
      `,
      subto_fear: `
        <p><strong>Response:</strong> “I understand the concern. We do everything through a title company with clear documentation and records.”</p>
        <p><strong>Reassurance:</strong> “My goal is a clean, professional process on ${addr}. If you’re not comfortable, we stop—no pressure.”</p>
      `,
      just_offer: `
        <p><strong>Response:</strong> “I can put terms in writing once we confirm payoff, liens, and condition. I don’t want a number changing later.”</p>
        <p><strong>Next step:</strong> “If you’re open, I’ll ask 3 quick questions and we’ll know what structure fits.”</p>
      `,
      some_now_some_later: `
        <p><strong>Setup:</strong> “If we can meet your number by structuring it, would that feel better than forcing a lower price today?”</p>
        <p><strong>Explain:</strong> “That could look like a small amount now and the remainder paid later—often at a set date—while we handle the monthly payments.”</p>
        <p><strong>Close question:</strong> “If we can keep it simple and respectful, are you open to that structure?”</p>
      `,
      none: ``
    };

    wrap.innerHTML = scripts[choice] || ``;
  }

  // ----------------------------
  // Branching logic
  // (Relies on these IDs existing in index.html)
  // tenantBranch, mortgageBranch, liensBranch
  // structurePivotBranch, subjectToBranch
  // negotiationScriptBranch, negotiationScriptText
  // ----------------------------
  function branchingLogic() {
    // Tenant details
    const occ = byId("occupancy")?.value || "";
    toggleBranch("tenantBranch", occ === "tenant");

    // Mortgage details
    const hasMortgage = byId("hasMortgage")?.value || "";
    toggleBranch("mortgageBranch", hasMortgage === "yes");

    // Lien details
    const hasLiens = byId("hasLiens")?.value || "";
    toggleBranch("liensBranch", hasLiens === "yes");

    // Structure pivot: show when seller won't accept cap or is unsure
    const capAccept = byId("capAccept")?.value || "";
    const showPivot = (capAccept === "no" || capAccept === "maybe");
    toggleBranch("structurePivotBranch", showPivot);

    // Subject-To: only show if pivot is on AND seller open to structure
    const openToStructure = byId("openToStructure")?.value || "";
    toggleBranch("subjectToBranch", showPivot && openToStructure === "yes");

    // Negotiation dropdown scripts
    const scriptChoice = byId("negotiationScript")?.value || "none";
    toggleBranch("negotiationScriptBranch", scriptChoice !== "none");
    renderNegotiationScript(scriptChoice);

    // Keep balloon date populated when Subject-To block exists
    if (byId("balloonMonths") && byId("balloonDate")) computeBalloonDate();
  }

  // ----------------------------
  // Reset
  // ----------------------------
  function resetAll() {
    const ok = window.confirm("Reset all fields?");
    if (!ok) return;

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === "select") el.value = "";
      else el.value = "";
    });

    // Restore reasonable defaults if present
    if (byId("balloonMonths")) byId("balloonMonths").value = "60";
    if (byId("sellerProtection")) {
      byId("sellerProtection").value =
        "Title company closing + 3rd-party payment servicing + documented records.";
    }
    if (byId("negotiationScript")) byId("negotiationScript").value = "none";

    updateScriptBindings();
    computeBalloonDate();
    branchingLogic();
  }

  // ----------------------------
  // Defaults
  // ----------------------------
  function initDefaults() {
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

    // Cap default if the field exists
    if (byId("cap") && !byId("cap").value) byId("cap").value = "215000";

    // Balloon default if exists
    if (byId("balloonMonths") && !byId("balloonMonths").value) byId("balloonMonths").value = "60";
    computeBalloonDate();
  }

  // ----------------------------
  // Event binding
  // ----------------------------
  function bindEvents() {
    // Live update script placeholders
    ["sellerName", "propertyAddress"].forEach((id) => {
      const el = byId(id);
      if (!el) return;
      el.addEventListener("input", () => {
        updateScriptBindings();
        // Negotiation text may contain the names/address too
        renderNegotiationScript(byId("negotiationScript")?.value || "none");
      });
      el.addEventListener("change", () => {
        updateScriptBindings();
        renderNegotiationScript(byId("negotiationScript")?.value || "none");
      });
    });

    // Primary branching controls (only attach if elements exist)
    ["occupancy", "hasMortgage", "hasLiens", "capAccept", "openToStructure", "negotiationScript"].forEach((id) => {
      const el = byId(id);
      if (!el) return;
      el.addEventListener("change", branchingLogic);
    });

    // Balloon months changes
    const balloonMonths = byId("balloonMonths");
    if (balloonMonths) {
      balloonMonths.addEventListener("change", () => {
        computeBalloonDate();
        branchingLogic();
      });
    }

    // Buttons
    const printBtn = byId("btnPrint");
    if (printBtn) printBtn.addEventListener("click", () => window.print());

    const resetBtn = byId("btnReset");
    if (resetBtn) resetBtn.addEventListener("click", resetAll);
  }

  // ----------------------------
  // Boot
  // ----------------------------
  function boot() {
    initDefaults();
    bindEvents();
    updateScriptBindings();
    computeBalloonDate();
    branchingLogic();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
