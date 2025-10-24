// NixtyShop script - works for index.html and admin.html
const PAGE = document.body.getAttribute('data-page');
const LS_PRODUCTS_KEY = 'nixty_products_v1';
const LS_CATS_KEY = 'nixty_cats_v1';
const LS_ADMIN_KEY = 'nixty_admin_v1';

// util SHA-256
async function sha256hex(text){ const enc=new TextEncoder(); const data=enc.encode(text); const hash=await crypto.subtle.digest('SHA-256',data); return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join(''); }
function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[m]); }

// init data
let products = JSON.parse(localStorage.getItem(LS_PRODUCTS_KEY) || 'null');
let categories = JSON.parse(localStorage.getItem(LS_CATS_KEY) || 'null');
if(!categories){ categories=['Abonnements','Jeux']; localStorage.setItem(LS_CATS_KEY, JSON.stringify(categories)); }
if(!products){ products=[{id:1,title:'FNXP_AURA - Pack Duo',price:'4.99€',img:'',link:'#',sold:0,category:'Jeux'}]; localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(products)); }

// common render functions
function populateCategoryFilter(selectEl, includeEmpty=true){ selectEl.innerHTML=''; if(includeEmpty){ const o=document.createElement('option'); o.value=''; o.textContent='Toutes catégories'; selectEl.appendChild(o); } categories.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; selectEl.appendChild(o); }); }
function renderProductsGrid(container, filter=''){ container.innerHTML=''; const filtered = products.filter(p=> (p.title+' '+p.price+' '+(p.category||'')).toLowerCase().includes(filter.toLowerCase())); if(filtered.length===0){ container.innerHTML='<div class="empty">Aucun article.</div>'; return; } filtered.forEach(p=>{ const card=document.createElement('article'); card.className='card'; card.innerHTML = `<div class="card-head"><div class="thumb">${p.img?'<img src="'+p.img+'" style="width:100%;height:100%;object-fit:cover">':'<svg width="36" height="36" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="4" fill="#06202a"/></svg>'}</div><div style="flex:1"><div class="title">${escapeHtml(p.title)}</div><div class="subtitle">${escapeHtml(p.price)} • <span class="small">${escapeHtml(p.category||'')}</span></div><div class="meta"><div class="small">ID:${p.id}</div></div></div><div style="display:flex;flex-direction:column;align-items:flex-end"><div class="price">${escapeHtml(p.price||'')}</div></div></div><div class="card-footer"><div class="stock">En stock</div><div style="margin-left:auto" class="buy"><a href="${p.link}" target="_blank" rel="noopener noreferrer" data-id="${p.id}">Acheter</a></div></div>`; container.appendChild(card); }); // attach buy handlers
  container.querySelectorAll('.buy a').forEach(a=>a.addEventListener('click', (e)=>{ const id=Number(e.currentTarget.getAttribute('data-id')); const prod=products.find(p=>p.id===id); if(prod){ prod.sold=(prod.sold||0)+1; localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(products)); } }));
}

// index page
if(PAGE==='index'){
  const grid = document.getElementById('grid');
  const filterCategory = document.getElementById('filterCategory');
  const search = document.getElementById('search');
  populateCategoryFilter(filterCategory,true);
  function applyFilter(){ const cat=filterCategory.value; const text=search.value||''; const filterText = text + ' ' + (cat||''); renderProductsGrid(grid, filterText); }
  filterCategory.addEventListener('change', applyFilter);
  search.addEventListener('input', applyFilter);
  applyFilter();
}

