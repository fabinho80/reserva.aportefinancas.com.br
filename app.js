/* ==========================================================
   Aporte Finanças — Reserva de Emergência + Plano de Aporte
   Site estático (GitHub Pages) — sem dependências
   ========================================================== */

const $ = (id) => document.getElementById(id);

const moneyInputs = [
  "rent","utilities","internet","transportEdu","groceries","healthPlan","leisure","otherEssentials"
];

const planInputs = [
  "currentSaved","targetReserve","monthlyRate"
];

const groups = {
  age: null,
  deps: null,
  job: null,
  sector: null,
  market: null,
  income: null,
  ins: null,
  debt: null,
  credit: null
};

function parseBRL(str){
  if(!str) return 0;
  const clean = String(str)
    .replace(/[^\d,.-]/g,"")
    .replace(/\./g,"")
    .replace(",", ".");
  const n = Number(clean);
  return Number.isFinite(n) ? n : 0;
}

function parsePct(str){
  // percentual ao mês (ex.: "0,8" -> 0.008)
  if(!str) return 0;
  const clean = String(str).replace(/[^\d,.-]/g,"").replace(",", ".");
  const n = Number(clean);
  if(!Number.isFinite(n)) return 0;
  return n / 100;
}

function formatBRL(n){
  return (n || 0).toLocaleString("pt-BR", { style:"currency", currency:"BRL" });
}

function formatPct(r){
  return (r * 100).toLocaleString("pt-BR", { maximumFractionDigits: 4 }) + "%";
}

function clamp(n, min, max){
  return Math.max(min, Math.min(max, n));
}

function setChipActive(group, value){
  document.querySelectorAll(`.chip[data-group="${group}"]`).forEach(btn => {
    btn.classList.toggle("active", btn.dataset.value === String(value));
  });
}

function computeMonthly(){
  const v = Object.fromEntries(moneyInputs.map(k => [k, parseBRL($(k).value)]));
  const includeLeisure = $("includeLeisure").checked;

  const essential =
    v.rent + v.utilities + v.internet + v.transportEdu + v.groceries + v.healthPlan + v.otherEssentials +
    (includeLeisure ? v.leisure : 0);

  const total =
    v.rent + v.utilities + v.internet + v.transportEdu + v.groceries + v.healthPlan + v.otherEssentials + v.leisure;

  return { essential, total };
}

/**
 * Modelo de meses:
 * - Base = 3 meses
 * - Cada fator 0..2 pontos
 * - Extra = round(score/3) -> ~1 mês a cada 3 pontos
 * - Limites: 3..maxMonths
 */
function computeMonths(){
  const missing = Object.entries(groups).filter(([,v]) => v === null).map(([k]) => k);

  const base = 3;
  const score =
    (groups.age ?? 0) +
    (groups.deps ?? 0) +
    (groups.job ?? 0) +
    (groups.sector ?? 0) +
    (groups.market ?? 0) +
    (groups.income ?? 0) +
    (groups.ins ?? 0) +
    (groups.debt ?? 0) +
    (groups.credit ?? 0);

  const extra = Math.round(score / 3);
  const maxMonths = Number($("maxMonths").value || 12);
  const months = clamp(base + extra, 3, maxMonths);

  return { months, score, missing, base, extra, maxMonths };
}

function computeStarter(essential){
  return Math.max(2000, 0.5 * essential);
}

/**
 * PMT (aporte mensal) para atingir FV em n meses com taxa r (ao mês)
 * FV = PV(1+r)^n + PMT * (((1+r)^n - 1) / r)
 * => PMT = (FV - PV(1+r)^n) * r / ((1+r)^n - 1)
 *
 * Se r = 0: PMT = (FV - PV) / n
 */
function computePMT(PV, FV, r, n){
  if(n <= 0) return Infinity;
  if(r === 0) return (FV - PV) / n;

  const pow = Math.pow(1 + r, n);
  const denom = (pow - 1);
  if(denom === 0) return Infinity;

  return (FV - PV * pow) * r / denom;
}

