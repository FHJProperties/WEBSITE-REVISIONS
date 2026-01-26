"use strict";

/* ========= BUILD + ERRORS ========= */
const BUILD = "2026-01-26 v1";

(function showBuildStamp(){
  const stamp = document.getElementById("buildStamp");
  if (stamp) stamp.textContent = `Build: ${BUILD}`;
})();

window.addEventListener("error", (e) => {
  const banner = document.getElementById("errorBanner");
  if (!banner) return;
  banner.hidden = false;
  banner.textContent = `JavaScript error: ${e.message}`;
});

/* ========= HELPERS ========= */
function $(id){ return document.getElementById(id); }
function n0(v){ const x = Number(v); return Number.isFinite(x) ? x : 0; }
function money(x){
  const n = n0(x);
  return n.toLocaleString(undefined, { style:"currency", currency:"USD", maximumFractionDigits:0 });
}
function setText(id, value){
  const el = $(id);
  if (el) el.textContent = value;
}
function setHtml(id, html){
  const el = $(id);
  if (el) el.innerHTML = html;
}
function clampMin(x, min){ return Math.max(min, n0(x)); }
function rateDec(rateInput){
  const raw = (rateInput ?? "").toString().trim().replace("%","");
  const r = Number(raw);
  if (!Number.isFinite(r) || r <= 0) return 0;
  return r > 1 ? r/100 : r;
}

/* ========= AMORT MATH ========= */
// Monthly P&I payment from principal
function pmtFromPrincipal(P, annualRateDec, months){
  const i = (annualRateDec || 0)/12;
  const n = months;
  if (P <= 0 || n <= 0) return 0;
  if (i === 0) return P/n;
  const pow = Math.pow(1+i, n);
  return P * (i*pow) / (pow-1);
}

// Principal supported by a given monthly P&I payment
function principalFromPmt(pmt, annualRateDec, months){
  const i = (annualRateDec || 0)/12;
  const n = months;
  if (pmt <= 0 || n <= 0) return 0;
  if (i === 0) return pmt*n;
  return pmt * (1 - Math.pow(1+i, -n)) / i;
}

// Remaining balance after k payments
function remainingBalance(P, annualRateDec, pmt, k){
  const i = (annualRateDec || 0)/12;
  if (P <= 0) return 0;
  if (k <= 0) return P;
  if (i === 0) return Math.max(0, P - pmt*k);

  const pow = Math.pow(1+i, k);
  const bal = P*pow - pmt * ((pow - 1)/i);
  return Math.max(0, bal);
}

/* ========= DROPDOWNS / SCRIPTS ========= */
const OBJECTIONS = [
  { value:"", label:"Select…" },
  { value:"price_high", label:"Price is too high" },
  { value:"need_think", label:"I need to think about it" },
  { value:"agent", label:"Talk to my agent" },
  { value:"why_you", label:"Why are you calling?" },
  { value:"not_selling", label:"Not selling / not interested" },
];

const OBJECTION_SCRIPTS = {
  price_high: (ctx) => `
    <p><strong>Pivot:</strong> “Totally fair. On ${ctx.address}, it’s not just ‘price’—it’s price <em>minus</em> the costs to take it over responsibly.”</p>
    <p><strong>Clarify:</strong> “If we keep your price, something else has to give—either less cash now, more time, or structured terms—so we don’t renegotiate later.”</p>
    <p><strong>Close:</strong> “If I could get you to your number with structure—would you be open to that?”</p>
  `,
  need_think: (ctx) => `
    <p><strong>Respect:</strong> “Absolutely. Before you decide, what part needs clarity—price, timing, or how you’re protected?”</p>
    <p><strong>Close:</strong> “If we document everything through title and you keep control of the terms, what would you need to see to feel comfortable?”</p>
  `,
  agent: (ctx) => `
    <p><strong>Respect:</strong> “That makes sense.”</p>
    <p><strong>Ask:</strong> “Is your agent actively marketing it right now, or is this more of a ‘if the numbers work’ situation?”</p>
    <p><strong>Close:</strong> “If the terms are clean and documented through title, are you open to a direct conversation first so I can give you a real option to bring to your agent?”</p>
  `,
  why_you: (ctx) => `
    <p><strong>Warm:</strong> “I’m with JCRMA Holdings. I’m reaching out because we buy and responsibly reposition homes in the area.”</p>
    <p><strong>Simple:</strong> “I just want to confirm whether you’d consider an offer on ${ctx.address}, and if so, what outcome would feel like a win for you—cash, timing, or a mix?”</p>
  `,
  not_selling: (ctx) => `
    <p><strong>Respect:</strong> “Understood.”</p>
    <p><strong>Soft exit:</strong> “If you ever decide you want a clean, simple sale—or a structure that avoids repairs/tenants—would it be okay if I text you my info?”</p>
  `,
};

