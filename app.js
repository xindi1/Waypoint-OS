const KEY="waypoint_os_v1";
let state=load();
const $=id=>document.getElementById(id);
const today=()=>new Date().toISOString().slice(0,10);
const timeNow=()=>new Date().toTimeString().slice(0,5);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const selected={energy:"Steady",clarity:"Clear"};

function load(){try{return JSON.parse(localStorage.getItem(KEY))||{entries:[],theme:"light"}}catch{return{entries:[],theme:"light"}}}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function esc(str){return String(str??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function splitTags(v){return String(v||"").split(",").map(x=>x.trim()).filter(Boolean)}

document.addEventListener("DOMContentLoaded",()=>{
 document.documentElement.dataset.theme=state.theme||"light";
 $("entryDate").value=today(); $("entryTime").value=timeNow();
 bind(); renderAll();
 if("serviceWorker" in navigator) navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
});

function bind(){
 document.querySelectorAll(".tab").forEach(btn=>btn.onclick=()=>{document.querySelectorAll(".tab").forEach(b=>b.classList.remove("active"));document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));btn.classList.add("active");$(btn.dataset.tab).classList.add("active");renderAll()});
 $("themeBtn").onclick=()=>{state.theme=state.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=state.theme;save()};
 document.querySelectorAll(".choice").forEach(btn=>btn.onclick=()=>{const group=btn.dataset.group;selected[group]=btn.dataset.value;document.querySelectorAll(`.choice[data-group="${group}"]`).forEach(b=>b.classList.remove("active"));btn.classList.add("active")});
 $("saveBtn").onclick=saveEntry; $("search").oninput=renderEntries;
 $("exportBtn").onclick=exportData; $("importFile").onchange=importData; $("copyBtn").onclick=copySummary;
 $("resetBtn").onclick=()=>{if(confirm("Reset all Waypoint OS data on this device?")){state={entries:[],theme:state.theme||"light"};save();renderAll()}};
}

function saveEntry(){
 const title=$("title").value.trim();
 const surfaced=$("surfaced").value.trim();
 if(!title&&!surfaced){alert("Add a title or what surfaced.");return}
 state.entries.unshift({
  id:uid(),title:title||"Untitled waypoint",date:$("entryDate").value||today(),time:$("entryTime").value||timeNow(),
  mode:$("mode").value,phase:$("phase").value,route:$("route").value.trim(),duration:$("duration").value.trim(),
  energy:selected.energy,clarity:selected.clarity,sunlight:$("sunlight").value,traffic:$("traffic").value,sound:$("sound").value,body:$("body").value,
  surfaced,realization:$("realization").value.trim(),themes:splitTags($("themes").value),createdAt:new Date().toISOString()
 });
 ["title","route","duration","surfaced","realization","themes"].forEach(id=>$(id).value="");
 $("entryDate").value=today(); $("entryTime").value=timeNow();
 save();renderAll();
}

function renderAll(){
 $("entryCount").textContent=state.entries.length;
 $("todayCount").textContent=state.entries.filter(e=>e.date===today()).length;
 $("driveCount").textContent=state.entries.filter(e=>["Driving","Road Trip","Commute","Return Trip"].includes(e.mode)).length;
 renderEntries(); renderPatterns();
}

function renderEntries(){
 const q=($("search")?.value||"").toLowerCase();
 let entries=state.entries;
 if(q) entries=entries.filter(e=>[e.title,e.date,e.time,e.mode,e.phase,e.route,e.duration,e.energy,e.clarity,e.sunlight,e.traffic,e.sound,e.body,e.surfaced,e.realization,...(e.themes||[])].join(" ").toLowerCase().includes(q));
 const list=$("entryList");
 if(!entries.length){list.innerHTML='<div class="empty">No waypoint entries yet.</div>';return}
 list.innerHTML=entries.map(e=>`<div class="item">
 <h3>${esc(e.title)}</h3>
 <p class="muted">${esc(e.date)} ${esc(e.time)} · ${esc(e.mode)} · ${esc(e.phase)}</p>
 ${e.route?`<p><strong>Route:</strong> ${esc(e.route)}</p>`:""}
 ${e.surfaced?`<p>${esc(e.surfaced)}</p>`:""}
 ${e.realization?`<p><strong>Realization:</strong> ${esc(e.realization)}</p>`:""}
 <div class="meta">
  <span class="pill">${esc(e.energy)}</span><span class="pill">${esc(e.clarity)}</span><span class="pill">${esc(e.sunlight)}</span><span class="pill">${esc(e.body)}</span>
  ${(e.themes||[]).map(t=>`<span class="pill">#${esc(t)}</span>`).join("")}
 </div>
 <div class="actions"><button onclick="deleteEntry('${e.id}')">Delete</button></div>
 </div>`).join("");
}
function deleteEntry(id){if(!confirm("Delete this waypoint?"))return;state.entries=state.entries.filter(e=>e.id!==id);save();renderAll()} window.deleteEntry=deleteEntry;

function counts(items){const m={};items.filter(Boolean).forEach(i=>{const k=i.trim();m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function renderPatterns(){
 const themes=counts(state.entries.flatMap(e=>e.themes||[]));
 const modes=counts(state.entries.map(e=>e.mode));
 $("themeList").innerHTML=themes.length?themes.map(([k,v])=>`<span class="chip">#${esc(k)} · ${v}</span>`).join(""):'<div class="empty">No themes yet.</div>';
 $("modeList").innerHTML=modes.length?modes.map(([k,v])=>`<span class="chip">${esc(k)} · ${v}</span>`).join(""):'<div class="empty">No movement modes yet.</div>';
 const realizations=state.entries.filter(e=>e.realization).slice(0,6);
 $("recentRealizations").innerHTML=realizations.length?realizations.map(e=>`<div class="item"><h3>${esc(e.title)}</h3><p>${esc(e.realization)}</p><div class="meta"><span class="pill">${esc(e.date)}</span><span class="pill">${esc(e.mode)}</span></div></div>`).join(""):'<div class="empty">No realizations captured yet.</div>';
}

function exportData(){const payload={app:"Waypoint OS v1",exportedAt:new Date().toISOString(),state};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`waypoint-os-${today()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importData(e){const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const p=JSON.parse(reader.result);state=p.state||p;if(!state.entries)state.entries=[];if(!state.theme)state.theme="light";save();document.documentElement.dataset.theme=state.theme;renderAll()}catch{alert("Invalid JSON file.")}e.target.value=""};reader.readAsText(file)}
async function copySummary(){const summary=["Waypoint OS Summary",`Entries: ${state.entries.length}`,"","Recent Realizations:",...state.entries.filter(e=>e.realization).slice(0,10).map(e=>`- ${e.title} (${e.date}, ${e.mode}): ${e.realization}`)].join("\\n");try{await navigator.clipboard.writeText(summary);alert("Summary copied.")}catch{alert(summary)}}
