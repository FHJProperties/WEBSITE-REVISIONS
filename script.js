(function () {
  "use strict";

  // ----------------------------
  // Helpers
  // ----------------------------
  const STORAGE_KEY = "triage_callsheet_v3";

  const byId = (id) => document.getElementById(id);

  function money(n) {
    const x = Number(n || 0);
    if (!isFinite(x)) return "$0";
    return x.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  }

  function num(v) {
    const x = Number(v);
    return isFinite(x) ? x : 0;
  }

  function safeText(v, fallback) {
    const s = (v ?? "").toString().trim();
    return s.length ? s : fallback;
  }

  function toggleBranch(id, show) {
    const el = byId(id);
    if (!el) return;
    el.hidden = !show;
  }

  // ----------------------------
  // Autosave
  // ----------------------------
  function saveForm() {
    const data = {};
    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.id) return;
      data[el.id] = el.value;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function loadForm() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    let data;
    try { data = JSON.parse(raw); } catch { return; }
    Object.entries(data).forEach(([id, val]) => {
      const el = byId(id);
      if (el) el.value = val;
    });
  }

  function bindAutosave() {
    document.addEventListener("input", (e) => {
      if (!e.target) return;
      if (e.target.matches("input, select, textarea")) saveForm();
    });
    document.addEventListener("change", (e) => {
      if (!e.target) return;
      if (e.target.matches("input, select, textarea")) saveForm();
    });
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

    // Helpful starting defaults (editable)
    if (byId("closingCosts") && !byId("closingCosts").value) byId("closingCosts").value = "4500";
    if (byId("holdBuffer") && !byId("holdBuffer").value) byId("holdBuffer").value = "8000";
    if (byId("balloonMonths") && !byId("balloonMonths").value) byId("balloonMonths").value = "60";
  }

  // ----------------------------
  // Balloon date
  // ----------------------------
  function computeBalloonDate() {
    const monthsEl = byId("balloonMonths");
    const dateEl = byId("balloonDate");
    if (!monthsEl || !dateEl) return;

    const months = parseInt(monthsEl.value || "60", 10);
    const base = new Date();
    const dt = new Date(base.getFullYear(), base.getMonth() + months, base.getDate());

    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, "0");
    const dd = String(dt.getDate()).padStart(2, "0");
    dateEl.value = `${yyyy}-${mm}-${dd}`;
  }

  // ----------------------------
  // Net logic + explanations
  // ----------------------------
  function calculateNet() {
    const sellerPrice = num(byId("sellerPrice")?.value);
    const cap = num(byId("cap")?.value);

    const repairs = num(byId("repairs")?.value);
    const closingCosts = num(byId("closingCosts")?.value);
    const holdBuffer = num(byId("holdBuffer")?.value);
    const arrears = num(byId("arrears")?.value);
    const lienAmount = num(byId("lienAmount")?.value);

    // Costs that typically come out of price (to make a deal workable)
    const totalCostLoad = repairs + closingCosts + holdBuffer + arrears + lienAmount;

    // "Net" is not always literal net-to-seller, but the reasoning stack that supports why the number moves
    const impliedNetFromSellerPrice = Math.max(0, sellerPrice - totalCostLoad);
    const impliedNetFromCap = Math.max(0, cap - totalCostLoad);

    return {
      sellerPrice,
      cap,
      repairs,
      closingCosts,
      holdBuffer,
      arrears,
      lienAmount,
      totalCostLoad,
      impliedNetFromSellerPrice,
      impliedNetFromCap
    };
  }

  function renderNetSummary() {
    const box = byId("netSummary");
    if (!box) return;

    const n = calculateNet();
    const addr = safeText(byId("propertyAddress")?.value, "[address]");

    const hasMortgage = (byId("hasMortgage")?.value || "") === "yes";
    const payoff = num(byId("payoff")?.value);
    const mortgageLine = hasMortgage ? `<p><strong>Mortgage payoff (est.):</strong> ${money(payoff)} (confirm via statement/title)</p>` : "";

    box.innerHTML = `
      <p><strong>Why the number moves (simple):</strong> “On ${addr}, it’s not just ‘price.’ It’s price minus the costs to take it over responsibly—repairs, tenant/turnover risk, closing/title, any arrears, and any liens that must be handled.”</p>

      <p><strong>Cost stack (internal):</strong><br/>
        Repairs: ${money(n.repairs)} • Closing/Title: ${money(n.closingCosts)} • Holding/Risk: ${money(n.holdBuffer)}<br/>
        Arrears: ${money(n.arrears)} • Liens: ${money(n.lienAmount)}<br/>
        <strong>Total cost load:</strong> ${money(n.totalCostLoad)}
      </p>

      <p><strong>Seller target:</strong> ${money(n.sellerPrice)} • <strong>Your cap:</strong> ${money(n.cap)}</p>

      ${mortgageLine}

      <p><strong>Clarity line you can say:</strong> “If we increase the cash price, something else has to give—either less cash now, more time, or structured terms—so the deal stays clean and we don’t renegotiate later.”</p>
    `;
  }

  // ----------------------------
  // Objections + pivot scripts
  // ----------------------------
  function renderPivot() {
    const box = byId("pivotScript");
    if (!box) return;

    const seller = safeText(byId("sellerName")?.value, "[seller]");
    const addr = safeText(byId("propertyAddress")?.value, "[address]");

    const objection = byId("objection")?.value || "none";
    const structure = byId("structureChoice")?.value || "none";
    const n = calculateNet();

    // Common follow-up questions that create clarity + permission
    const threeQs = `
      <p><strong>THEN (3 quick questions):</strong><br/>
      1) “Any major repairs coming up (roof/HVAC/foundation)?”<br/>
      2) “Any tenant issues or turnover costs?”<br/>
      3) “Anything that must be paid at closing—arrears, liens, back taxes, HOA?”</p>
    `;

    const costExplain = `
      <p><strong>THEN (simple explanation):</strong> “Here’s how we land at a number: price minus repairs, closing/title, holding risk, and anything that must be paid at closing. That’s why the ‘headline price’ and the ‘real-world number’ can be different.”</p>
    `;

    const structureBridge = `
      <p><strong>Bridge to terms:</strong> “If your number matters, we can often solve it with <strong>structure</strong>—some now and some later—so you’re not forced into a lower cash number today.”</p>
    `;

    const scripts = {
      too_low: `
        <p><strong>Warm response:</strong> “I hear you, ${seller}. I’m not here to waste your time or retrade later.”</p>
        ${threeQs}
        ${costExplain}
        ${structureBridge}
        <p><strong>Close question:</strong> “If we could keep it simple on ${addr} and document everything through title and servicing, would you be open to a structured option?”</p>
      `,
      need_cash: `
        <p><strong>Warm response:</strong> “Totally fair, ${seller}. When someone says ‘I need cash at closing,’ I want to understand what ‘cash’ means for you.”</p>
        <p><strong>THEN (clarify):</strong> “Is that to clear a payoff/lien, to cover arrears, for relocation, or because you want a specific net amount?”</p>
        ${costExplain}
        <p><strong>Two paths:</strong><br/>
          <strong>A)</strong> More cash now → lower total price (because we absorb repairs/risk)<br/>
          <strong>B)</strong> More of your price via structure → some now / some later
        </p>
        <p><strong>Close question:</strong> “Which direction would you prefer?”</p>
      `,
      just_offer: `
        <p><strong>Warm response:</strong> “I can absolutely put terms in writing, ${seller}. I just don’t want a number that changes after we confirm the basics.”</p>
        ${threeQs}
        <p><strong>Set expectation:</strong> “Once we confirm those, I’ll give you a clean option—either cash-like, or structured to help you net closer to your target.”</p>
      `,
      subto_fear: `
        <p><strong>Warm response:</strong> “You’re smart to ask, ${seller}. I understand the concern.”</p>
        <p><strong>Plain-English explanation:</strong> “Subject-To means we buy the property and make the existing payments. Closing is still through a title company, and payments can be handled through a third-party servicer so everything is documented.”</p>
        <p><strong>Protections:</strong> “We use written terms, title closing, third-party servicing, and a clear payoff plan (balloon date).”</p>
        <p><strong>Close question:</strong> “If we keep it professional and documented, would you be open to structured terms that reduce your hassle?”</p>
      `,
      agent: `
        <p><strong>Warm response:</strong> “That makes sense. I’m not asking you to break any agreements.”</p>
        <p><strong>THEN:</strong> “Are you already under contract, or just listed? If you’re not under contract, I can still share an option that’s simple and doesn’t require repairs or showings.”</p>
        <p><strong>Close question:</strong> “Would it be okay if I asked two quick questions to see if it’s even relevant?”</p>
      `,
      tenant_problem: `
        <p><strong>Warm response:</strong> “I hear that a lot, ${seller}. Tenants can be exhausting.”</p>
        <p><strong>THEN:</strong> “Is the tenant current, late, or not paying? And is the goal to sell with the tenant in place or deliver it vacant?”</p>
        <p><strong>Bridge:</strong> “If it’s a headache, a simple close or a structured plan can take it off your plate with clear timelines.”</p>
      `,
      think: `
        <p><strong>Warm response:</strong> “Of course, ${seller}. I respect that.”</p>
        <p><strong>THEN:</strong> “What would you need to see to feel comfortable—price, timeline, or the way it’s documented?”</p>
        <p><strong>Close question:</strong> “If I summarize the option in writing (one page), would that help you decide?”</p>
      `,
      none: `
        <p><strong>Tip:</strong> Select an objection to generate your pivot language.</p>
      `
    };

    box.innerHTML = scripts[objection] || scripts.none;

    // Turn on/off branch based on selection
    toggleBranch("pivotBranch", objection !== "none");

    // Net summary is helpful when negotiating
    const shouldShowNet = (objection !== "none" || (byId("capAccept")?.value || "") !== "");
    toggleBranch("netSummaryBranch", shouldShowNet);
    if (shouldShowNet) renderNetSummary();

    // If price is not accepted, encourage structure branch visibility once chosen
    toggleBranch("structureBranch", structure !== "none");
  }

  // ----------------------------
  // Structure scripts + terms
  // ----------------------------
  function renderStructure() {
    const box = byId("structureScript");
    if (!box) return;

    const seller = safeText(byId("sellerName")?.value, "[seller]");
    const addr = safeText(byId("propertyAddress")?.value, "[address]");
    const structure = byId("structureChoice")?.value || "none";

    const cashNow = num(byId("cashNow")?.value);
    const cashLater = num(byId("cashLater")?.value);
    const months = parseInt(byId("balloonMonths")?.value || "60", 10);
    const balloonDate = safeText(byId("balloonDate")?.value, "(date)");
    const piti = num(byId("piti")?.value);
    const sfRate = safeText(byId("sfRate")?.value, "(rate)");
    const sfPayment = num(byId("sfPayment")?.value);
    const servicing = safeText(byId("servicing")?.value, "(servicing)");

    const protection = safeText(byId("sellerProtection")?.value, "Title closing + written terms + servicing + documentation.");

    const scripts = {
      cash_like: `
        <p><strong>What it is:</strong> “This is the clean close. We close through title, handle the paperwork, and you’re done.”</p>
        <p><strong>When it fits:</strong> “Best when you want certainty and the simplest exit—even if the price reflects repairs/risk.”</p>
        <p><strong>Close question:</strong> “If we can confirm condition and any liens, would you like me to put a clean offer in writing for ${addr}?”</p>
      `,
      some_now_later: `
        <p><strong>What it is:</strong> “We meet your goal with terms: <strong>some money now</strong> and the rest <strong>later</strong>, documented through title.”</p>
        <p><strong>Proposed:</strong> “Cash now: ${money(cashNow)} • Cash later: ${money(cashLater)} • Payoff later in about ${months} months (by ${balloonDate}).”</p>
        <p><strong>Why it works:</strong> “This keeps the deal clean while letting you reach your number without forcing a higher cash price today.”</p>
        <p><strong>Seller protections:</strong> ${protection}</p>
        <p><strong>Close question:</strong> “If we document this through title and servicing, are you open to ‘some now / some later’?”</p>
      `,
      subject_to: `
        <p><strong>Plain English:</strong> “We buy ${addr} and make the existing mortgage payments—often through a third-party servicer—so everything is documented.”</p>
        <p><strong>Key point:</strong> “The trade is: you get a simpler solution, fewer out-of-pocket repairs/holding issues, and we carry the payment responsibility.”</p>
        <p><strong>Numbers to confirm:</strong> “Current payment (PITI) is about ${money(piti)}. We’ll confirm via the statement.”</p>
        <p><strong>Seller protections:</strong> ${protection}</p>
        <p><strong>Close question:</strong> “If we keep it professional and documented, would you be open to a Subject-To structure?”</p>
      `,
      seller_finance: `
        <p><strong>Plain English:</strong> “Instead of a bank, you act as the lender. We make you payments—documented and serviced.”</p>
        <p><strong>Proposed (if used):</strong> “Rate: ${sfRate} • Payment: ${money(sfPayment)} • Servicing: ${servicing}.”</p>
        <p><strong>Why sellers like it:</strong> “Often yields a higher total price and steady payments—without dealing with tenants or repairs.”</p>
        <p><strong>Seller protections:</strong> ${protection}</p>
        <p><strong>Close question:</strong> “If we keep payments serviced and everything in writing, would you consider seller financing?”</p>
      `,
      none: `<p><strong>Tip:</strong> Select a structure type to generate the talking points + terms.</p>`
    };

    box.innerHTML = scripts[structure] || scripts.none;
    toggleBranch("structureBranch", structure !== "none");
  }

  // ----------------------------
  // Branching logic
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

    // Net summary appears when negotiating / cap set / objection set
    const objection = byId("objection")?.value || "none";
    const capAccept = byId("capAccept")?.value || "";
    const showNet = objection !== "none" || capAccept !== "" || num(byId("sellerPrice")?.value) > 0 || num(byId("cap")?.value) > 0;
    toggleBranch("netSummaryBranch", showNet);
    if (showNet) renderNetSummary();

    // Pivot script branch
    toggleBranch("pivotBranch", objection !== "none");
    renderPivot();

    // Structure branch
    renderStructure();

    // Balloon date
    if (byId("balloonMonths") && byId("balloonDate")) computeBalloonDate();
  }

  // ----------------------------
  // Reset
  // ----------------------------
  function resetAll() {
    const ok = window.confirm("Reset all fields and clear autosave?");
    if (!ok) return;

    document.querySelectorAll("input, select, textarea").forEach((el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === "select") el.value = "";
      else el.value = "";
    });

    localStorage.removeItem(STORAGE_KEY);

    initDefaults();
    updateScriptBindings();
    computeBalloonDate();
    branchingLogic();
  }

  // ----------------------------
  // Event binding
  // ----------------------------
  function bindEvents() {
    // Update placeholders live
    ["sellerName", "propertyAddress"].forEach((id) => {
      const el = byId(id);
      if (!el) return;
      el.addEventListener("input", () => {
        updateScriptBindings();
        branchingLogic();
      });
      el.addEventListener("change", () => {
        updateScriptBindings();
        branchingLogic();
      });
    });

    // Branching controls
    [
      "occupancy", "hasMortgage", "hasLiens",
      "objection", "structureChoice", "capAccept",
      "sellerPrice", "cap",
      "repairs", "closingCosts", "holdBuffer",
      "arrears", "lienAmount",
      "balloonMonths", "cashNow", "cashLater",
      "piti", "sfRate", "sfPayment", "servicing"
    ].forEach((id) => {
      const el = byId(id);
      if (!el) return;
      el.addEventListener("change", branchingLogic);
      el.addEventListener("input", branchingLogic);
    });

    // Buttons
    byId("btnPrint")?.addEventListener("click", () => window.print());
    byId("btnReset")?.addEventListener("click", resetAll);
  }

  // ----------------------------
  // Boot
  // ----------------------------
  function boot() {
    loadForm();
    initDefaults();
    bindAutosave();
    bindEvents();
    updateScriptBindings();
    computeBalloonDate();
    branchingLogic();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {

    // ----------------------------
// Live Calculator (Auto)
// ----------------------------
function fmtMoney(x) {
  const n = Number(x || 0);
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}
function nval(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const v = el.value;
  if (v === "" || v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function sval(id) {
  return (document.getElementById(id)?.value || "").toString().trim();
}

function updateLiveCalculator() {
  // Inputs
  const arv = nval("calcArv");
  const purchase = nval("calcPurchase");
  const repairs = nval("calcRepairs");
  const closeRate = nval("calcCloseRate") || 0.10;

  const holdMonths = nval("calcHoldMonths") || 6;
  const monthlyCarry = nval("calcMonthlyCarry");

  const liens = nval("calcLiens");
  const arrears = nval("calcArrears");
  const payoff = nval("calcPayoff");
  const sellerCredits = nval("calcSellerCredits");

  // Formulas
  const closingCosts = (arv + purchase + repairs) * closeRate;
  const holdingCosts = monthlyCarry * holdMonths;

  const costLoad = repairs + closingCosts + holdingCosts + liens + arrears;
  const allIn = purchase + costLoad;

  // Seller walkaway (net)
  // Default: Purchase − Payoff − Arrears − Liens − Seller credits
  let walkaway = purchase - payoff - arrears - liens - sellerCredits;

  // Optional override if you want to directly type cash-to-seller
  const cashOverrideRaw = sval("calcCashToSellerOverride");
  if (cashOverrideRaw !== "") {
    const override = Number(cashOverrideRaw);
    if (Number.isFinite(override)) walkaway = override;
  }

  // Outputs
  const setOut = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = fmtMoney(val);
  };
  setOut("outClosing", closingCosts);
  setOut("outHolding", holdingCosts);
  setOut("outCostLoad", costLoad);
  setOut("outAllIn", allIn);
  setOut("outWalkaway", walkaway);

  // Talking points (seller-friendly)
  const tp = document.getElementById("outTalkingPoints");
  if (tp) {
    tp.innerHTML = `
      <p><strong>Seller-friendly explanation:</strong> “To keep this clean, we look at the price <em>and</em> the costs to take it over responsibly—
      repairs, holding time, closing/title, and anything that must be cleared like liens or arrears.”</p>
      <p><strong>Quick summary:</strong> “At ${fmtMoney(purchase)}, with cost load around ${fmtMoney(costLoad)},
      the structure determines what you receive now versus later. Based on what we have here, the estimated walkaway at closing is about <strong>${fmtMoney(walkaway)}</strong>.”</p>
    `;
  }
}

function bindLiveCalculator() {
  const ids = [
    "calcArv","calcPurchase","calcRepairs","calcCloseRate",
    "calcHoldMonths","calcMonthlyCarry","calcLiens","calcArrears",
    "calcPayoff","calcSellerCredits","calcCashToSellerOverride"
  ];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", updateLiveCalculator);
    el.addEventListener("change", updateLiveCalculator);
  });

  // Optional: auto-pull values from your existing fields if they exist
  // (keeps you from entering the same number twice)
  const syncPairs = [
    ["piti","calcMonthlyCarry"],
    ["repairs","calcRepairs"],
    ["lienAmount","calcLiens"],
    ["arrears","calcArrears"],
    ["payoff","calcPayoff"],
    ["sellerPrice","calcPurchase"] // if you use sellerPrice as your working purchase number
  ];
  syncPairs.forEach(([from, to]) => {
    const f = document.getElementById(from);
    const t = document.getElementById(to);
    if (!f || !t) return;
    f.addEventListener("input", () => { t.value = f.value; updateLiveCalculator(); });
    f.addEventListener("change", () => { t.value = f.value; updateLiveCalculator(); });
  });
}
    boot();
  }
      newFunction();


  function newFunction() {
    bindLiveCalculator();
    updateLiveCalculator();
  }
})();