function computePlan(){
  const PV = parseBRL($("currentSaved").value);
  const FV = parseBRL($("targetReserve").value);
  const n = Number($("targetMonths").value || 12);
  const r = parsePct($("monthlyRate").value);

  const gap = FV - PV;

  if(FV <= 0 || n <= 0){
    return { ok:false, PV, FV, n, r, gap, pmt: null, fvProj: null };
  }

  if(gap <= 0){
    return { ok:true, PV, FV, n, r, gap, pmt: 0, fvProj: PV };
  }

  const pmt = computePMT(PV, FV, r, n);

  // projeção usando o PMT calculado (para mostrar consistência)
  let fvProj;
  if(r === 0){
    fvProj = PV + pmt * n;
  } else {
    const pow = Math.pow(1 + r, n);
    fvProj = PV * pow + pmt * ((pow - 1) / r);
  }

  return { ok:true, PV, FV, n, r, gap, pmt, fvProj };
}

function persistState(){
  const state = {
    inputs: Object.fromEntries(moneyInputs.map(k => [k, $(k).value])),
    plan: Object.fromEntries(planInputs.map(k => [k, $(k).value])),
    includeLeisure: $("includeLeisure").checked,
    maxMonths: $("maxMonths").value,
    targetMonths: $("targetMonths").value,
    groups,
    activeTab: document.querySelector(".tab.active")?.dataset?.tab || "calc"
  };
  localStorage.setItem("aporte_re_state_v2", JSON.stringify(state));
}

function loadState(){
  try{
    const raw = localStorage.getItem("aporte_re_state_v2");
    if(!raw) return;
    const s = JSON.parse(raw);

    if(s?.inputs){
      for(const [k,v] of Object.entries(s.inputs)){
        if($(k)) $(k).value = v;
      }
    }
    if(s?.plan){
      for(const [k,v] of Object.entries(s.plan)){
        if($(k)) $(k).value = v;
      }
    }

    if(typeof s?.includeLeisure === "boolean") $("includeLeisure").checked = s.includeLeisure;
    if(s?.maxMonths) $("maxMonths").value = s.maxMonths;
    if(s?.targetMonths) $("targetMonths").value = s.targetMonths;

    if(s?.groups){
      for(const [k,v] of Object.entries(s.groups)){
        if(Object.prototype.hasOwnProperty.call(groups, k)){
          groups[k] = (v === null || v === undefined) ? null : Number(v);
          if(groups[k] !== null) setChipActive(k, groups[k]);
        }
      }
    }

    if(s?.activeTab){
      setTab(s.activeTab, { push:false });
    }
  } catch(e){
    // ignore
  }
}

function applyFromURL(){
  const p = new URLSearchParams(location.search);
  if([...p.keys()].length === 0) return;

  // calc inputs
  moneyInputs.forEach(k => {
    if(p.has(k)){
      const n = Number(p.get(k));
      if(Number.isFinite(n)){
        $(k).value = n.toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 });
      }
    }
  });

  $("includeLeisure").checked = p.get("incL") === "1";

  if(p.has("maxM")){
    $("maxMonths").value = String(clamp(Number(p.get("maxM")), 6, 18));
  }

  // chips
  Object.keys(groups).forEach(k => {
    if(p.has(k)){
      const v = clamp(Number(p.get(k)), 0, 2);
      groups[k] = v;
      setChipActive(k, v);
    }
  });

  // plan inputs
  if(p.has("pv")){
    const pv = Number(p.get("pv"));
    if(Number.isFinite(pv)) $("currentSaved").value = pv.toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 });
  }
  if(p.has("fv")){
    const fv = Number(p.get("fv"));
    if(Number.isFinite(fv)) $("targetReserve").value = fv.toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 });
  }
  if(p.has("n")){
    $("targetMonths").value = String(clamp(Number(p.get("n")), 1, 36));
  }
  if(p.has("r")){
    const rp = Number(p.get("r"));
    if(Number.isFinite(rp)) $("monthlyRate").value = String(rp).replace(".", ",");
  }

  if(p.has("tab")){
    setTab(p.get("tab"), { push:false });
  }
}

