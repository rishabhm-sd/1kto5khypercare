// 1K-5K Hypercare tracker site — renders data/*.json written daily by the sheet's Apps Script.
const PAGES = [
  ["index.html", "Summary"], ["all-sellers.html", "All Sellers"],
  ["pause-pd.html", "N-Days Pause - PD"], ["pause-ss.html", "N-Days Pause - SS"],
  ["loss.html", "Loss Account"], ["non-scaling.html", "Non-Scaling"]
];
const here = location.pathname.split("/").pop() || "index.html";
document.getElementById("nav").innerHTML = PAGES.map(([h, t]) =>
  `<a href="${h}" class="${h === here ? "on" : ""}">${t}</a>`).join("");

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const num = s => { const m = String(s ?? "").replace(/[₹$,%\s]/g, "").match(/^-?\d+(\.\d+)?$/); return m ? parseFloat(m[0]) : null; };
const dmy = s => { const m = String(s ?? "").match(/^(\d{2})[-\/](\w{3}|\d{2})[-\/](\d{2,4})/); if (!m) return null;
  const mon = isNaN(m[2]) ? "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()) / 3 : +m[2] - 1;
  const y = m[3].length === 2 ? 2000 + +m[3] : +m[3]; return new Date(y, mon, +m[1]).getTime(); };
async function load(file) {
  const r = await fetch("data/" + file + "?v=" + Date.now());
  if (!r.ok) throw new Error("not published yet");
  return r.json();
}
function stamp(d) { document.getElementById("sub").textContent = "Updated " + (d.updated || "—") + " · source: 1K-5K Hypercare Tracker"; }

/* ---------- summary ---------- */
async function renderSummary() {
  const el = document.getElementById("app");
  try {
    const d = await load("summary.json"); stamp(d);
    const card = c => `<div class="card"><h3>${esc(c.title)}</h3>
      <div class="big">${esc(c.count)}<small>${esc(c.unit || "")}</small></div>
      ${c.sub ? `<div class="gl">${esc(c.sub)}</div>` : ""}
      ${(c.metrics || []).map(([l, v]) => `<div class="metric"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join("")}</div>`;
    el.innerHTML = `<div class="grid">${d.cards.map(card).join("")}</div>
      <h2>${esc(d.eligibleTitle || "Eligible to move to HC")}</h2><div class="grid">${d.eligible.map(card).join("")}</div>`;
  } catch (e) { el.innerHTML = `<div class="empty">No data yet — run “Publish website” from HC Tools in the sheet.</div>`; }
}

/* ---------- tables ---------- */
const PNL_COLS = ["W-1 PNL", "W-2 PNL"];
const TAG = { OBJ: "c-green", POT: "c-blue", BH: "c-yellow", "BE BH": "c-pink" };
const LONG = ["Last Call Summary", "Last Call (1-liner)"];
function cellClass(h, v) {
  if (PNL_COLS.includes(h)) { const n = num(v); if (n === null) return ""; return n > 5 ? "c-green" : n >= 0 ? "c-yellow" : "c-red"; }
  if (h === "PNL Tag") return TAG[v] || "";
  if (h === "Revival Status") return v === "NA" ? "c-brown" : v === "Revived" ? "c-green" : "";
  if (h === "Comments/Bucket") { const t = String(v).toLowerCase();
    return t.includes("churn") || t.includes("will not") ? "c-maroon" : t.includes("rnr") ? "c-rnr" : t.includes("restart") ? "c-green" : t.includes("pipeline") ? "c-blue" : t.includes("no confirm") ? "c-tan" : ""; }
  return "";
}
async function renderTable(file) {
  const el = document.getElementById("app");
  let d;
  try { d = await load(file); } catch (e) { el.innerHTML = `<div class="empty">No data yet — run “Publish website” from HC Tools in the sheet.</div>`; return; }
  stamp(d);
  const H = d.headers, rows = d.rows.map(r => H.map((_, i) => r[i] ?? ""));
  const numeric = H.map((_, i) => rows.filter(r => r[i] !== "").every(r => num(r[i]) !== null || dmy(r[i]) !== null));
  let sortCol = -1, dir = 1, q = "";
  el.innerHTML = `<div class="tools"><input type="search" id="q" placeholder="Search sellers, GLs, comments…"><span class="count" id="cnt"></span></div>
    <div class="wrap"><table><thead><tr>${H.map((h, i) => `<th data-i="${i}"><span class="h">${esc(h)}<span class="arr"></span></span></th>`).join("")}</tr></thead><tbody id="tb"></tbody></table></div>`;
  const tb = document.getElementById("tb");
  const key = (v, i) => numeric[i] ? (num(v) ?? dmy(v) ?? -Infinity) : String(v).toLowerCase();
  function draw() {
    let rs = q ? rows.filter(r => r.join(" ").toLowerCase().includes(q)) : rows.slice();
    if (sortCol >= 0) rs.sort((a, b) => { const x = key(a[sortCol], sortCol), y = key(b[sortCol], sortCol); return (x > y ? 1 : x < y ? -1 : 0) * dir; });
    const bad = H.indexOf("HC Bucket");
    tb.innerHTML = rs.map(r => `<tr class="${bad >= 0 && /Not in Hypercare|^Moved to/.test(r[bad]) ? "bad" : ""}">${r.map((v, i) => {
      const h = H[i], cls = [cellClass(h, v), numeric[i] && num(v) !== null ? "num" : "", LONG.includes(h) ? "long" : ""].join(" ");
      return `<td class="${cls}">${esc(v)}</td>`; }).join("")}</tr>`).join("");
    document.getElementById("cnt").textContent = rs.length + " of " + rows.length + " sellers";
    document.querySelectorAll("th").forEach((th, i) => th.querySelector(".arr").textContent = i === sortCol ? (dir > 0 ? "▲" : "▼") : "");
  }
  document.querySelectorAll("th").forEach(th => th.onclick = () => { const i = +th.dataset.i; dir = sortCol === i ? -dir : 1; sortCol = i; draw(); });
  document.getElementById("q").oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
  draw();
}

if (window.PAGE_DATA) renderTable(window.PAGE_DATA); else renderSummary();
