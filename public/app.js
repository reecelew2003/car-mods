// Car Mods frontend — plain JS, talks to the REST API in server.js.
// Private by default: the garage only loads after sign-in. A /share/<token>
// link opens a read-only view of one shared car, no sign-in needed.
const $ = (s) => document.querySelector(s);
const STATUSES = ['watching', 'wanted', 'ordered', 'delivered', 'fitted'];
const PLAN_STATUSES = ['Idea', 'Researching', 'Ready to buy', 'In progress', 'Done'];
const FINDER_CATEGORIES = ['coilovers', 'exhaust', 'brakes', 'wheels', 'induction kit', 'intercooler', 'remap', 'lowering springs', 'body kit'];

let cars = [], parts = [], plans = [], selectedCarId = null;
let currentUser = null;
let authMode = 'login'; // 'login' | 'signup'

const gbp = (pence) => pence == null ? '—' : '£' + (pence / 100).toFixed(2).replace(/\.00$/, '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(path, method, body) {
  const res = await fetch(path, {
    method: method || 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Request failed: ' + res.status));
  return data;
}

function showDbError(msg) {
  const el = $('#db-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

// ---- Auth ---------------------------------------------------------------
function showAuth() {
  currentUser = null;
  $('#app-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#user-bar').classList.add('hidden');
  $('#auth-view').classList.remove('hidden');
  setAuthMode(authMode);
}
function setAuthMode(mode) {
  authMode = mode;
  $('#auth-title').textContent = mode === 'signup' ? 'Create an account' : 'Log in';
  $('#auth-submit').textContent = mode === 'signup' ? 'Create account' : 'Log in';
  $('#auth-toggle').textContent = mode === 'signup'
    ? 'Already have an account? Log in'
    : 'No account yet? Create one';
  $('#auth-error').classList.add('hidden');
}
function showApp(user) {
  currentUser = user;
  $('#auth-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.add('hidden');
  $('#app-view').classList.remove('hidden');
  $('#user-bar').classList.remove('hidden');
  $('#user-email').textContent = user.email;
  // The Admin link only appears for admins — everyone else never sees it.
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
}

$('#auth-toggle').onclick = (e) => {
  e.preventDefault();
  setAuthMode(authMode === 'signup' ? 'login' : 'signup');
};
$('#auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  $('#auth-error').classList.add('hidden');
  try {
    const user = await api(authMode === 'signup' ? '/api/auth/signup' : '/api/auth/login', 'POST', body);
    e.target.reset();
    showApp(user);
    loadCars();
  } catch (err) {
    const el = $('#auth-error');
    el.textContent = err.message;
    el.classList.remove('hidden');
  }
});
$('#logout-btn').onclick = async () => {
  try { await api('/api/auth/logout', 'POST'); } catch (e) { /* already out */ }
  cars = []; parts = []; plans = []; selectedCarId = null;
  showAuth();
};

// ---- Garage (owner) -------------------------------------------------------
async function loadCars() {
  try {
    cars = await api('/api/cars');
    $('#db-error').classList.add('hidden');
  } catch (e) {
    if (e.message.includes('Sign in')) { showAuth(); return; }
    cars = [];
    showDbError('Could not load the garage: ' + e.message);
  }
  if (!selectedCarId && cars.length) selectedCarId = cars[0].id;
  if (selectedCarId && !cars.some((c) => c.id === selectedCarId)) selectedCarId = cars.length ? cars[0].id : null;
  renderCars();
  await loadSelected();
}

function renderCars() {
  $('#car-list').innerHTML = cars.map((c) => {
    const label = [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ');
    return `<button class="btn ${c.id === selectedCarId ? 'active' : ''}" data-car="${c.id}">${esc(label)}${c.registration ? ' · ' + esc(c.registration) : ''}</button>`;
  }).join('');
  document.querySelectorAll('#car-list [data-car]').forEach((b) => {
    b.onclick = () => { selectedCarId = Number(b.dataset.car); renderCars(); loadSelected(); };
  });
  $('#empty-state').classList.toggle('hidden', cars.length > 0);
  $('#car-detail').classList.toggle('hidden', !selectedCarId);
}

async function loadSelected() {
  if (!selectedCarId) { $('#car-detail').classList.add('hidden'); return; }
  const car = cars.find((c) => c.id === selectedCarId);
  try {
    [parts, plans] = await Promise.all([
      api(`/api/cars/${selectedCarId}/parts`),
      api(`/api/cars/${selectedCarId}/plans`),
    ]);
  } catch (e) { showDbError('Could not load this car: ' + e.message); return; }

  $('#spec-title').textContent = [car.year, car.make, car.model, car.trim].filter(Boolean).join(' ');
  $('#spec-meta').textContent = [car.registration, car.colour].filter(Boolean).join(' · ');
  $('#spec-notes').textContent = car.notes || '';
  renderSharePanel(car);

  const spent = parts.filter((p) => p.status === 'fitted' || p.status === 'delivered' || p.status === 'ordered')
    .reduce((s, p) => s + (p.price_pence || 0), 0);
  const fitted = parts.filter((p) => p.status === 'fitted').length;
  const planned = plans.filter((p) => p.status !== 'Done')
    .reduce((s, p) => s + (p.est_cost_pence || 0), 0);
  const next = plans.filter((p) => p.status !== 'Done').sort((a, b) => (b.priority === 'High') - (a.priority === 'High'))[0];
  $('#total-spent').textContent = gbp(spent);
  $('#total-fitted').textContent = String(fitted);
  $('#total-planned').textContent = gbp(planned);
  $('#total-next').textContent = next ? next.title : '—';

  // Plan options in the part form
  const planSelect = document.querySelector('#add-part-form select[name="plan_id"]');
  planSelect.innerHTML = '<option value="">Link to a plan…</option>' +
    plans.map((p) => `<option value="${p.id}">${esc(p.title)}</option>`).join('');

  renderParts();
  renderPlans();
  renderFinderChips();
}

// ---- Sharing (owner) ------------------------------------------------------
function renderSharePanel(car) {
  $('#share-panel').classList.add('hidden');
  const on = !!car.shared && !!car.share_token;
  $('#share-on').classList.toggle('hidden', !on);
  $('#share-off').classList.toggle('hidden', on);
  if (on) $('#share-link').value = location.origin + '/share/' + car.share_token;
}
$('#share-car').onclick = () => $('#share-panel').classList.toggle('hidden');
$('#start-sharing').onclick = async () => {
  try {
    const updated = await api(`/api/cars/${selectedCarId}/share`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    Object.assign(car, updated);
    renderSharePanel(car);
  } catch (e) { alert(e.message); }
};
$('#stop-sharing').onclick = async () => {
  if (!confirm('Stop sharing this car? The old link will stop working.')) return;
  try {
    await api(`/api/cars/${selectedCarId}/unshare`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    car.shared = false; car.share_token = null;
    renderSharePanel(car);
  } catch (e) { alert(e.message); }
};
$('#regenerate-share-link').onclick = async () => {
  if (!confirm('Generate a new share link? The old link will stop working.')) return;
  try {
    const updated = await api(`/api/cars/${selectedCarId}/regenerate-share`, 'POST');
    const car = cars.find((c) => c.id === selectedCarId);
    Object.assign(car, updated);
    renderSharePanel(car);
  } catch (e) { alert(e.message); }
};
$('#copy-share-link').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#share-link').value);
    $('#copy-share-link').textContent = 'Copied ✓';
    setTimeout(() => { $('#copy-share-link').textContent = 'Copy link'; }, 2000);
  } catch (e) {
    $('#share-link').select();
    alert('Copy the link from the box above.');
  }
};

// ---- Parts / plans (owner) ------------------------------------------------
function renderParts() {
  const q = ($('#part-search').value || '').toLowerCase();
  const fs = $('#part-filter-status').value;
  const fc = $('#part-filter-category').value;
  const cats = [...new Set(parts.map((p) => p.category).filter(Boolean))];
  $('#part-filter-category').innerHTML = '<option value="">All categories</option>' +
    cats.map((c) => `<option ${c === fc ? 'selected' : ''}>${esc(c)}</option>`).join('');

  const list = parts.filter((p) =>
    (!q || (p.name + ' ' + (p.notes || '') + ' ' + (p.seller || '')).toLowerCase().includes(q)) &&
    (!fs || p.status === fs) && (!fc || p.category === fc));

  $('#part-list').innerHTML = list.length ? list.map((p) => `
    <div class="part">
      <div class="row between"><h4>${esc(p.name)}</h4><span>${gbp(p.price_pence)}</span></div>
      <div class="meta">${[p.category, p.seller, p.order_ref ? 'Order ' + p.order_ref : '', p.tracking_ref ? 'Tracking ' + p.tracking_ref : ''].filter(Boolean).map(esc).join(' · ')}</div>
      ${p.notes ? `<div class="meta">${esc(p.notes)}</div>` : ''}
      <div class="meta">${[p.date_ordered ? 'Ordered ' + p.date_ordered : '', p.date_delivered ? 'Delivered ' + p.date_delivered : '', p.date_fitted ? 'Fitted ' + p.date_fitted : ''].filter(Boolean).join(' · ')}</div>
      <div class="stepper">${STATUSES.map((s) =>
        `<button class="btn small ${p.status === s ? 'active' : ''}" data-part="${p.id}" data-status="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}
        <button class="btn small" data-edit-part="${p.id}">Edit</button>
        <button class="btn small danger" data-del-part="${p.id}">Delete</button>
      </div>
    </div>`).join('') : '<p class="muted">No parts match.</p>';

  document.querySelectorAll('[data-part]').forEach((b) => {
    b.onclick = async () => { await api('/api/parts/' + b.dataset.part, 'PATCH', { status: b.dataset.status }); loadSelected(); };
  });
  document.querySelectorAll('[data-del-part]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this part?')) { await api('/api/parts/' + b.dataset.delPart, 'DELETE'); loadSelected(); } };
  });
  document.querySelectorAll('[data-edit-part]').forEach((b) => {
    b.onclick = () => {
      const p = parts.find((x) => x.id === Number(b.dataset.editPart));
      const price = prompt('Price (£) — leave blank to clear', p.price_pence == null ? '' : (p.price_pence / 100).toFixed(2));
      if (price === null) return;
      const notes = prompt('Notes', p.notes || '');
      if (notes === null) return;
      api('/api/parts/' + p.id, 'PATCH', {
        price_pence: price === '' ? null : Math.round(parseFloat(price) * 100),
        notes: notes || null,
      }).then(loadSelected).catch((e) => alert(e.message));
    };
  });
}

function renderPlans() {
  $('#plan-list').innerHTML = plans.length ? plans.map((pl) => {
    const linked = parts.filter((p) => p.plan_id === pl.id);
    const fitted = linked.filter((p) => p.status === 'fitted').length;
    const spend = linked.reduce((s, p) => s + (p.price_pence || 0), 0);
    const pct = linked.length ? Math.round((fitted / linked.length) * 100) : 0;
    return `<div class="plan">
      <div class="row between"><h4>${esc(pl.title)}</h4><span>${gbp(pl.est_cost_pence)}</span></div>
      <div class="meta">${[pl.category, 'Priority: ' + pl.priority, pl.status, pl.target_date ? 'Target ' + pl.target_date : ''].filter(Boolean).map(esc).join(' · ')}</div>
      ${pl.notes ? `<div class="meta">${esc(pl.notes)}</div>` : ''}
      <div class="meta">Linked parts: ${fitted}/${linked.length} fitted · ${gbp(spend)} spent on linked parts</div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="stepper">${PLAN_STATUSES.map((s) =>
        `<button class="btn small ${pl.status === s ? 'active' : ''}" data-plan="${pl.id}" data-status="${s}">${esc(s)}</button>`).join('')}
        <button class="btn small danger" data-del-plan="${pl.id}">Delete</button>
      </div>
    </div>`;
  }).join('') : '<p class="muted">No plans yet.</p>';

  document.querySelectorAll('[data-plan]').forEach((b) => {
    b.onclick = async () => { await api('/api/plans/' + b.dataset.plan, 'PATCH', { status: b.dataset.status }); loadSelected(); };
  });
  document.querySelectorAll('[data-del-plan]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this plan? Parts linked to it stay in the tracker, unlinked.')) { await api('/api/plans/' + b.dataset.delPlan, 'DELETE'); loadSelected(); } };
  });
}

// ---- Parts finder: links out, never invents listings ---------------------
// Wheelbase Alloys (wheelbasealloys.com) is a UK alloy wheel retailer.
// Its site search is https://www.wheelbasealloys.com/search?q=<query>
// (verified 1 Dec 2026: that URL returns Wheelbase's search page, with the
// query in its canonical link) and its vehicle fitment guide is at
// https://www.wheelbasealloys.com/alloy-wheels/fitment-guide
// (verified: "Find your alloy wheels and tyres by vehicle make and model").
// Wheelbase links are shown ONLY for wheel searches — never invent
// Wheelbase listings, prices, stock, or specific wheel models.
const WHEELBASE_SEARCH_URL = 'https://www.wheelbasealloys.com/search?q=';
const WHEELBASE_FITMENT_URL = 'https://www.wheelbasealloys.com/alloy-wheels/fitment-guide';
function isWheelQuery(query) {
  return /\b(wheel|wheels|alloy|alloys|rim|rims)\b/i.test(query || '');
}
function finderLinks(query) {
  const q = encodeURIComponent(query);
  const links = [
    { label: 'eBay UK', url: `https://www.ebay.co.uk/sch/i.html?_nkw=${q}`, note: 'Search eBay UK for "' + query + '"' },
    { label: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}`, note: 'Search Google Shopping for "' + query + '"' },
  ];
  if (isWheelQuery(query)) {
    links.push(
      { label: 'Wheelbase Alloys', url: WHEELBASE_SEARCH_URL + q, note: 'Search Wheelbase Alloys for "' + query + '"' },
      { label: 'Wheelbase — fitment guide', url: WHEELBASE_FITMENT_URL, note: 'Find wheels by vehicle on Wheelbase — pick make, model and size' },
    );
  }
  return links;
}
function showFinderResults(title, queries) {
  $('#finder-results').innerHTML = `<h4>${esc(title)}</h4>` + queries.map((query) => `
    <p><strong>${esc(query)}</strong></p>` + finderLinks(query).map((l) =>
      `<a class="finder-link" href="${l.url}" target="_blank" rel="noopener"><strong>${esc(l.label)}</strong><br><span class="muted">${esc(l.note)}</span></a>`).join('')).join('');
}
function renderFinderChips() {
  const car = cars.find((c) => c.id === selectedCarId);
  const carText = car ? [car.year, car.make, car.model].filter(Boolean).join(' ') : '';
  $('#finder-car-text').value = carText;
  $('#finder-chips').innerHTML = FINDER_CATEGORIES.map((cat) =>
    `<button class="chip" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('');
  document.querySelectorAll('#finder-chips .chip').forEach((b) => {
    b.onclick = () => showFinderResults('Browse: ' + carText + ' — ' + b.dataset.cat, [carText + ' ' + b.dataset.cat]);
  });
}

// ---- Admin panel --------------------------------------------------------
// Only reachable at /admin. The API enforces admin access; a non-admin
// who opens the URL directly sees the 403 message here instead of stats.
async function loadAdmin() {
  $('#auth-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#share-view').classList.add('hidden');
  $('#admin-view').classList.remove('hidden');
  try {
    const stats = await api('/api/admin/stats');
    $('#admin-error').classList.add('hidden');
    $('#admin-stats').classList.remove('hidden');
    $('#stat-total-visits').textContent = stats.total_visits;
    $('#stat-total-uniques').textContent = stats.total_unique_visitors;
    $('#stat-month-visits').textContent = stats.this_month_visits;
    $('#stat-month-uniques').textContent = stats.this_month_unique_visitors;
    $('#admin-monthly').innerHTML = stats.monthly.length
      ? `<table class="admin-table"><tr><th>Month</th><th>Visits</th><th>Unique visitors</th></tr>` +
        stats.monthly.map((m) => `<tr><td>${esc(m.month)}</td><td>${m.visits}</td><td>${m.uniques}</td></tr>`).join('') +
        '</table>'
      : '<p class="muted">No visits recorded yet.</p>';
    $('#admin-recent').innerHTML = stats.recent_visits.length
      ? `<table class="admin-table"><tr><th>Page</th><th>When</th></tr>` +
        stats.recent_visits.map((v) => `<tr><td>${esc(v.path)}</td><td>${esc(new Date(v.visited_at).toLocaleString())}</td></tr>`).join('') +
        '</table>'
      : '<p class="muted">No visits recorded yet.</p>';
  } catch (e) {
    $('#admin-stats').classList.add('hidden');
    const el = $('#admin-error');
    el.textContent = e.message;
    el.classList.remove('hidden');
  }
}

// ---- Read-only shared view ------------------------------------------------
async function loadShare(token) {
  $('#auth-view').classList.add('hidden');
  $('#app-view').classList.add('hidden');
  $('#user-bar').classList.add('hidden');
  const view = $('#share-view');
  view.classList.remove('hidden');
  try {
    const data = await api('/api/share/' + encodeURIComponent(token));
    const car = data.car;
    const sParts = data.parts, sPlans = data.plans;
    const spent = sParts.filter((p) => p.status === 'fitted' || p.status === 'delivered' || p.status === 'ordered')
      .reduce((s, p) => s + (p.price_pence || 0), 0);
    const fitted = sParts.filter((p) => p.status === 'fitted').length;
    const title = [car.year, car.make, car.model, car.trim].filter(Boolean).join(' ');
    $('#share-content').innerHTML = `
      <section class="card spec">
        <h2>${esc(title)}</h2>
        <p class="muted">${[car.colour].filter(Boolean).map(esc).join(' · ')}</p>
        ${car.notes ? `<p class="muted">${esc(car.notes)}</p>` : ''}
        <div class="totals">
          <div class="total"><span class="total-num">${gbp(spent)}</span><span class="total-label">Spent so far</span></div>
          <div class="total"><span class="total-num">${fitted}</span><span class="total-label">Parts fitted</span></div>
          <div class="total"><span class="total-num">${sParts.length}</span><span class="total-label">Parts tracked</span></div>
          <div class="total"><span class="total-num">${sPlans.length}</span><span class="total-label">Plans</span></div>
        </div>
      </section>
      <section class="card">
        <h3>Parts</h3>
        ${sParts.length ? sParts.map((p) => `
          <div class="part">
            <div class="row between"><h4>${esc(p.name)}</h4><span>${gbp(p.price_pence)}</span></div>
            <div class="meta">${[p.category, p.seller, p.status].filter(Boolean).map(esc).join(' · ')}</div>
            ${p.notes ? `<div class="meta">${esc(p.notes)}</div>` : ''}
          </div>`).join('') : '<p class="muted">No parts yet.</p>'}
      </section>
      <section class="card">
        <h3>Mod plans</h3>
        ${sPlans.length ? sPlans.map((pl) => {
          const linked = sParts.filter((p) => p.plan_id === pl.id);
          const lf = linked.filter((p) => p.status === 'fitted').length;
          return `<div class="plan">
            <div class="row between"><h4>${esc(pl.title)}</h4><span>${gbp(pl.est_cost_pence)}</span></div>
            <div class="meta">${[pl.category, 'Priority: ' + pl.priority, pl.status, pl.target_date ? 'Target ' + pl.target_date : ''].filter(Boolean).map(esc).join(' · ')}</div>
            ${pl.notes ? `<div class="meta">${esc(pl.notes)}</div>` : ''}
            <div class="meta">Linked parts: ${lf}/${linked.length} fitted</div>
          </div>`;
        }).join('') : '<p class="muted">No plans yet.</p>'}
      </section>`;
  } catch (e) {
    $('#share-content').innerHTML = `<section class="card"><h3>Link not available</h3><p class="muted">${esc(e.message)}</p><p><a href="/">Go to Car Mods</a></p></section>`;
  }
}

// ---- Wiring ---------------------------------------------------------------
document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    t.classList.add('active');
    document.querySelectorAll('.tabpane').forEach((p) => p.classList.add('hidden'));
    $('#tab-' + t.dataset.tab).classList.remove('hidden');
  };
});

$('#show-add-car').onclick = () => $('#add-car-form').classList.toggle('hidden');
$('#add-car-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const car = await api('/api/cars', 'POST', Object.fromEntries(f.entries()));
    selectedCarId = car.id;
    e.target.reset(); e.target.classList.add('hidden');
    loadCars();
  } catch (err) { alert(err.message); }
});

$('#edit-car').onclick = () => {
  const car = cars.find((c) => c.id === selectedCarId);
  const f = $('#edit-car-form');
  f.classList.toggle('hidden');
  for (const k of ['make', 'model', 'year', 'trim', 'registration', 'colour', 'notes']) {
    f.elements[k].value = car[k] ?? '';
  }
};
$('#edit-car-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api('/api/cars/' + selectedCarId, 'PATCH', Object.fromEntries(f.entries()));
    e.target.classList.add('hidden');
    loadCars();
  } catch (err) { alert(err.message); }
});
$('#delete-car').onclick = async () => {
  if (!confirm('Delete this car and all its parts and plans?')) return;
  await api('/api/cars/' + selectedCarId, 'DELETE');
  selectedCarId = null;
  loadCars();
};

