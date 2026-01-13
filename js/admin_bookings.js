(function(){
  const apiBase = '';
  // Utilities
  function el(tag, attrs, txt){
    const e = document.createElement(tag);
    if(attrs) Object.keys(attrs).forEach(k=>e.setAttribute(k, attrs[k]));
    if(txt!==undefined) e.textContent = txt;
    return e;
  }

  function formatDate(ts){
    if(!ts) return '';
    try{ return new Date(ts).toLocaleString(); } catch(e){ return ts; }
  }

  async function fetchBookings(){
    const res = await fetch(apiBase + '/api/bookings');
    if(!res.ok) throw new Error('Failed to load bookings');
    return await res.json();
  }

  function escapeHtml(s){
    if(!s) return '';
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  // Client-side state for pagination/filtering
  let BOOKINGS = [];
  let filtered = [];
  let page = 1;
  let perPage = 10;

  function applyFilterAndRender(){
    const q = (document.getElementById('search_input') || {}).value || '';
    filtered = BOOKINGS.filter(b => {
      if(!q) return true;
      const s = (b.name+' '+b.email+' '+b.listingTitle+' '+b.id+' '+b.dateRange).toLowerCase();
      return s.indexOf(q.toLowerCase()) !== -1;
    });
    document.getElementById('count_info').textContent = `${filtered.length} booking(s)`;
    renderPage();
  }

  function renderPage(){
    perPage = parseInt(document.getElementById('per_page').value, 10) || 10;
    const tbody = document.getElementById('bookings_tbody');
    tbody.innerHTML = '';
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    if(page > totalPages) page = totalPages;
    const start = (page-1)*perPage;
    const chunk = filtered.slice(start, start+perPage);
    if(chunk.length===0){
      tbody.innerHTML = '<tr><td colspan="9">No bookings</td></tr>';
    } else {
      chunk.forEach(b => tbody.appendChild(renderRow(b)));
    }
    renderPagination(totalPages);
  }

  function renderPagination(totalPages){
    const pager = document.getElementById('pagination');
    pager.innerHTML = '';
    for(let i=1;i<=totalPages;i++){
      const li = el('li', {class: 'page-item' + (i===page? ' active':'')});
      const a = el('a', {class: 'page-link', href:'#', 'data-page': i}, String(i));
      a.addEventListener('click', (ev)=>{
        ev.preventDefault();
        page = i;
        renderPage();
      });
      li.appendChild(a);
      pager.appendChild(li);
    }
  }

  function renderRow(b){
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(String(b.id))}</td>
      <td>${escapeHtml(b.listingTitle || b.listingId || '')}</td>
      <td>${escapeHtml(b.dateRange || '')}</td>
      <td>${escapeHtml(b.name || '')}</td>
      <td>${escapeHtml(b.email || '')}<br>${escapeHtml(b.phone || '')}</td>
      <td>${escapeHtml(String(b.adults||0))} / ${escapeHtml(String(b.children||0))}</td>
      <td>${escapeHtml(b.notes||'')}</td>
      <td class="status-${escapeHtml(b.status)}">${escapeHtml(b.status)}${b.confirmedAt?'<br><small>'+escapeHtml(formatDate(b.confirmedAt))+'</small>':''}</td>
      <td id="actions-${escapeHtml(String(b.id))}"></td>
    `;

    const actionsCell = tr.querySelector('#actions-'+b.id);
    if(b.status === 'pending'){
      const btn = el('button',{class:'btn btn-sm btn-outline-success'}, 'Confirm');
      btn.addEventListener('click', ()=>openConfirmModal(b));
      actionsCell.appendChild(btn);
    } else {
      const span = el('span', {class:'text-muted'}, '—');
      actionsCell.appendChild(span);
    }
    return tr;
  }

  // Modal confirm flow
  let currentConfirmId = null;
  function openConfirmModal(b){
    currentConfirmId = b.id;
    document.getElementById('confirm_body').textContent = `Confirm booking ${b.id} for ${b.name} — ${b.listingTitle} on ${b.dateRange}?`;
    // show bootstrap modal
    $('#confirmModal').modal('show');
  }

  async function doConfirm(){
    if(!currentConfirmId) return;
    const btn = document.getElementById('confirm_ok');
    btn.disabled = true;
    btn.textContent = 'Confirming...';
    try{
      const res = await fetch(apiBase + '/api/bookings/' + encodeURIComponent(currentConfirmId) + '/confirm', { method: 'POST' });
      if(!res.ok) throw new Error('Confirm failed: ' + res.statusText);
      const data = await res.json();
      // refresh bookings
      await loadAndRender();
      $('#confirmModal').modal('hide');
    }catch(err){
      alert('Confirm failed: ' + err.message);
    }finally{
      btn.disabled = false;
      btn.textContent = 'Confirm booking';
    }
  }

  // Load and UI wiring
  async function loadAndRender(){
    const tbody = document.getElementById('bookings_tbody');
    tbody.innerHTML = '<tr><td colspan="9">Loading…</td></tr>';
    try{
      BOOKINGS = await fetchBookings();
      BOOKINGS.sort((a,b)=> (new Date(b.createdAt || 0)) - (new Date(a.createdAt || 0)));
      page = 1;
      applyFilterAndRender();
    }catch(err){
      tbody.innerHTML = '<tr><td colspan="9">Failed to load bookings: '+escapeHtml(err.message)+'</td></tr>';
    }
  }

  // init
  document.addEventListener('DOMContentLoaded', ()=>{
    loadAndRender();
    document.getElementById('search_input').addEventListener('input', ()=>{ page = 1; applyFilterAndRender(); });
    document.getElementById('per_page').addEventListener('change', ()=>{ page = 1; renderPage(); });
    document.getElementById('confirm_ok').addEventListener('click', doConfirm);
  });

})();