function buildShareLink(){
  const params = new URLSearchParams();

  moneyInputs.forEach(k => {
    const n = parseBRL($(k).value);
    if(n > 0) params.set(k, String(n));
  });
  params.set("incL", $("includeLeisure").checked ? "1" : "0");
  params.set("maxM", $("maxMonths").value);

  Object.entries(groups).forEach(([k,v]) => {
    if(v !== null) params.set(k, String(v));
  });

  // plan
  const pv = parseBRL($("currentSaved").value);
  const fv = parseBRL($("targetReserve").value);
  const n = Number($("targetMonths").value || 12);
  const rPct = (parsePct($("monthlyRate").value) * 100);

  if(pv > 0) params.set("pv", String(pv));
  if(fv > 0) params.set("fv", String(fv));
  if(n) params.set("n", String(n));
  if(rPct > 0) params.set("r", String(rPct));

  params.set("tab", document.querySelector(".tab.active")?.dataset?.tab || "calc");

  return `${location.origin}${location.pathname}?${params.toString()}`;
}

function copyShareLink(){
  const url = buildShareLink();
  navigator.clipboard.writeText(url).then(() => {
    alert("Link copiado!");
  }).catch(() => {
    prompt("Copie o link:", url);
  });
}

function resetAll(){
  moneyInputs.forEach(k => $(k).value = "");
  planInputs.forEach(k => $(k).value = "");
  $("includeLeisure").checked = false;
  $("maxMonths").value = "12";
  $("targetMonths").value = "12";

  Object.keys(groups).forEach(k => groups[k] = null);
  document.querySelectorAll(".chip").forEach(btn => btn.classList.remove("active"));

  localStorage.removeItem("aporte_re_state_v2");
  setTab("calc", { push:false });
  updateUI();
}

function setTab(tab, { push=true } = {}){
  const safe = (tab === "plan") ? "plan" : "calc";

  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === safe));
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.dataset.page === safe));

  if(push){
    const url = buildShareLink();
    history.replaceState(null, "", url);
  }
  persistState();
}

function downloadPDF(){
  // A forma mais confiável em site estático é usar o "Salvar como PDF" do navegador via impressão.
  // Já incluímos CSS @media print para gerar um PDF limpo.
  window.print();
}

function updateCalcUI(){
  const { essential, total } = computeMonthly();
  $("essentialMonthly").textContent = formatBRL(essential);
  $("totalMonthly").textContent = formatBRL(total);

  const { months, score, missing, base, extra, maxMonths } = computeMonths();
  $("maxMonthsLabel").textContent = String(maxMonths);

  const ready = essential > 0 && missing.length === 0;

  if(!ready){
    $("monthsRec").textContent = "—";
    $("reserveRec").textContent = "—";

    if(essential <= 0){
      $("monthsExpl").textContent = "Preencha suas despesas para calcular.";
      $("reserveExpl").textContent = "A reserva é baseada no custo essencial mensal.";
    } else {
      $("monthsExpl").textContent = "Preencha todos os campos de risco.";
      $("reserveExpl").textContent = "Essencial × meses (quando tudo estiver preenchido).";
    }
  } else {
    $("monthsRec").textContent = `${months} meses`;
    $("reserveRec").textContent = formatBRL(essential * months);
    $("monthsExpl").textContent = `Base ${base} + ajuste ${extra} (score ${score}/18).`;
    $("reserveExpl").textContent = `Reserva = ${formatBRL(essential)} × ${months}.`;
  }

  // colchão
  if(essential > 0){
    const starter = computeStarter(essential);
    $("starterValue").textContent = formatBRL(starter);
    $("starterExpl").textContent = "Meta inicial para emergências comuns antes de completar a reserva total.";
  } else {
    $("starterValue").textContent = "—";
    $("starterExpl").textContent = "Preencha as despesas essenciais para estimar um colchão inicial.";
  }

  // aviso dívida
  $("debtWarning").hidden = !(groups.debt === 2);

  // hint essencial
  $("essentialHint").textContent = $("includeLeisure").checked
    ? "Inclui lazer (marcado como essencial)."
    : "Sem lazer (padrão: essencial).";
}