$('#show-add-part').onclick = () => $('#add-part-form').classList.toggle('hidden');
$('#add-part-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  body.price_pence = body.price ? Math.round(parseFloat(body.price) * 100) : null;
  delete body.price;
  body.plan_id = body.plan_id ? Number(body.plan_id) : null;
  try {
    await api(`/api/cars/${selectedCarId}/parts`, 'POST', body);
    e.target.reset(); e.target.classList.add('hidden');
    loadSelected();
  } catch (err) { alert(err.message); }
});
$('#part-search').addEventListener('input', renderParts);
$('#part-filter-status').addEventListener('change', renderParts);
$('#part-filter-category').addEventListener('change', renderParts);

$('#show-add-plan').onclick = () => $('#add-plan-form').classList.toggle('hidden');
$('#add-plan-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  body.est_cost_pence = body.est_cost ? Math.round(parseFloat(body.est_cost) * 100) : null;
  delete body.est_cost;
  try {
    await api(`/api/cars/${selectedCarId}/plans`, 'POST', body);
    e.target.reset(); e.target.classList.add('hidden');
    loadSelected();
  } catch (err) { alert(err.message); }
});

$('#finder-by-part').onclick = () => {
  const part = $('#finder-part').value.trim();
  const carText = $('#finder-car-text').value.trim();
  if (!part) { alert('Type a part name first.'); return; }
  showFinderResults('Search: ' + part, [carText ? carText + ' ' + part : part]);
};

// ---- Boot -----------------------------------------------------------------
(async function boot() {
  const shareMatch = location.pathname.match(/^\/share\/([A-Za-z0-9]+)$/);
  if (shareMatch) { loadShare(shareMatch[1]); return; }
  if (location.pathname === '/admin') {
    try {
      const user = await api('/api/auth/me');
      currentUser = user;
      $('#user-bar').classList.remove('hidden');
      $('#user-email').textContent = user.email;
      $('#admin-link').classList.toggle('hidden', !user.is_admin);
      loadAdmin();
    } catch (e) {
      showAuth();
    }
    return;
  }
  try {
    const user = await api('/api/auth/me');
    showApp(user);
    loadCars();
  } catch (e) {
    showAuth();
  }
})();
