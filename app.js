const STORAGE_KEY = "courcelles_chronos_final";
let startTime = null;
let timerInterval = null;

const atelierEl = document.getElementById("atelier");
const familyEl = document.getElementById("family");
const productEl = document.getElementById("product");
const otherBox = document.getElementById("otherBox");
const otherProductEl = document.getElementById("otherProduct");
const productInfo = document.getElementById("productInfo");
const timerEl = document.getElementById("timer");
const timerStatus = document.getElementById("timerStatus");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const toast = document.getElementById("toast");

function getLogs(){ return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
function saveLogs(logs){ localStorage.setItem(STORAGE_KEY, JSON.stringify(logs)); }
function showToast(message){ toast.textContent = message; toast.classList.add("show"); setTimeout(()=>toast.classList.remove("show"),2400); }
function formatTimer(seconds){
  const h = String(Math.floor(seconds / 3600)).padStart(2,"0");
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2,"0");
  const s = String(seconds % 60).padStart(2,"0");
  return `${h}:${m}:${s}`;
}
function formatPlanned(hours){
  if(hours === null || hours === undefined) return "Non défini";
  if(hours < 1) return `${Math.round(hours * 60)} min`;
  return `${String(hours).replace(".", ",")} h`;
}
function selectedProduct(){
  return window.COURCELLES_PRODUCTS.find(p => p.name === productEl.value);
}
function initFamilies(){
  const families = [...new Set(window.COURCELLES_PRODUCTS.map(p => p.family))];
  families.forEach(f => familyEl.add(new Option(f, f)));
  renderProducts();
}
function renderProducts(){
  const family = familyEl.value;
  productEl.innerHTML = '<option value="">Sélectionner un produit</option>';
  window.COURCELLES_PRODUCTS
    .filter(p => !family || p.family === family || p.name === "Autre")
    .forEach(p => {
      productEl.add(new Option(p.name, p.name)); // heures masquées côté ouvrier
    });
  updateProductInfo();
}
function updateProductInfo(){
  const isOther = productEl.value === "Autre";
  otherBox.classList.toggle("hidden", !isOther);
  otherProductEl.required = isOther;
}

function validate(){
  if(!atelierEl.value || !familyEl.value || !productEl.value){
    showToast("Merci de remplir tous les champs.");
    return false;
  }
  if(productEl.value === "Autre" && !otherProductEl.value.trim()){
    showToast("Merci de préciser le produit.");
    return false;
  }
  return true;
}
function lockForm(locked){
  atelierEl.disabled = locked;
  familyEl.disabled = locked;
  productEl.disabled = locked;
  otherProductEl.disabled = locked;
}
function startChrono(){
  if(!validate()) return;
  startTime = new Date();
  startBtn.disabled = true;
  stopBtn.disabled = false;
  lockForm(true);
  timerStatus.textContent = "Chrono en cours";

  timerInterval = setInterval(() => {
    const diff = Math.floor((new Date() - startTime) / 1000);
    timerEl.textContent = formatTimer(diff);
  }, 1000);

  showToast("Chrono démarré.");
}
function stopChrono(){
  if(!startTime){
    showToast("Aucun chrono en cours.");
    return;
  }

  clearInterval(timerInterval);
  const endTime = new Date();
  const durationSeconds = Math.max(1, Math.round((endTime - startTime) / 1000));
  const p = selectedProduct();
  const productName = productEl.value === "Autre" ? otherProductEl.value.trim() : productEl.value;

  const entry = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    atelier: atelierEl.value,
    family: p?.family || familyEl.value || "Autre",
    product: productName,
    productRef: productEl.value,
    plannedHours: p?.plannedHours ?? null,
    details: p?.details || "",
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
    durationSeconds
  };

  const logs = getLogs();
  logs.unshift(entry);
  saveLogs(logs);

  startTime = null;
  timerEl.textContent = "00:00:00";
  timerStatus.textContent = "Temps enregistré";
  startBtn.disabled = false;
  stopBtn.disabled = true;
  lockForm(false);
  productEl.value = "";
  otherProductEl.value = "";
  updateProductInfo();

  showToast("Temps enregistré.");
}
familyEl.addEventListener("change", renderProducts);
productEl.addEventListener("change", updateProductInfo);
startBtn.addEventListener("click", startChrono);
stopBtn.addEventListener("click", stopChrono);
initFamilies();