// admin page
if(PAGE==='admin'){
  // elements
  const grid = document.getElementById('grid');
  const pTitle = document.getElementById('p-title');
  const pPrice = document.getElementById('p-price');
  const pCategory = document.getElementById('p-category');
  const pImgUrl = document.getElementById('p-img-url');
  const pFile = document.getElementById('p-file');
  const pLink = document.getElementById('p-link');
  const addBtn = document.getElementById('addBtn');
  const btnOpenAuth = document.getElementById('btnOpenAuth');
  const btnReturn = document.getElementById('btnReturn');
  const overlay = document.getElementById('overlay');
  const authBox = document.getElementById('authBox');
  const panel = document.getElementById('panel');
  const adminUser = document.getElementById('adminUser');
  const adminPass = document.getElementById('adminPass');
  const registerAdmin = document.getElementById('registerAdmin');
  const loginAdmin = document.getElementById('loginAdmin');
  const closeAuth = document.getElementById('closeAuth');
  const catList = document.getElementById('catList');
  const newCat = document.getElementById('newCat');
  const addCat = document.getElementById('addCat');
  const exportJSON = document.getElementById('exportJSON');
  const importJSON = document.getElementById('importJSON');
  const importFile = document.getElementById('importFile');
  const adminListPanel = document.getElementById('adminListPanel');
  const logout = document.getElementById('logout');
  const closePanel = document.getElementById('closePanel');

  // cropper
  let lastUploadedDataUrl = '';
  let cropper = null;
  const cropModal = document.getElementById('cropModal');
  const cropImage = document.getElementById('cropImage');
  const cropSave = document.getElementById('cropSave');
  const cropCancel = document.getElementById('cropCancel');

  function populateCatsSelect(){ pCategory.innerHTML=''; categories.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; pCategory.appendChild(o); }); }
  function renderAdminGrid(){ renderProductsGrid(grid,''); populateCatsSelect(); renderAdminListPanel(); }

  // file upload and crop handling
  pFile.addEventListener('change', ()=>{ const f=pFile.files[0]; if(!f) return; const reader=new FileReader(); reader.onload=()=>{ cropImage.src=reader.result; openCropper(); }; reader.readAsDataURL(f); });
  function openCropper(){ cropModal.style.display='flex'; cropper = new Cropper(cropImage,{aspectRatio:1.6,viewMode:1}); }
  cropCancel.addEventListener('click', ()=>{ if(cropper){ cropper.destroy(); cropper=null;} cropModal.style.display='none'; pFile.value=''; });
  cropSave.addEventListener('click', ()=>{ if(!cropper) return; const canvas=cropper.getCroppedCanvas({maxWidth:1200,maxHeight:800}); lastUploadedDataUrl = canvas.toDataURL('image/jpeg',0.9); cropper.destroy(); cropper=null; cropModal.style.display='none'; alert('Image rognée prête à être utilisée'); });

  // add product
  addBtn.addEventListener('click', ()=>{ const title=pTitle.value.trim(); const price=pPrice.value.trim(); const link=pLink.value.trim(); const category=pCategory.value||'Autre'; if(!title||!link){ alert('Titre et lien requis'); return; } const img = lastUploadedDataUrl || pImgUrl.value.trim() || ''; const id = products.length? Math.max(...products.map(p=>p.id))+1:1; products.unshift({id,title,price,img,link,sold:0,category}); localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(products)); // reset
    pTitle.value=''; pPrice.value=''; pImgUrl.value=''; pLink.value=''; pFile.value=''; lastUploadedDataUrl=''; renderAdminGrid(); });

  // auth modal controls
  btnOpenAuth.addEventListener('click', ()=>{ const auth = sessionStorage.getItem('nixty_admin_auth'); if(auth==='1'){ showPanel(); } else { openOverlay(); authBox.style.display='block'; panel.style.display='none'; } });
  function openOverlay(){ overlay.style.display='flex'; overlay.setAttribute('aria-hidden','false'); }
  function closeOverlay(){ overlay.style.display='none'; overlay.setAttribute('aria-hidden','true'); }
  closeAuth.addEventListener('click', ()=> closeOverlay());

  // register admin
  registerAdmin.addEventListener('click', async ()=>{ const user=adminUser.value.trim(); const pass=adminPass.value; if(!user||!pass){ alert('Pseudo et mot de passe requis'); return; } const hash = await sha256hex(user+':'+pass); localStorage.setItem(LS_ADMIN_KEY, JSON.stringify({user,hash})); alert('Compte enregistré'); });

  // login
  loginAdmin.addEventListener('click', async ()=>{ const stored = JSON.parse(localStorage.getItem(LS_ADMIN_KEY)||'null'); if(!stored){ alert('Aucun compte enregistré'); return; } const user=adminUser.value.trim(); const pass=adminPass.value; const hash = await sha256hex(user+':'+pass); if(hash===stored.hash && user===stored.user){ sessionStorage.setItem('nixty_admin_auth','1'); showPanel(); } else alert('Identifiants incorrects'); });

  function showPanel(){ authBox.style.display='none'; panel.style.display='block'; openOverlay(); renderAdminPanel(); document.getElementById('btnReturn').style.display='inline-block'; }
  function renderAdminPanel(){ // categories list
    catList.innerHTML=''; categories.forEach((c,idx)=>{ const span=document.createElement('span'); span.className='category-chip'; span.textContent=c; const del=document.createElement('button'); del.className='btn ghost'; del.textContent='x'; del.addEventListener('click', ()=>{ if(confirm('Supprimer catégorie ?')){ categories.splice(idx,1); localStorage.setItem(LS_CATS_KEY, JSON.stringify(categories)); populateCatsSelect(); renderAdminPanel(); } }); span.appendChild(del); catList.appendChild(span); });
    renderAdminListPanel();
  }

  addCat.addEventListener('click', ()=>{ const c=newCat.value.trim(); if(!c) return; if(categories.includes(c)){ alert('Existe'); return; } categories.push(c); localStorage.setItem(LS_CATS_KEY, JSON.stringify(categories)); populateCatsSelect(); newCat.value=''; renderAdminPanel(); });

  function renderAdminListPanel(){ adminListPanel.innerHTML=''; products.forEach(p=>{ const row=document.createElement('div'); row.style.display='flex'; row.style.gap='8px'; row.style.marginBottom='8px'; row.style.alignItems='center'; row.innerHTML = `<input data-id="${p.id}" data-field="title" value="${escapeHtml(p.title)}" /><input data-id="${p.id}" data-field="price" value="${escapeHtml(p.price||'')}" style="width:100px" /><select data-id="${p.id}" data-field="category"></select><input data-id="${p.id}" data-field="img" value="${escapeHtml(p.img||'')}" /><input data-id="${p.id}" data-field="link" value="${escapeHtml(p.link||'')}" style="width:220px" /><input data-id="${p.id}" data-field="sold" value="${p.sold||0}" style="width:70px" /><button data-action="save" data-id="${p.id}" class="btn">Sauvegarder</button><button data-action="del" data-id="${p.id}" class="btn ghost">Suppr</button>`; adminListPanel.appendChild(row); // populate select
      const sel = row.querySelector('select'); categories.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; if(c===p.category) o.selected=true; sel.appendChild(o); });
  });
    adminListPanel.querySelectorAll('[data-action]').forEach(btn=>btn.addEventListener('click',(e)=>{ const a=e.currentTarget.getAttribute('data-action'); const id=Number(e.currentTarget.getAttribute('data-id')); if(a==='del'){ if(confirm('Supprimer article ?')){ products = products.filter(x=>x.id!==id); saveAll(); renderAdminPanel(); renderAdminGrid(); } } if(a==='save'){ const inputs = Array.from(adminListPanel.querySelectorAll(`[data-id="${id}"]`)); const obj = products.find(x=>x.id===id); inputs.forEach(i=>{ const field=i.getAttribute('data-field'); if(field) obj[field] = field==='sold' ? Number(i.value||0) : i.value; }); saveAll(); renderAdminPanel(); renderAdminGrid(); } })); }

  exportJSON.addEventListener('click', ()=>{ const data={products,categories}; const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='nixty-export.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); });

  importJSON.addEventListener('click', ()=> importFile.click());
  importFile.addEventListener('change', ()=>{ const f=importFile.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ const data=JSON.parse(r.result); if(data.products && Array.isArray(data.products)){ products = data.products; localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(products)); } if(data.categories && Array.isArray(data.categories)){ categories = data.categories; localStorage.setItem(LS_CATS_KEY, JSON.stringify(categories)); } alert('Import OK'); renderAdminPanel(); renderAdminGrid(); } catch(err){ alert('JSON invalide'); } }; r.readAsText(f); });

  logout.addEventListener('click', ()=>{ sessionStorage.removeItem('nixty_admin_auth'); closeOverlay(); alert('Déconnecté'); });
  closePanel.addEventListener('click', ()=> closeOverlay());
  document.getElementById('btnReturn').addEventListener('click', ()=>{ window.location.href = 'index.html'; });

  function saveAll(){ localStorage.setItem(LS_PRODUCTS_KEY, JSON.stringify(products)); localStorage.setItem(LS_CATS_KEY, JSON.stringify(categories)); }

  // initial render
  populateCatsSelect();
  renderAdminGrid();
}