function updatePlanUI(){
  $("targetMonthsLabel").textContent = String($("targetMonths").value || 12);

  const { ok, PV, FV, n, r, gap, pmt, fvProj } = computePlan();

  if(!ok){
    $("pmtValue").textContent = "—";
    $("gapValue").textContent = "—";
    $("fvValue").textContent = "—";
    $("rateUsed").textContent = "—";
    $("pmtExpl").textContent = "Preencha meta e prazo (e, se quiser, taxa mensal).";
    $("planWarning").hidden = true;
    return;
  }

  $("gapValue").textContent = formatBRL(Math.max(0, gap));
  $("rateUsed").textContent = formatPct(r);

  if(gap <= 0){
    $("pmtValue").textContent = formatBRL(0);
    $("fvValue").textContent = formatBRL(PV);
    $("pmtExpl").textContent = "Você já atingiu a meta.";
    $("planWarning").hidden = false;
    return;
  }

  // Se pmt muito baixo/negativo (pode acontecer com taxa alta e PV grande), clamp para 0
  const pmtSafe = Math.max(0, pmt);

  $("pmtValue").textContent = formatBRL(pmtSafe);
  $("fvValue").textContent = formatBRL(fvProj);
  $("pmtExpl").textContent = (r === 0)
    ? "Aporte linear (sem rendimento)."
    : "Aporte com rendimento mensal informado.";

  $("planWarning").hidden = true;
}

function updateUI(){
  updateCalcUI();
  updatePlanUI();
  persistState();
}

function wireEvents(){
  // Tabs
  document.querySelectorAll(".tab").forEach(b => {
    b.addEventListener("click", () => setTab(b.dataset.tab));
  });

  // calc values
  moneyInputs.forEach(id => {
    const el = $(id);
    el.addEventListener("input", updateUI);
    el.addEventListener("blur", () => {
      const n = parseBRL(el.value);
      el.value = n ? n.toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 }) : "";
      updateUI();
    });
  });

  $("includeLeisure").addEventListener("change", updateUI);
  $("maxMonths").addEventListener("input", updateUI);

  // chips
  document.querySelectorAll(".chip").forEach(btn => {
    btn.addEventListener("click", () => {
      const group = btn.dataset.group;
      const value = Number(btn.dataset.value);
      groups[group] = value;
      setChipActive(group, value);
      updateUI();
    });
  });

  // plan values
  planInputs.forEach(id => {
    const el = $(id);
    el.addEventListener("input", updateUI);
    el.addEventListener("blur", () => {
      if(id !== "monthlyRate"){
        const n = parseBRL(el.value);
        el.value = n ? n.toLocaleString("pt-BR", { minimumFractionDigits:2, maximumFractionDigits:2 }) : "";
      } else {
        // taxa: manter como digitado, só limpar caracteres ruins
        el.value = String(el.value || "").replace(/[^\d,.-]/g,"");
      }
      updateUI();
    });
  });

  $("targetMonths").addEventListener("input", updateUI);

  // actions
  $("btnShare").addEventListener("click", copyShareLink);
  $("btnReset").addEventListener("click", resetAll);
  $("btnPdf").addEventListener("click", downloadPDF);
}

function init(){
  applyFromURL();
  loadState();
  wireEvents();
  updateUI();
}

init();
