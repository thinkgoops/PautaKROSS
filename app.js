// Pega aquí la URL de implementación de tu Google Apps Script.
const API_URL = "https://script.google.com/macros/s/AKfycbwTG2AmolLp80KYFmIyTg-tKJYOYCUJKnZVJZDX77p0jU5XVLkW883rthCprNTUbAHKig/exec";

let teams = [];
let currentStation = 1;
let toastTimer;

const $ = (id) => document.getElementById(id);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function jsonp(params) {
  return new Promise((resolve, reject) => {
    if (!API_URL.startsWith("https://")) return reject(new Error("Falta configurar la URL de Apps Script en app.js."));
    const callback = "gs_cb_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const timer = setTimeout(() => { cleanup(); reject(new Error("Tiempo de espera agotado. Revisa la conexión.")); }, 15000);
    function cleanup(){ clearTimeout(timer); delete window[callback]; script.remove(); }
    window[callback] = data => { cleanup(); resolve(data); };
    const query = new URLSearchParams({...params, callback});
    script.src = API_URL + "?" + query.toString();
    script.onerror = () => { cleanup(); reject(new Error("No se pudo conectar con Google Sheets.")); };
    document.body.appendChild(script);
  });
}

async function loadData(showStatus=true) {
  if(showStatus) setConnection("Conectando con la planilla…");
  try {
    const result = await jsonp({action:"list"});
    if(!result.ok) throw new Error(result.error || "No fue posible cargar los datos.");
    teams = result.teams || [];
    renderAll();
    setConnection("Conectado · Datos sincronizados con Google Sheets", "ok");
  } catch(err) {
    setConnection(err.message, "error");
    if(!teams.length) $("leaderboardBody").innerHTML = `<tr><td colspan="9" class="empty">${esc(err.message)}</td></tr>`;
  }
}

function setConnection(message, state=""){ $("connection").textContent=message; $("connection").className="connection "+state; }
function notify(message){ const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2600); }
function total(team){ return [1,2,3,4,5,6].reduce((sum,n)=>sum+(Number(team["ST"+n])||0),0); }
function teamLabel(team){ return team.NOM_EQ || team.ID_EQ; }

function renderLeaderboard(){
  const sorted=[...teams].sort((a,b)=>total(b)-total(a)||String(a.ID_EQ).localeCompare(String(b.ID_EQ)));
  $("teamCount").textContent=teams.length+" equipos";
  $("leaderboardBody").innerHTML=sorted.map((t,i)=>`<tr><td class="rank">${i+1}</td><td class="team-name">${esc(teamLabel(t))}<br><small style="color:#8792a4;font-weight:400">${esc(t.ID_EQ)}</small></td>${[1,2,3,4,5,6].map(n=>`<td>${Number(t["ST"+n])||0}</td>`).join("")}<td class="total">${total(t)}</td></tr>`).join("") || '<tr><td colspan="9" class="empty">No hay equipos registrados.</td></tr>';
}
function renderStation(){
  $("stationTitle").textContent="Estación "+currentStation;
  $("stationList").innerHTML=teams.map(t=>`<article class="team-card"><div class="team-meta"><strong>${esc(teamLabel(t))}</strong><small>${esc(t.ID_EQ)}</small></div><form class="score-form" data-id="${esc(t.ID_EQ)}"><input class="score-input" type="number" step="1" inputmode="numeric" aria-label="Puntaje de ${esc(teamLabel(t))}" value="${Number(t["ST"+currentStation])||0}"><button class="button button-primary" type="submit">Guardar</button></form></article>`).join("");
  $("stationList").querySelectorAll("form").forEach(form=>form.addEventListener("submit",saveScore));
}
function renderNames(){
  $("namesList").innerHTML=teams.map(t=>`<article class="team-card"><div class="team-meta"><strong>${esc(t.ID_EQ)}</strong><small>Nombre del equipo</small></div><form class="score-form" data-id="${esc(t.ID_EQ)}"><input class="name-input" maxlength="40" aria-label="Nombre de ${esc(t.ID_EQ)}" placeholder="Nombre del equipo" value="${esc(t.NOM_EQ||"")}"><button class="button button-primary" type="submit">Guardar</button></form></article>`).join("");
  $("namesList").querySelectorAll("form").forEach(form=>form.addEventListener("submit",saveName));
}
function renderAll(){renderLeaderboard();renderStation();renderNames();}

async function saveScore(event){
  event.preventDefault(); const form=event.currentTarget; const button=form.querySelector("button"); const score=form.querySelector("input").value;
  if(score.trim()==="" || !Number.isFinite(Number(score))) return notify("Ingresa un puntaje válido.");
  button.disabled=true;
  try{const r=await jsonp({action:"update",id:form.dataset.id,field:"ST"+currentStation,value:score});if(!r.ok)throw new Error(r.error||"Error al guardar.");notify("Puntaje guardado.");await loadData(false);}
  catch(e){notify(e.message);}finally{button.disabled=false;}
}
async function saveName(event){
  event.preventDefault(); const form=event.currentTarget; const button=form.querySelector("button"); const name=form.querySelector("input").value.trim();
  if(!name) return notify("Escribe un nombre para el equipo.");
  button.disabled=true;
  try{const r=await jsonp({action:"update",id:form.dataset.id,field:"NOM_EQ",value:name});if(!r.ok)throw new Error(r.error||"Error al guardar.");notify("Nombre actualizado.");await loadData(false);}
  catch(e){notify(e.message);}finally{button.disabled=false;}
}

function activateTab(tab){
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b===tab));
  $("leaderboardView").classList.toggle("hidden",tab.dataset.tab!=="leaderboard");
  $("stationView").classList.toggle("hidden",tab.dataset.tab!=="station");
  $("namesView").classList.toggle("hidden",tab.dataset.tab!=="names");
  if(tab.dataset.tab==="station"){currentStation=Number(tab.dataset.station);renderStation();}
}
document.querySelectorAll(".tab").forEach(tab=>tab.addEventListener("click",()=>activateTab(tab)));
$("refreshBtn").addEventListener("click",()=>loadData());
loadData();
setInterval(()=>loadData(false),60000);