const STRUCTURES = [
  { value:"", label:"Select…" },
  { value:"cash", label:"Cash offer (clean close)" },
  { value:"subto", label:"Subject-To (take over payments)" },
  { value:"seller_finance", label:"Seller finance (payments to seller)" },
  { value:"hybrid", label:"Some now / some later (balloon)" },
];

function structureScript(ctx){
  const s = ctx.structure;
  if (s === "cash") {
    return `
      <p><strong>Plain English:</strong> “We close through title, you get a clean sale, and we handle the work.”</p>
      <p><strong>Close:</strong> “If we can land on a number that works after costs, would you want a clean cash close?”</p>
    `;
  }

  if (s === "subto") {
    return `
      <p><strong>Plain English:</strong> “We take over the monthly payment responsibility and protect you with written terms and servicing.”</p>
      <p><strong>Why sellers like it:</strong> “You avoid repairs and tenant risk while still reaching your outcome with structure.”</p>
      <p><strong>Close:</strong> “If we keep payments serviced and everything documented through title, are you open to us taking over the payments?”</p>
    `;
  }

  if (s === "seller_finance") {
    return `
      <p><strong>Plain English:</strong> “Instead of a bank, you act as the lender. We make you payments—documented and serviced.”</p>
      <p><strong>Why sellers like it:</strong> “Often supports a stronger total price and steady income—without dealing with tenants or repairs.”</p>
      <p><strong>Close:</strong> “If payments are serviced and everything is in writing through title, would you consider seller financing?”</p>
    `;
  }

  if (s === "hybrid") {
    return `
      <p><strong>Plain English:</strong> “We meet your goal with terms—some money now, and the rest later—documented through title.”</p>
      <p><strong>Close:</strong> “If we document this through title and servicing, are you open to ‘some now / some later’?”</p>
    `;
  }

  return `<p class="muted">Select a structure to see the talking points.</p>`;
}

/* ========= RENDER INTRO ========= */
function renderIntro(){
  const seller = ($("sellerName")?.value || "there").trim();
  const address = ($("propertyAddress")?.value || "the property").trim();

  setHtml("introScript", `
    <p><strong>Opening:</strong> “Hi ${seller} — this is JCRMA Holdings. I’ll be brief. I’m calling about ${address}. Did I catch you at an okay time?”</p>
    <p><strong>Permission + direction:</strong> “If you’d ever consider selling, what would matter most—price, timing, or a simple process?”</p>
  `);
}

