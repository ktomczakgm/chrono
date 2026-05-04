const STORAGE_KEY = "courcelles_chronos_final";
const ADMIN_PASSWORD = "Courcelles2026!";

const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");
const passwordEl = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");
const filterAtelier = document.getElementById("filterAtelier");
const filterFamily = document.getElementById("filterFamily");
const searchProduct = document.getElementById("searchProduct");
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const adminActions = document.getElementById("adminActions");

function getLogs(){ return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
function saveLogs(logs){ localStorage.setItem(STORAGE_KEY, JSON.stringify(logs)); }
function formatDate(iso){ return new Date(iso).toLocaleDateString("fr-FR"); }
function formatClock(iso){ return new Date(iso).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"}); }
function formatDuration(seconds){
  if(!seconds) return "0 min";
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if(h > 0) return `${h}h${String(m).padStart(2,"0")}`;
  return `${m} min`;
}
function formatPlanned(hours){
  if(hours === null || hours === undefined) return "Non défini";
  if(hours < 1) return `${Math.round(hours * 60)} min`;
  return `${String(hours).replace(".", ",")} h`;
}
function initFilters(){
  const families = [...new Set(window.COURCELLES_PRODUCTS.map(p => p.family))];
  families.forEach(f => filterFamily.add(new Option(f, f)));
}
function filteredLogs(){
  const atelier = filterAtelier.value;
  const family = filterFamily.value;
  const query = searchProduct.value.trim().toLowerCase();

  return getLogs().filter(item => {
    const okAtelier = !atelier || item.atelier === atelier;
    const okFamily = !family || item.family === family;
    const okQuery = !query || item.product.toLowerCase().includes(query);
    return okAtelier && okFamily && okQuery;
  });
}
function groupBy(logs, key){
  return logs.reduce((acc, item) => {
    const group = item[key] || "Non renseigné";
    if(!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {});
}
function renderKpis(logs){
  const total = logs.length;
  const avg = total ? logs.reduce((sum, x) => sum + x.durationSeconds, 0) / total : 0;

  document.getElementById("kpiTotal").textContent = total;
  document.getElementById("kpiAteliers").textContent = new Set(logs.map(x => x.atelier)).size;
  document.getElementById("kpiProducts").textContent = new Set(logs.map(x => x.product)).size;
  document.getElementById("kpiAverage").textContent = formatDuration(avg);
}
function renderStats(containerId, countId, logs, key){
  const container = document.getElementById(containerId);
  const groups = groupBy(logs, key);
  const rows = Object.entries(groups).map(([name, items]) => ({
    name,
    count: items.length,
    avg: items.reduce((sum, x) => sum + x.durationSeconds, 0) / items.length
  })).sort((a,b) => b.count - a.count);

  document.getElementById(countId).textContent = rows.length;
  container.innerHTML = rows.length ? "" : '<p>Aucune donnée.</p>';

  const max = Math.max(...rows.map(r => r.count), 1);
  rows.slice(0, 15).forEach(row => {
    const div = document.createElement("div");
    div.className = "stat-row";
    div.innerHTML = `
      <strong>${row.name}</strong>
      <span>${row.count} fois</span>
      <span>${formatDuration(row.avg)}</span>
      <div class="bar"><i style="width:${Math.max(8, (row.count / max) * 100)}%"></i></div>
    `;
    container.appendChild(div);
  });
}
function renderHistory(logs){
  const tbody = document.getElementById("historyBody");
  document.getElementById("historyCount").textContent = `${logs.length} ligne${logs.length > 1 ? "s" : ""}`;
  tbody.innerHTML = logs.length ? "" : '<tr><td colspan="10">Aucun chrono enregistré.</td></tr>';

  logs.forEach(item => {
    const plannedSeconds = item.plannedHours ? item.plannedHours * 3600 : null;
    const diff = plannedSeconds ? item.durationSeconds - plannedSeconds : null;
    const diffHtml = diff === null
      ? "—"
      : `<span class="${diff <= 0 ? "diff-good" : "diff-bad"}">${diff <= 0 ? "-" : "+"}${formatDuration(Math.abs(diff))}</span>`;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${formatDate(item.startTime)}</td>
      <td><span class="badge">${item.atelier}</span></td>
      <td>${item.family}</td>
      <td>${item.product}</td>
      <td>${formatPlanned(item.plannedHours)}</td>
      <td>${formatClock(item.startTime)}</td>
      <td>${formatClock(item.endTime)}</td>
      <td><strong>${formatDuration(item.durationSeconds)}</strong></td>
      <td>${diffHtml}</td>
      <td><button class="delete-btn" data-id="${item.id}">Supprimer</button></td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", () => deleteChrono(btn.dataset.id));
  });
}
function render(){
  const logs = filteredLogs();
  renderKpis(logs);
  renderStats("atelierStats", "atelierStatCount", logs, "atelier");
  renderStats("productStats", "productStatCount", logs, "product");
  renderHistory(logs);
}
function deleteChrono(id){
  if(!confirm("Supprimer ce chrono ?")) return;
  const logs = getLogs().filter(item => item.id !== id);
  saveLogs(logs);
  render();
}
function exportCSV(){
  const logs = filteredLogs();
  const header = ["Date","Atelier","Famille","Produit","Temps prévu","Début","Fin","Durée réelle secondes","Durée réelle","Détails"];
  const rows = logs.map(x => [
    formatDate(x.startTime),
    x.atelier,
    x.family,
    x.product,
    formatPlanned(x.plannedHours),
    formatClock(x.startTime),
    formatClock(x.endTime),
    x.durationSeconds,
    formatDuration(x.durationSeconds),
    x.details || ""
  ]);
  const csv = [header, ...rows]
    .map(row => row.map(value => `"${String(value).replaceAll('"','""')}"`).join(";"))
    .join("\n");

  const blob = new Blob(["\ufeff" + csv], {type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "chronos-courcelles.csv";
  a.click();
  URL.revokeObjectURL(url);
}
function resetData(){
  if(!confirm("Supprimer toutes les données de démonstration ?")) return;
  saveLogs([]);
  render();
}
function login(){
  if(passwordEl.value === ADMIN_PASSWORD){
    sessionStorage.setItem("courcelles_admin_final", "1");
    loginScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
    render();
  } else {
    loginError.textContent = "Mot de passe incorrect.";
  }
}
loginBtn.addEventListener("click", login);
passwordEl.addEventListener("keydown", e => { if(e.key === "Enter") login(); });
document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("courcelles_admin_final");
  location.reload();
});
document.getElementById("exportBtn").addEventListener("click", exportCSV);
document.getElementById("resetBtn").addEventListener("click", resetData);
if (mobileMenuBtn && adminActions) mobileMenuBtn.addEventListener("click", () => adminActions.classList.toggle("open"));
[filterAtelier, filterFamily, searchProduct].forEach(el => el.addEventListener("input", render));

initFilters();
if(sessionStorage.getItem("courcelles_admin_final") === "1"){
  loginScreen.classList.add("hidden");
  dashboard.classList.remove("hidden");
  render();
}
