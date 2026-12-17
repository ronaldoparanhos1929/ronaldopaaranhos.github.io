const DB_NAME = "MeuGuardadorDeEstudos";
const DB_VERSION = 1;
const STORE = "notes";
const categories = [
  {id:"all",name:"Todos os estudos",emoji:"▦"},
  {id:"Git e GitHub",name:"Git e GitHub",emoji:"⌘"},
  {id:"Python",name:"Python",emoji:"🐍"},
  {id:"JavaScript",name:"JavaScript",emoji:"JS"},
  {id:"HTML e CSS",name:"HTML e CSS",emoji:"🌐"},
  {id:"SQL e Banco de Dados",name:"SQL e Banco de Dados",emoji:"▤"},
  {id:"Power BI",name:"Power BI",emoji:"📊"},
  {id:"Excel",name:"Excel",emoji:"▦"},
  {id:"Automação e APIs",name:"Automação e APIs",emoji:"⚙"},
  {id:"Sistemas e Ferramentas",name:"Sistemas e Ferramentas",emoji:"🖥"},
  {id:"Estudos Gerais",name:"Estudos Gerais",emoji:"✎"}
];
let db, notes = [], currentCategory = "all", currentView = "grid", activeNoteId = null, pendingImages = [], toastTimer;

const $ = id => document.getElementById(id);
const openDB = () => new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB_NAME,DB_VERSION);
  request.onupgradeneeded=()=>{const d=request.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"id"});};
  request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
});
const getAll = () => new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readonly").objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);});
const put = note => new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).put(note);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});
const remove = id => new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).delete(id);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random().toString(16).slice(2));
const escapeHTML = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel = value => new Date(value).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600);}
function categoryName(id){return categories.find(c=>c.id===id)?.name||id;}
function renderNav(){
  $("categoryNav").innerHTML=categories.map(c=>{
    const count=c.id==="all"?notes.length:notes.filter(n=>n.category===c.id).length;
    return `<button class="category-link ${currentCategory===c.id?"active":""}" data-category="${escapeHTML(c.id)}"><span class="category-emoji">${c.emoji}</span><span>${escapeHTML(c.name)}</span><span class="category-count">${count}</span></button>`;
  }).join("")+`<button class="category-link" id="favoritesNav" data-category="__favorites"><span class="category-emoji">☆</span><span>Favoritos</span><span class="category-count">${notes.filter(n=>n.favorite).length}</span></button>`;
  document.querySelectorAll("[data-category]").forEach(b=>b.addEventListener("click",()=>{currentCategory=b.dataset.category;render();if(innerWidth<700)$("sidebar").classList.remove("open");}));
}
function filteredNotes(){
  const q=$("searchInput").value.trim().toLowerCase(), type=$("typeFilter").value;
  let arr=notes.filter(n=>(currentCategory==="all"||currentCategory==="__favorites"&&n.favorite||n.category===currentCategory)&&(!type||n.type===type));
  if(q)arr=arr.filter(n=>[n.title,n.summary,n.content,n.code,n.category,(n.tags||[]).join(" ")].join(" ").toLowerCase().includes(q));
  const sort=$("sortSelect").value;
  arr.sort((a,b)=>sort==="title"?a.title.localeCompare(b.title,"pt-BR"):sort==="created"?a.createdAt-b.createdAt:b.updatedAt-a.updatedAt);
  return arr;
}
function render(){
  renderNav();
  const current=categories.find(c=>c.id===currentCategory);
  const title=currentCategory==="__favorites"?"Favoritos":current?.name||"Todos os estudos";
  $("pageTitle").textContent=title;$("crumbCurrent").textContent=title;$("listHeading").textContent=currentCategory==="__favorites"?"Seus favoritos":"Suas anotações";
  const arr=filteredNotes();
  $("resultCount").textContent=`${arr.length} ${arr.length===1?"item":"itens"}`;
  $("statNotes").textContent=notes.length;$("statCommands").textContent=notes.filter(n=>n.code?.trim()).length;
  $("statImages").textContent=notes.reduce((a,n)=>a+(n.images?.length||0),0);$("statFavorites").textContent=notes.filter(n=>n.favorite).length;
  $("notesContainer").className=currentView==="grid"?"notes-grid":"notes-list";
  $("notesContainer").innerHTML=arr.map(n=>`
    <article class="note-card" data-open="${n.id}">
      <div class="card-top"><span class="type-pill">${escapeHTML(n.type||"Estudo")}</span><div class="card-actions">
        <button class="mini-action" data-fav="${n.id}" title="Favoritar">${n.favorite?"★":"☆"}</button>
        <button class="mini-action" data-edit="${n.id}" title="Editar">✎</button>
      </div></div>
      <h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.summary||n.content||"Sem resumo adicionado.")}</p>
      ${n.code?.trim()?`<div class="card-code">${escapeHTML(n.code.split("\n")[0])}</div>`:""}
      <div class="card-bottom"><span class="card-category">${escapeHTML(categoryName(n.category))}${n.images?.length?` · ▧ ${n.images.length}`:""}</span><span>${dateLabel(n.updatedAt)}</span></div>
    </article>`).join("");
  $("emptyState").classList.toggle("hidden",arr.length>0);
  $("notesContainer").classList.toggle("hidden",arr.length===0);
  $("emptyNewBtn").onclick=()=>openEditor();
  document.querySelectorAll("[data-open]").forEach(el=>el.addEventListener("click",e=>{if(e.target.closest("button"))return;openDetail(el.dataset.open);}));
  document.querySelectorAll("[data-fav]").forEach(el=>el.addEventListener("click",async e=>{e.stopPropagation();const n=notes.find(x=>x.id===el.dataset.fav);n.favorite=!n.favorite;n.updatedAt=Date.now();await put(n);await refresh();}));
  document.querySelectorAll("[data-edit]").forEach(el=>el.addEventListener("click",e=>{e.stopPropagation();openEditor(el.dataset.edit);}));
}
async function refresh(){notes=await getAll();render();}
function openEditor(id=null){
  activeNoteId=id;pendingImages=[];const n=id?notes.find(x=>x.id===id):null;
  $("noteForm").reset();$("noteId").value=n?.id||"";$("editorTitle").textContent=n?"Editar anotação":"Nova anotação";
  $("noteTitle").value=n?.title||"";$("noteCategory").value=n?.category|| (currentCategory!=="all"&&currentCategory!=="__favorites"?currentCategory:"Git e GitHub");
  $("noteType").value=n?.type||"Estudo";$("noteSummary").value=n?.summary||"";$("noteContent").value=n?.content||"";$("noteCode").value=n?.code||"";
  $("noteTags").value=(n?.tags||[]).join(", ");$("noteFavorite").checked=!!n?.favorite;
  pendingImages=(n?.images||[]).map(x=>({...x}));renderImagePreview();
  $("deleteNoteBtn").classList.toggle("hidden",!n);
  $("editorModal").classList.remove("hidden");$("noteTitle").focus();
}
function renderImagePreview(){
  $("imagePreview").innerHTML=pendingImages.map((img,i)=>`<div class="preview-item"><img src="${img.data}" alt="${escapeHTML(img.name)}"><button type="button" data-remove-image="${i}">×</button></div>`).join("");
  document.querySelectorAll("[data-remove-image]").forEach(b=>b.onclick=()=>{pendingImages.splice(Number(b.dataset.removeImage),1);renderImagePreview();});
}
function fileToData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve({name:file.name,type:file.type,data:r.result});r.onerror=reject;r.readAsDataURL(file);});}
async function saveNote(e){
  e.preventDefault();const id=$("noteId").value||uid(), old=notes.find(n=>n.id===id);
  const note={id,title:$("noteTitle").value.trim(),category:$("noteCategory").value,type:$("noteType").value,summary:$("noteSummary").value.trim(),content:$("noteContent").value,code:$("noteCode").value,tags:$("noteTags").value.split(",").map(x=>x.trim()).filter(Boolean),images:pendingImages,favorite:$("noteFavorite").checked,createdAt:old?.createdAt||Date.now(),updatedAt:Date.now()};
  if(!note.title)return;
  try{await put(note);$("editorModal").classList.add("hidden");await refresh();toast("Anotação salva com sucesso!");}catch(err){console.error(err);toast("Não foi possível salvar. Verifique o espaço disponível.");}
}
async function openDetail(id){
  const n=notes.find(x=>x.id===id);if(!n)return;activeNoteId=id;
  $("detailType").textContent=n.type||"Estudo";$("detailTitle").textContent=n.title;$("detailSummary").textContent=n.summary||"";
  $("detailMeta").textContent=`${categoryName(n.category)}  ·  Atualizado em ${dateLabel(n.updatedAt)}${n.favorite?"  ·  ★ Favorito":""}`;
  $("detailContent").textContent=n.content||"";
  $("detailCodeWrap").classList.toggle("hidden",!n.code?.trim());$("detailCode").textContent=n.code||"";
  $("detailImages").innerHTML=(n.images||[]).map(img=>`<img src="${img.data}" alt="${escapeHTML(img.name)}" title="${escapeHTML(img.name)}">`).join("");
  $("detailTags").innerHTML=(n.tags||[]).map(t=>`<span class="tag">#${escapeHTML(t)}</span>`).join("");
  $("detailModal").classList.remove("hidden");
}
function exportBackup(){
  const payload={app:"Meu Guardador de Estudos",version:1,exportedAt:new Date().toISOString(),notes};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`backup-estudos-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);toast("Backup preparado. Guarde o arquivo em local seguro.");
}
async function importBackup(file){
  try{
    const data=JSON.parse(await file.text());if(!data||!Array.isArray(data.notes))throw new Error("Formato inválido");
    const existing=await getAll(), byId=new Map(existing.map(n=>[n.id,n]));
    let added=0,updated=0;
    for(const raw of data.notes){
      if(!raw.id||!raw.title)continue;
      const old=byId.get(raw.id);
      const item={...raw,images:Array.isArray(raw.images)?raw.images:[],tags:Array.isArray(raw.tags)?raw.tags:[]};
      if(old){if((item.updatedAt||0)>(old.updatedAt||0)){await put(item);updated++;}}
      else{await put(item);added++;}
    }
    await refresh();toast(`Backup restaurado: ${added} novas, ${updated} atualizadas.`);
  }catch(err){console.error(err);toast("Não foi possível restaurar. Selecione um backup JSON válido.");}
}
function closeModal(id){$(id).classList.add("hidden");}
function init(){
  $("noteCategory").innerHTML=categories.filter(c=>c.id!=="all").map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join("");
  $("newNoteBtn").onclick=$("newNoteBtnTop").onclick=()=>openEditor();
  $("noteForm").addEventListener("submit",saveNote);
  $("imageInput").addEventListener("change",async e=>{for(const file of [...e.target.files]){if(!file.type.startsWith("image/"))continue;try{pendingImages.push(await fileToData(file));}catch{toast("Não foi possível carregar uma imagem.");}}e.target.value="";renderImagePreview();});
  $("deleteNoteBtn").onclick=async()=>{if(!activeNoteId||!confirm("Excluir esta anotação permanentemente?"))return;await remove(activeNoteId);closeModal("editorModal");await refresh();toast("Anotação excluída.");};
  $("backupBtn").onclick=$("topBackup").onclick=exportBackup;
  $("restoreBtn").onclick=()=>$("backupFileInput").click();
  $("backupFileInput").onchange=e=>{if(e.target.files[0])importBackup(e.target.files[0]);e.target.value="";};
  $("helpBtn").onclick=()=>$("helpModal").classList.remove("hidden");
  $("detailEdit").onclick=()=>{closeModal("detailModal");openEditor(activeNoteId);};
  $("copyCodeBtn").onclick=async()=>{try{await navigator.clipboard.writeText($("detailCode").textContent);toast("Código copiado!");}catch{toast("Não foi possível copiar automaticamente.");}};
  $("searchInput").oninput=render;$("typeFilter").onchange=render;$("sortSelect").onchange=render;
  $("gridView").onclick=()=>{currentView="grid";$("gridView").classList.add("active");$("listView").classList.remove("active");render();};
  $("listView").onclick=()=>{currentView="list";$("listView").classList.add("active");$("gridView").classList.remove("active");render();};
  $("mobileMenu").onclick=()=>$("sidebar").classList.toggle("open");
  document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
  document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)m.classList.add("hidden");}));
  document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("searchInput").focus();}if(e.key==="Escape")document.querySelectorAll(".modal-backdrop").forEach(m=>m.classList.add("hidden"));});
  openDB().then(async d=>{db=d;await refresh();}).catch(err=>{console.error(err);toast("Seu navegador não permitiu abrir o armazenamento local.");});
}
init();