/* ========= LIVE CALCULATOR ========= */
function updateNumbers(){
  const arv = n0($("arv")?.value);
  const price = n0($("price")?.value);
  const repairs = n0($("repairs")?.value);
  const closeRate = n0($("closeRate")?.value) || 0.10;

  const pi = n0($("mPI")?.value);
  const taxes = n0($("mTaxes")?.value);
  const ins = n0($("mIns")?.value);
  const other = n0($("mOther")?.value);

  const holdMonths = n0($("holdMonths")?.value) || 6;
  const liens = n0($("liens")?.value);
  const arrears = n0($("arrears")?.value);
  const payoff = n0($("payoff")?.value);
  const sellerCredits = n0($("sellerCredits")?.value);

  const piti = pi + taxes + ins;
  const monthlyCarry = piti + other;

  const closingCosts = (arv + price + repairs) * closeRate;
  const holdingCosts = monthlyCarry * holdMonths;
  const costLoad = repairs + closingCosts + holdingCosts + liens + arrears;
  const allIn = price + costLoad;

  // Seller net
  let net = price - payoff - arrears - liens - sellerCredits;
  const cashOverrideRaw = ($("cashOverride")?.value || "").toString().trim();
  if (cashOverrideRaw !== "") {
    const override = Number(cashOverrideRaw);
    if (Number.isFinite(override)) net = override;
  }

  setText("outPITI", money(piti));
  setText("outClose", money(closingCosts));
  setText("outHold", money(holdingCosts));
  setText("outCostLoad", money(costLoad));
  setText("outAllIn", money(allIn));
  setText("outNet", money(net));

  const address = ($("propertyAddress")?.value || "[address]").trim();

  setHtml("netTalking", `
    <p><strong>Why the number moves (simple):</strong> “On ${address}, it’s not just price. It’s price minus the costs to take it over responsibly—repairs, holding time, closing/title, any arrears, and any liens that must be handled.”</p>
    <p><strong>Clarity line you can say:</strong> “If we increase the cash price, something else has to give—either less cash now, more time, or structured terms—so the deal stays clean.”</p>
  `);

  return { piti, pi, price };
}

/* ========= OBJECTION RENDER ========= */
function renderObjection(){
  const seller = ($("sellerName")?.value || "").trim();
  const address = ($("propertyAddress")?.value || "[address]").trim();
  const key = $("objectionSelect")?.value || "";
  const ctx = { seller, address };

  const html = OBJECTION_SCRIPTS[key] ? OBJECTION_SCRIPTS[key](ctx) : `<p class="muted">Select an objection to see the pivot script.</p>`;
  setHtml("objectionScript", html);
}

/* ========= STRUCTURE ENGINE (TRUE BALLOON) ========= */
function updateStructure(){
  const seller = ($("sellerName")?.value || "").trim();
  const address = ($("propertyAddress")?.value || "[address]").trim();

  const cashNow = n0($("cashNow")?.value);
  const annualRate = rateDec($("rate")?.value);
  const amortMonths = clampMin($("amortMonths")?.value, 1);
  const balloonMonths = clampMin($("balloonMonths")?.value, 1);

  const mode = $("mode")?.value || "payment";

  let note = n0($("note")?.value);
  let piPayment = n0($("piPayment")?.value);
  const cap = n0($("piCap")?.value);

  if (mode === "cap") {
    piPayment = cap;
    $("piPayment").value = cap ? String(Math.round(cap)) : "";
    note = principalFromPmt(piPayment, annualRate, amortMonths);
    $("note").value = note ? String(Math.round(note)) : "";
  }

  if (mode === "payment") {
    // user enters payment -> we derive note (so it works in any situation)
    note = principalFromPmt(piPayment, annualRate, amortMonths);
    $("note").value = note ? String(Math.round(note)) : "";
  }

  if (mode === "note") {
    // user enters note -> we derive payment
    piPayment = pmtFromPrincipal(note, annualRate, amortMonths);
    $("piPayment").value = piPayment ? String(Math.round(piPayment)) : "";
  }

  const k = Math.min(balloonMonths, amortMonths);
  const balloonPayoff = remainingBalance(note, annualRate, piPayment, k);

  $("balloonPayoff").value = String(Math.round(balloonPayoff || 0));
  $("totalToSeller").value = String(Math.round((cashNow + note) || 0));

  const protections = ($("protections")?.value || "").trim();
  const servicing = ($("servicing")?.value || "Yes (3rd party)").trim();

  const structure = $("structureSelect")?.value || "";
  const termsLine =
    structure === "seller_finance" || structure === "hybrid"
      ? `Cash now: ${money(cashNow)} • Monthly P&I: ${money(piPayment)} • Balloon payoff (month ${k}): ${money(balloonPayoff)} • Servicing: ${servicing}.`
      : `Cash now: ${money(cashNow)} • Payment responsibility documented through title • Servicing: ${servicing}.`;

  setHtml("structureScript", `
    ${structureScript({ structure })}
    <div class="divider"></div>
    <p><strong>Terms (auto):</strong> ${termsLine}</p>
    <p><strong>Seller protections:</strong> ${protections}</p>
    <p><strong>Close question:</strong> “If we document everything through title and keep records/servicing, are you open to this structure?”</p>
  `);

  // Update the “Paid later” concept for “hybrid” by showing balloon payoff as the later money
  // (Balloon payoff is the real remaining balance, not a guess.)
}

/* ========= STRUCTURE DROPDOWN ========= */
function renderStructureDropdown(){
  const seller = ($("sellerName")?.value || "").trim();
  const address = ($("propertyAddress")?.value || "[address]").trim();
  const structure = $("structureSelect")?.value || "";
  setHtml("structureScript", structureScript({ seller, address, structure }));
}

/* ========= UI SETUP ========= */
function fillSelect(selectId, items){
  const sel = $(selectId);
  if (!sel) return;
  sel.innerHTML = items.map(o => `<option value="${o.value}">${o.label}</option>`).join("");
}

function copySummary(){
  const seller = ($("sellerName")?.value || "").trim();
  const address = ($("propertyAddress")?.value || "").trim();
  const net = $("outNet")?.textContent || "$0";
  const piti = $("outPITI")?.textContent || "$0";
  const close = $("outClose")?.textContent || "$0";
  const hold = $("outHold")?.textContent || "$0";
  const allIn = $("outAllIn")?.textContent || "$0";

  const txt =
`Seller: ${seller || "(blank)"}
Address: ${address || "(blank)"}

Auto:
PITI: ${piti}
Closing: ${close}
Holding: ${hold}
All-in: ${allIn}
Net to seller (est): ${net}

Structure:
Cash now: ${$("cashNow")?.value || 0}
Note: ${$("note")?.value || 0}
Monthly P&I: ${$("piPayment")?.value || 0}
Balloon payoff: ${$("balloonPayoff")?.value || 0}
`;

  navigator.clipboard?.writeText(txt);
}

function clearAll(){
  // Only clear user inputs (leave dropdown defaults)
  const ids = [
    "sellerName","propertyAddress",
    "arv","price","repairs","closeRate",
    "mPI","mTaxes","mIns","mOther",
    "holdMonths","liens","arrears","payoff","sellerCredits","cashOverride",
    "cashNow","rate","amortMonths","balloonMonths","mode","piCap","note","piPayment","servicing","protections"
  ];

  ids.forEach(id => {
    const el = $(id);
    if (!el) return;
    if (el.tagName === "SELECT") return; // keep defaults
    el.value = (id === "closeRate") ? "0.10"
      : (id === "holdMonths") ? "6"
      : (id === "rate") ? "5.75"
      : (id === "amortMonths") ? "360"
      : (id === "balloonMonths") ? "60"
      : (id === "cashNow") ? "0"
      : (id === "sellerCredits") ? "0"
      : (id === "protections") ? "Title company closing + clear written terms + third-party servicing + documented records."
      : "";
  });

  renderAll();
}

function renderAll(){
  renderIntro();
  updateNumbers();
  renderObjection();
  updateStructure();
}

/* ========= BOOT ========= */
function boot(){
  fillSelect("objectionSelect", OBJECTIONS);
  fillSelect("structureSelect", STRUCTURES);

  // Defaults
  $("structureSelect").value = "seller_finance";
  $("objectionSelect").value = "";

  // Global live recalc (phone-safe)
  document.addEventListener("input", (e) => {
    if (e.target && e.target.matches("input,select,textarea")) renderAll();
  });
  document.addEventListener("change", (e) => {
    if (e.target && e.target.matches("input,select,textarea")) renderAll();
  });

  $("btnCopySummary")?.addEventListener("click", copySummary);
  $("btnClear")?.addEventListener("click", clearAll);

  renderAll();
}

boot();
