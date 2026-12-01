// Car Mods frontend — plain JS, talks to the REST API in server.js.
// Private by default: the garage only loads after sign-in. A /share/<token>
// link opens a read-only view of one shared car, no sign-in needed.
const $ = (s) => document.querySelector(s);
const STATUSES = ['watching', 'wanted', 'ordered', 'delivered', 'fitted'];
const PLAN_STATUSES = ['Idea', 'Researching', 'Ready to buy', 'In progress', 'Done'];
const FINDER_CATEGORIES = ['coilovers', 'exhaust', 'brakes', 'wheels', 'induction kit', 'intercooler', 'remap', 'lowering springs', 'body kit'];

// ---- Vehicle dropdowns (Add / Edit Car) ---------------------------------
// Makes with popular/current and recent models for each. "Other" lets
// the user type their own make/model instead — nothing here invents a model.
const CAR_MAKES = {
  'Abarth': ['500', '595', '695', '124 Spider', 'Grande Punto'],
  'Alfa Romeo': ['Giulia', 'Stelvio', 'Giulietta', 'MiTo', 'Tonale', 'Junior', '159', 'Brera', '4C', 'Spider'],
  'Alpine': ['A110', 'A290', 'A390'],
  'Aston Martin': ['Vantage', 'DB11', 'DB12', 'DBS', 'DBX', 'Vanquish', 'Valkyrie'],
  'Audi': ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q5', 'Q7', 'e-tron', 'S3', 'RS3', 'RS6', 'TT', 'R8'],
  'Bentley': ['Continental GT', 'Bentayga', 'Flying Spur', 'Mulsanne'],
  'BMW': ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '6 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'Z4', 'M2', 'M3', 'M4', 'M5', 'i3', 'i4', 'iX'],
  'BYD': ['Atto 3', 'Dolphin', 'Seal', 'Seal U', 'Han', 'Tang'],
  'Citroen': ['C1', 'C3', 'C3 Aircross', 'C4', 'C5 Aircross', 'C5 X', 'Berlingo', 'Ami', 'e-C4'],
  'Cupra': ['Ateca', 'Formentor', 'Leon', 'Born', 'Tavascan'],
  'Dacia': ['Sandero', 'Duster', 'Jogger', 'Spring', 'Logan', 'Dokker'],
  'DS': ['DS 3', 'DS 4', 'DS 7', 'DS 9'],
  'Ferrari': ['488', 'F8', 'Roma', 'Portofino', '296', 'SF90', 'Purosangue'],
  'Fiat': ['500', 'Panda', 'Tipo', '500X', '500L', 'Doblo', 'Punto'],
  'Ford': ['Fiesta', 'Focus', 'Puma', 'Kuga', 'Mustang', 'Mustang Mach-E', 'Mondeo', 'Ka', 'EcoSport', 'Explorer', 'Capri', 'Ranger', 'Transit'],
  'Genesis': ['G70', 'G80', 'GV60', 'GV70', 'GV80'],
  'Honda': ['Civic', 'Jazz', 'HR-V', 'CR-V', 'Accord', 'Type R', 'e:Ny1', 'NSX', 'Prelude'],
  'Hyundai': ['i10', 'i20', 'i30', 'Kona', 'Tucson', 'Santa Fe', 'Ioniq 5', 'Ioniq 6', 'i30 N', 'Bayon'],
  'Jaguar': ['XE', 'XF', 'F-Pace', 'E-Pace', 'I-Pace', 'F-Type', 'XJ'],
  'Jeep': ['Renegade', 'Compass', 'Wrangler', 'Cherokee', 'Grand Cherokee', 'Avenger'],
  'Kia': ['Ceed', 'Sportage', 'Stonic', 'EV6', 'EV3', 'EV9', 'Picanto', 'Rio', 'Sorento', 'Niro', 'Proceed', 'Stinger'],
  'Lamborghini': ['Huracan', 'Urus', 'Aventador', 'Gallardo'],
  'Land Rover': ['Defender', 'Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Evoque', 'Range Rover Sport', 'Velar', 'Freelander'],
  'Lexus': ['CT', 'IS', 'ES', 'UX', 'NX', 'RX', 'RZ', 'LC', 'LBX'],
  'Lotus': ['Elise', 'Exige', 'Evora', 'Emira', 'Eletre', 'Elan'],
  'Maserati': ['Ghibli', 'Levante', 'Grecale', 'GranTurismo', 'Quattroporte', 'MC20'],
  'Mazda': ['Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'CX-30', 'MX-5', 'MX-30', 'RX-8'],
  'McLaren': ['570S', '720S', 'Artura', 'GT', '600LT', 'P1'],
  'Mercedes-Benz': ['A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLS', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G-Class', 'AMG GT', 'EQA', 'EQB', 'EQC'],
  'MG': ['MG3', 'MG4', 'MG5', 'ZS', 'HS', 'MG S5', 'Cyberster'],
  'Mini': ['Cooper', 'Countryman', 'Clubman', 'Convertible', 'Paceman', 'Aceman'],
  'Mitsubishi': ['Outlander', 'Eclipse Cross', 'ASX', 'L200', 'Colt', 'Space Star', 'Shogun'],
  'Nissan': ['Micra', 'Juke', 'Qashqai', 'Leaf', 'GT-R', 'X-Trail', 'Ariya', 'Navara', 'Townstar', '370Z', 'Note'],
  'Peugeot': ['108', '208', '308', '508', '2008', '3008', '5008', 'Rifter', 'Partner'],
  'Polestar': ['Polestar 2', 'Polestar 3', 'Polestar 4'],
  'Porsche': ['911', 'Boxster', 'Cayman', 'Panamera', 'Macan', 'Cayenne', 'Taycan'],
  'Renault': ['Clio', 'Megane', 'Captur', 'Zoe', 'Scenic', 'Austral', 'Arkana', 'Twingo', '5', '4', 'Kangoo'],
  'Seat': ['Ibiza', 'Leon', 'Ateca', 'Arona', 'Alhambra', 'Mii'],
  'Skoda': ['Fabia', 'Octavia', 'Superb', 'Kamiq', 'Karoq', 'Kodiaq', 'Enyaq', 'Scala', 'Citigo', 'Elroq'],
  'Smart': ['ForTwo', 'ForFour', '#1', '#3'],
  'SsangYong / KGM': ['Tivoli', 'Korando', 'Rexton', 'Musso', 'Torres', 'Actyon'],
  'Subaru': ['Impreza', 'Forester', 'Outback', 'XV', 'WRX', 'BRZ', 'Solterra'],
  'Suzuki': ['Swift', 'Vitara', 'Jimny', 'S-Cross', 'Across', 'Ignis', 'Baleno', 'Swace'],
  'Tesla': ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck'],
  'Toyota': ['Yaris', 'Corolla', 'C-HR', 'RAV4', 'GR86', 'GR Yaris', 'Supra', 'Aygo X', 'Prius', 'Land Cruiser', 'Hilux', 'bZ4X', 'Camry'],
  'Vauxhall': ['Corsa', 'Astra', 'Mokka', 'Grandland', 'Insignia', 'Frontera', 'Combo', 'Vivaro', 'Zafira', 'Adam'],
  'Volkswagen': ['Golf', 'Polo', 'Passat', 'Tiguan', 'T-Roc', 'Up!', 'ID.3', 'ID.4', 'ID. Buzz', 'Arteon', 'Touareg', 'Taigo', 'Transporter'],
  'Volvo': ['XC40', 'XC60', 'XC90', 'V40', 'S60', 'S90', 'V60', 'C40', 'EX30', 'EX90'],
};
// Engine types — size + fuel, e.g. "1.6 Petrol". "Other" lets the user
// type their exact engine (e.g. "1.6 EcoBoost Petrol", "2.0 TDI").
// The engine type is included in part-finder and similar-car searches
// for that car, so results are filtered to that exact engine.
const ENGINE_TYPES = [
  '0.9 Petrol', '1.0 Petrol', '1.1 Petrol', '1.2 Petrol', '1.3 Petrol',
  '1.4 Petrol', '1.5 Petrol', '1.6 Petrol', '1.8 Petrol', '2.0 Petrol',
  '2.2 Petrol', '2.3 Petrol', '2.4 Petrol', '2.5 Petrol', '2.7 Petrol',
  '2.8 Petrol', '3.0 Petrol', '3.5 Petrol', '4.0 Petrol', '5.0 Petrol',
  '1.3 Diesel', '1.5 Diesel', '1.6 Diesel', '1.9 Diesel', '2.0 Diesel',
  '2.2 Diesel', '2.3 Diesel', '2.4 Diesel', '2.5 Diesel', '2.7 Diesel',
  '3.0 Diesel',
  '1.0 Hybrid', '1.3 Hybrid', '1.5 Hybrid', '1.6 Hybrid', '1.8 Hybrid',
  '2.0 Hybrid', '2.3 Hybrid', '2.5 Hybrid', '3.5 Hybrid',
  'Electric',
];
// Forced induction — picked separately from engine size + fuel, so
// "1.6 Petrol" + "Turbo" is "1.6 Turbo Petrol" without duplicating
// every engine type. Naturally aspirated is the default and adds
// nothing to the label; Electric cars have no induction type.
const INDUCTION_TYPES = [
  'Naturally aspirated', 'Turbo', 'Twin-turbo', 'Supercharged', 'Twincharged',
];
// Full engine label, mirroring fullEngineType() in server.js: the
// induction type goes before the fuel, e.g. "1.6 Turbo Petrol".
// An engine that already says Turbo / Supercharged is left alone.
const fullEngineType = (engineType, induction) => {
  const engine = String(engineType || '').trim();
  if (!engine) return null;
  const ind = String(induction || '').trim();
  if (!ind || ind === 'Naturally aspirated') return engine;
  if (/turbo|supercharg/i.test(engine)) return engine;
  if (/^electric/i.test(engine)) return engine;
  const words = engine.split(/\s+/);
  if (words.length < 2) return engine + ' ' + ind;
  const fuel = words.pop();
  return [...words, ind, fuel].join(' ');
};
// Power label, mirroring powerLabel() in server.js: 350 -> "350 PS".
// Only ever from the PS the user entered — never invented.
const powerLabel = (ps) => {
  const n = Number(ps);
  return Number.isFinite(n) && n > 0 ? `${Math.trunc(n)} PS` : null;
};
const CURRENT_YEAR = new Date().getFullYear();
function fillSelect(sel, options, placeholder, allowOther = true) {
  sel.innerHTML = (placeholder ? `<option value="">${esc(placeholder)}</option>` : '') +
    options.map((o) => `<option>${esc(o)}</option>`).join('') +
    (allowOther ? '<option value="Other">Other…</option>' : '');
}
function setupCarForm(form) {
  const makeSel = form.elements.make, modelSel = form.elements.model, yearSel = form.elements.year;
  const engineSel = form.elements.engine_type;
  const inductionSel = form.elements.induction;
  const makeOther = form.querySelector('[name="make_other"]');
  const modelOther = form.querySelector('[name="model_other"]');
  const engineOther = form.querySelector('[name="engine_other"]');
  fillSelect(makeSel, Object.keys(CAR_MAKES), 'Make…');
  fillSelect(yearSel, Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => String(CURRENT_YEAR - i)), 'Year…', false);
  if (engineSel) fillSelect(engineSel, ENGINE_TYPES, 'Engine type…');
  if (inductionSel) fillSelect(inductionSel, INDUCTION_TYPES, 'Turbo / induction…', false);
  const setEngine = (value) => {
    if (!engineSel) return;
    if (!value) { engineSel.value = ''; engineOther.classList.add('hidden'); }
    else if (ENGINE_TYPES.includes(value)) { engineSel.value = value; engineOther.classList.add('hidden'); engineOther.value = ''; }
    else { engineSel.value = 'Other'; engineOther.classList.remove('hidden'); engineOther.value = value; }
  };
  if (engineSel) engineSel.addEventListener('change', () => {
    const other = engineSel.value === 'Other';
    engineOther.classList.toggle('hidden', !other);
    if (!other) engineOther.value = '';
  });
  const syncModels = (make, keepModel) => {
    const models = CAR_MAKES[make] || [];
    fillSelect(modelSel, models, 'Model…');
    if (keepModel && models.includes(keepModel)) modelSel.value = keepModel;
    else if (keepModel) { modelSel.value = 'Other'; modelOther.classList.remove('hidden'); modelOther.value = keepModel; }
    else modelOther.classList.add('hidden');
  };
  makeSel.addEventListener('change', () => {
    const other = makeSel.value === 'Other';
    makeOther.classList.toggle('hidden', !other);
    if (other) { fillSelect(modelSel, [], 'Model…'); modelOther.classList.remove('hidden'); }
    else { makeOther.value = ''; syncModels(makeSel.value); }
  });
  modelSel.addEventListener('change', () => {
    const other = modelSel.value === 'Other';
    modelOther.classList.toggle('hidden', !other);
    if (!other) modelOther.value = '';
  });
  form._setEngine = setEngine;
  form._setVehicle = (car) => {
    if (CAR_MAKES[car.make]) { makeSel.value = car.make; makeOther.classList.add('hidden'); }
    else if (car.make) { makeSel.value = 'Other'; makeOther.classList.remove('hidden'); makeOther.value = car.make; }
    else makeSel.value = '';
    syncModels(CAR_MAKES[car.make] ? car.make : '', car.model || '');
    yearSel.value = car.year ? String(car.year) : '';
    if (car.engine_type !== undefined) setEngine(car.engine_type || '');
    if (inductionSel) inductionSel.value = (car.induction && INDUCTION_TYPES.includes(car.induction)) ? car.induction : '';
  };
  form._vehicleBody = () => {
    const make = makeSel.value === 'Other' ? (makeOther.value || '').trim() : makeSel.value;
    const model = modelSel.value === 'Other' ? (modelOther.value || '').trim() : modelSel.value;
    const engine_type = engineSel
      ? (engineSel.value === 'Other' ? (engineOther.value || '').trim() : (engineSel.value || null))
      : null;
    const induction = inductionSel ? (inductionSel.value || null) : null;
    const psRaw = (form.elements.power_ps ? form.elements.power_ps.value : '').trim();
    const power_ps = psRaw ? Number(psRaw) : null;
    return { make, model, year: yearSel.value ? Number(yearSel.value) : null, engine_type, induction, power_ps };
  };
}

// Full label for a car, including engine type and PS when set — used for
// search queries (parts finder, similar cars) so they are filtered to
// that car's exact engine, turbo included.
const carSearchLabel = (c) => [c.year, c.make, c.model, c.trim, fullEngineType(c.engine_type, c.induction), powerLabel(c.power_ps)].filter(Boolean).join(' ');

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
  closeUserMenu();
  closeFeedback();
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
  $('#user-menu-label').textContent = user.email;
  closeUserMenu();
  // The Admin link only appears for admins — everyone else never sees it.
  $('#admin-link').classList.toggle('hidden', !user.is_admin);
}

// ---- Top-bar account hideaway menu --------------------------------------
// The top bar shows only a small account button (signed-in email). The
// full email, Admin link (admins only) and Log out live inside a
// dropdown that opens on tap and closes on tap-away, Escape, or when
// an item inside it is chosen.
function closeUserMenu() {
  const menu = $('#user-menu');
  const btn = $('#user-menu-btn');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}
function toggleUserMenu() {
  const menu = $('#user-menu');
  const btn = $('#user-menu-btn');
  if (!menu || !btn) return;
  const opening = menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !opening);
  btn.setAttribute('aria-expanded', String(opening));
}
$('#user-menu-btn').onclick = (e) => {
  e.stopPropagation();
  toggleUserMenu();
};
document.addEventListener('click', (e) => {
  const wrap = document.querySelector('.user-menu-wrap');
  if (wrap && !wrap.contains(e.target)) closeUserMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeUserMenu();
});
$('#admin-link').addEventListener('click', closeUserMenu);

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
  closeFeedback();
  showAuth();
};

// ---- Feedback -----------------------------------------------------------
// Signed-in users only (the button lives in the top bar, inside the
// signed-in user bar, so signed-out / shared-view visitors never see
// it). Opens a small form — type (Bug / Idea / Other), message, and an
// optional contact — and saves it via POST /api/feedback. Admins see
// submitted feedback in the admin panel (loadAdmin).
function openFeedback() {
  $('#feedback-modal').classList.remove('hidden');
  $('#feedback-status').classList.add('hidden');
  const type = document.querySelector('#feedback-form select[name="type"]');
  if (type) type.focus();
}
function closeFeedback() {
  const modal = $('#feedback-modal');
  if (modal) modal.classList.add('hidden');
}
$('#feedback-btn').onclick = openFeedback;
$('#feedback-close').onclick = closeFeedback;
$('#feedback-modal').addEventListener('click', (e) => {
  if (e.target === $('#feedback-modal')) closeFeedback();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeFeedback();
});
$('#feedback-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  const status = $('#feedback-status');
  const submit = $('#feedback-submit');
  status.classList.add('hidden');
  submit.disabled = true;
  submit.textContent = 'Sending…';
  try {
    await api('/api/feedback', 'POST', body);
    e.target.reset();
    status.textContent = 'Thanks — your feedback has been sent.';
    status.classList.remove('hidden');
    setTimeout(closeFeedback, 1500);
  } catch (err) {
    status.textContent = err.message;
    status.classList.remove('hidden');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Send feedback';
  }
});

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
  $('#spec-meta').textContent = [car.registration, fullEngineType(car.engine_type, car.induction), powerLabel(car.power_ps), car.colour].filter(Boolean).join(' · ');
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
  renderSimilarCars();
}

// ---- Similar cars for sale ------------------------------------------------
// eBay, Facebook Marketplace and AutoTrader have no open listings API,
// so this section shows labelled search links built from this car's
// specs (make + model + trim, year ± 2 years) — never invented
// listings, prices or locations. The server builds the URLs.
async function renderSimilarCars() {
  const box = $('#similar-results');
  if (!box) return;
  const car = cars.find((c) => c.id === selectedCarId);
  if (!car) { box.innerHTML = '<p class="muted">Pick a car first.</p>'; return; }
  box.innerHTML = '<p class="muted">Finding similar cars…</p>';
  try {
    const data = await api(`/api/similar-cars?carId=${selectedCarId}`);
    const carLabel = [data.car.year, data.car.make, data.car.model, data.car.trim, data.car.engine_type, powerLabel(data.car.power_ps)].filter(Boolean).join(' ');
    if (!data.links.length) {
      box.innerHTML = `<p class="muted">${esc(data.message || 'Similar-car searches need a make and model on this car.')}</p>`;
      return;
    }
    box.innerHTML = `<p><strong>Similar to: ${esc(carLabel)}</strong>${data.year_from ? ` · years ${data.year_from}–${data.year_to}` : ''}</p>` +
      data.links.map((l) =>
        `<a class="finder-link" href="${esc(l.url)}" target="_blank" rel="noopener"><strong>${esc(l.label)}</strong><br><span class="muted">${esc(l.note)}</span></a>`).join('') +
      `<p class="muted">Tip: open each site and use its own filters — price, mileage, distance and postcode — to narrow it down. Facebook Marketplace needs you to be signed in to Facebook.</p>`;
  } catch (e) {
    box.innerHTML = `<p class="muted">Similar cars could not be loaded just now (${esc(e.message)}).</p>`;
  }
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
    </div>`).join('') : (parts.length ? '<p class="muted">No parts match those filters — try clearing your search or filters.</p>' : '<p class="muted">No parts yet — tap “+ Add a part” above to add your first one.</p>');

  document.querySelectorAll('[data-part]').forEach((b) => {
    b.onclick = async () => { await api('/api/parts/' + b.dataset.part, 'PATCH', { status: b.dataset.status }); loadSelected(); };
  });
  document.querySelectorAll('[data-del-part]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this part? This can\u2019t be undone.')) { await api('/api/parts/' + b.dataset.delPart, 'DELETE'); loadSelected(); } };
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
  }).join('') : '<p class="muted">No plans yet — tap “+ Add a plan” above to plan your next mod.</p>';

  document.querySelectorAll('[data-plan]').forEach((b) => {
    b.onclick = async () => { await api('/api/plans/' + b.dataset.plan, 'PATCH', { status: b.dataset.status }); loadSelected(); };
  });
  document.querySelectorAll('[data-del-plan]').forEach((b) => {
    b.onclick = async () => { if (confirm('Delete this plan? Parts linked to it will stay in the tracker, unlinked.')) { await api('/api/plans/' + b.dataset.delPlan, 'DELETE'); loadSelected(); } };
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
// ---- Wheelbase Alloys, shown inside the app ---------------------------
// For wheel searches the server fetches real Wheelbase listings from
// Wheelbase's own search API (/api/finder/wheelbase) and renders them
// here as cards. Each card has an "Add to parts" button that adds that
// wheel to the selected car's tracker as Watching, with its Wheelbase
// price, seller "Wheelbase Alloys" and source link. If Wheelbase can't
// be reached or returns nothing, the Wheelbase search link below is
// the fallback — listings are never invented.
let wheelbaseResults = [];
let fitmentResults = [];
let currentFitmentPcd = null; // PCD of the car the fitment cards are for, if known.
// Shared card renderer for Wheelbase listings, used by both the brand
// search and the PCD fitment search. `source` tells the Add button
// which result array the card came from.
function renderWheelbaseCards(box, listings, total, source) {
  box.innerHTML = `<h4>Wheelbase Alloys — ${listings.length} shown${total > listings.length ? ' of ' + total : ''} (live from Wheelbase)</h4>` +
    listings.map((w, i) => `
    <div class="wb-card">
      ${w.image_url ? `<img class="wb-img" src="${esc(w.image_url)}" alt="" loading="lazy">` : ''}
      <div class="wb-body">
        <div class="row between"><h4>${esc(w.name)}</h4><span>${esc(w.price_label || '—')}</span></div>
        <div class="meta">${esc(w.detail)}</div>
        <div class="row">
          <a class="btn small" href="${esc(w.url)}" target="_blank" rel="noopener">View on Wheelbase</a>
          <button class="btn small primary" data-wb-add="${i}" data-wb-source="${source}">+ Add to parts</button>
        </div>
      </div>
    </div>`).join('');
  box.querySelectorAll('[data-wb-add]').forEach((b) => {
    b.onclick = () => addWheelbaseToParts(Number(b.dataset.wbAdd), b, b.dataset.wbSource);
  });
}
// ---- Wheelbase fitment by vehicle (PCD) ---------------------------------
// When a car from the garage is picked and the search is about wheels,
// the server resolves that car to a Wheelbase variant, reads the PCD
// from Wheelbase's own fitment data, and returns only wheels Wheelbase
// has fitment-checked for that exact vehicle. Nothing here guesses a
// PCD — if the server could not determine one, its message says so.
async function showWheelbaseFitment(carId, size) {
  const box = $('#wheelbase-fitment-results');
  if (!box) return;
  const car = cars.find((c) => c.id === carId);
  const carLabel = car ? carSearchLabel(car) : 'your car';
  box.innerHTML = `<p class="muted">Checking Wheelbase fitment for ${esc(carLabel)}…</p>`;
  try {
    const data = await api(`/api/finder/wheelbase-fitment?carId=${carId}` + (size ? `&size=${size}` : ''));
    fitmentResults = data.listings || [];
    currentFitmentPcd = data.pcd || null;
    const pcdLine = data.pcd
      ? `<strong>PCD ${esc(data.pcd)}</strong>${data.offset_min != null ? ` · offset ${data.offset_min}–${data.offset_max}mm` : ''}`
      : 'PCD could not be determined from Wheelbase for this car.';
    const vehicleLine = data.vehicle
      ? `${esc(data.vehicle.make)} ${esc(data.vehicle.model)} — ${esc(data.vehicle.variant)}${data.vehicle.year ? ' · ' + data.vehicle.year : ''}`
      : carLabel;
    const sizeChips = (data.sizes || []).length
      ? `<div class="chips">` + data.sizes.map((s) =>
        `<button class="chip${s.inch === data.size_inch ? ' active' : ''}" data-fit-size="${s.inch}">${s.inch}&Prime;</button>`).join('') + '</div>'
      : '';
    box.innerHTML = `<h4>🔧 Wheels that fit ${esc(carLabel)}</h4>
      <p>${vehicleLine} — ${pcdLine}</p>
      ${sizeChips}
      ${data.error || data.message ? `<p class="muted">${esc(data.error || data.message)}</p>` : ''}
      <p class="muted">${fitmentResults.length ? `Fitment-checked by Wheelbase for this vehicle — ${data.total} wheels in ${data.size_inch}&Prime; listed on Wheelbase.` : ''} <a href="${esc(data.wheelbase_url || 'https://www.wheelbasealloys.com/alloy-wheels/fitment-guide')}" target="_blank" rel="noopener">See them on Wheelbase</a></p>`;
    box.querySelectorAll('[data-fit-size]').forEach((b) => {
      b.onclick = () => showWheelbaseFitment(carId, Number(b.dataset.fitSize));
    });
    if (fitmentResults.length) {
      const cards = document.createElement('div');
      box.appendChild(cards);
      renderWheelbaseCards(cards, fitmentResults, data.total, 'fitment');
    }
  } catch (e) {
    box.innerHTML = `<p class="muted">Wheelbase fitment could not be checked just now (${esc(e.message)}) — check it on Wheelbase’s fitment guide instead.</p>`;
  }
}
async function showWheelbase(query) {
  const box = $('#wheelbase-results');
  if (!box) return;
  box.innerHTML = '<p class="muted">Loading Wheelbase alloys…</p>';
  try {
    const data = await api('/api/finder/wheelbase?q=' + encodeURIComponent(query));
    wheelbaseResults = data.listings || [];
    if (!wheelbaseResults.length) {
      box.innerHTML = `<p class="muted">${esc(data.error || data.message || 'No Wheelbase alloys found for that search.')}</p>` +
        (data.suggestions ? `<p class="muted">Try a wheel brand:</p><div class="chips">` +
          data.suggestions.map((s) => `<button class="chip" data-brand="${esc(s)}">${esc(s)}</button>`).join('') + '</div>' : '');
      box.querySelectorAll('[data-brand]').forEach((b) => {
        b.onclick = () => {
          $('#finder-part').value = b.dataset.brand + ' wheels';
          showFinderResults('Search: ' + b.dataset.brand + ' wheels', [b.dataset.brand + ' wheels']);
        };
      });
      return;
    }
    renderWheelbaseCards(box, wheelbaseResults, data.total, 'search');
  } catch (e) {
    box.innerHTML = `<p class="muted">Wheelbase could not be reached just now — use the Wheelbase search link above instead.</p>`;
  }
}
async function addWheelbaseToParts(index, btn, source) {
  const w = (source === 'fitment' ? fitmentResults : wheelbaseResults)[index];
  if (!w) return;
  if (!selectedCarId) { alert('Add or pick a car in your garage first.'); return; }
  btn.disabled = true;
  btn.textContent = 'Adding…';
  try {
    await api(`/api/cars/${selectedCarId}/parts`, 'POST', {
      name: w.name,
      category: 'Wheels & tyres',
      price_pence: w.price_pence,
      seller: 'Wheelbase Alloys',
      status: 'watching',
      notes: 'From Wheelbase Alloys — ' + w.url + (w.detail ? ' · ' + w.detail : '') +
        (source === 'fitment' && currentFitmentPcd ? ' · PCD ' + currentFitmentPcd : ''),
    });
    btn.textContent = 'Added ✓';
    await loadSelected();
    document.querySelector('[data-tab="parts"]').click();
  } catch (e) {
    alert(e.message);
    btn.disabled = false;
    btn.textContent = '+ Add to parts';
  }
}
function showFinderResults(title, queries) {
  const query = queries[0] || '';
  const wheel = isWheelQuery(query);
  // When a garage car is picked and the search is about wheels, show
  // the PCD fitment section first — wheels Wheelbase has checked
  // against that exact car's PCD — then the brand search below it.
  // Fitment is for the car picked in the finder's car dropdown, if any;
  // otherwise the garage's currently selected car.
  let fitmentCarId = null;
  if (wheel) {
    const pickedId = Number($('#finder-car-select').value || 0);
    fitmentCarId = pickedId || selectedCarId;
  }
  $('#finder-results').innerHTML = `<h4>${esc(title)}</h4>` +
    (fitmentCarId ? '<div id="wheelbase-fitment-results"></div>' : '') +
    queries.map((q) => `
    <p><strong>${esc(q)}</strong></p>` + finderLinks(q).map((l) =>
      `<a class="finder-link" href="${l.url}" target="_blank" rel="noopener"><strong>${esc(l.label)}</strong><br><span class="muted">${esc(l.note)}</span></a>`).join('')).join('') +
    (wheel ? '<div id="wheelbase-results"></div>' : '');
  if (fitmentCarId) showWheelbaseFitment(fitmentCarId);
  if (wheel) showWheelbase(query);
}
function renderFinderChips() {
  const car = cars.find((c) => c.id === selectedCarId);
  // Pick-a-car dropdown for the finder (garage cars, not free text).
  const sel = $('#finder-car-select');
  sel.innerHTML = '<option value="">Any car</option>' +
    cars.map((c) => `<option value="${c.id}">${esc(carSearchLabel(c))}</option>`).join('');
  sel.value = car ? String(car.id) : '';
  $('#finder-chips').innerHTML = FINDER_CATEGORIES.map((cat) =>
    `<button class="chip" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('');
  document.querySelectorAll('#finder-chips .chip').forEach((b) => {
    b.onclick = () => {
      const chosenId = Number($('#finder-car-select').value || 0);
      const chosenCar = chosenId ? cars.find((c) => c.id === chosenId) : null;
      const chosen = chosenCar ? carSearchLabel(chosenCar) : '';
      showFinderResults('Browse: ' + (chosen || 'any car') + ' — ' + b.dataset.cat, [chosen ? chosen + ' ' + b.dataset.cat : b.dataset.cat]);
    };
  });
}

// ---- Admin panel --------------------------------------------------------
// Only reachable at /admin. The API enforces admin access; a non-admin
// who opens the URL directly sees the 403 message here instead of stats.
// The panel has two tabs: Visitors (stats) and Feedback (submitted
// feedback). They use their own admin-tab/admin-tabpane classes so the
// garage's tab wiring (which targets .tab/.tabpane) never touches them.
function showAdminTab(name) {
  document.querySelectorAll('.admin-tab').forEach((x) => x.classList.toggle('active', x.dataset.adminTab === name));
  document.querySelectorAll('.admin-tabpane').forEach((p) => p.classList.add('hidden'));
  const pane = $('#admin-tab-' + name);
  if (pane) pane.classList.remove('hidden');
}
document.querySelectorAll('.admin-tab').forEach((t) => {
  t.addEventListener('click', () => showAdminTab(t.dataset.adminTab));
});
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
      : '<p class="muted">No signed-in visits recorded yet.</p>';
    // Visitors, grouped by signed-in account: one row per visitor
    // email, with their total visit count and last visit — most
    // visits first. (The server groups the rows; this just renders
    // them, falling back to the older per-load field if present.)
    const visitors = stats.visitors || [];
    $('#admin-visitors').innerHTML = visitors.length
      ? `<table class="admin-table"><tr><th>Visitor</th><th>Visits</th><th>Last visit</th></tr>` +
        visitors.map((v) => `<tr><td>${esc(v.visitor_email || '—')}</td><td>${v.visits}</td><td>${esc(new Date(v.last_visit).toLocaleString())}</td></tr>`).join('') +
        '</table>'
      : '<p class="muted">No signed-in visits recorded yet.</p>';
  } catch (e) {
    // Stats failed — show the error but keep the tabs (including the
    // Feedback tab) visible, so feedback is still reachable.
    const el = $('#admin-error');
    el.textContent = e.message;
    el.classList.remove('hidden');
  }
  // Feedback is loaded separately so a failure here never hides the
  // visitor stats above. Non-admins get 403 from this endpoint.
  try {
    const feedback = await api('/api/admin/feedback');
    $('#admin-feedback').innerHTML = feedback.length
      ? feedback.map((f) => `
        <div class="part">
          <div class="row between"><h4>${esc(f.type)}</h4><span>${esc(new Date(f.created_at).toLocaleString())}</span></div>
          <div class="meta">${esc(f.message)}</div>
          <div class="meta">${esc(f.user_email)}${f.contact ? ' · Contact: ' + esc(f.contact) : ''}</div>
        </div>`).join('')
      : '<p class="muted">No feedback yet — feedback sent from the app will appear here.</p>';
  } catch (e) {
    $('#admin-feedback').innerHTML = `<p class="muted">Feedback could not be loaded (${esc(e.message)}).</p>`;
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
        <p class="muted">${[fullEngineType(car.engine_type, car.induction), powerLabel(car.power_ps), car.colour].filter(Boolean).map(esc).join(' · ')}</p>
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
          </div>`).join('') : '<p class="muted">No parts tracked for this car yet.</p>'}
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
        }).join('') : '<p class="muted">No mod plans for this car yet.</p>'}
      </section>`;
  } catch (e) {
    $('#share-content').innerHTML = `<section class="card"><h3>Share link not available</h3><p class="muted">${esc(e.message)}</p><p><a href="/">Go to Car Mods</a></p></section>`;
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

setupCarForm($('#add-car-form'));
setupCarForm($('#edit-car-form'));

// ---- Registration lookup (Add Car) --------------------------------------
// Types a UK reg, calls GET /api/lookup/reg, and fills in what DVLA
// returns: make, year, colour and registration. DVLA does NOT return
// the model or trim, so those are left for the user to pick from the
// dropdowns and check before saving — the lookup never invents them.
// Fuel / engine / tax / MOT details from DVLA are shown in the status
// line and, if the notes box is empty, added there too.
async function lookupReg() {
  const input = $('#reg-lookup-input');
  const btn = $('#reg-lookup-btn');
  const status = $('#reg-lookup-status');
  const reg = (input.value || '').trim();
  if (!reg) { status.textContent = 'Type a registration first.'; return; }
  btn.disabled = true;
  btn.textContent = 'Looking up…';
  status.textContent = 'Looking up ' + reg.toUpperCase() + ' with DVLA…';
  try {
    const data = await api('/api/lookup/reg?reg=' + encodeURIComponent(reg));
    const form = $('#add-car-form');
    if (data.make) form._setVehicle({ make: data.make, model: '', year: data.year || '' });
    else if (data.year) form.elements.year.value = String(data.year);
    // DVLA gives capacity + fuel, e.g. "1.6 Petrol" — fill the engine
    // dropdown with it (the user can change it before saving).
    if (data.engine_type) form._setEngine(data.engine_type);
    form.elements.registration.value = data.registration || reg.toUpperCase().replace(/\s+/g, '');
    if (data.colour) form.elements.colour.value = data.colour;
    const bits = [];
    if (data.fuel_type) bits.push(data.fuel_type);
    if (data.engine_capacity_cc) bits.push(data.engine_capacity_cc + 'cc');
    if (data.tax_status) bits.push('Tax: ' + data.tax_status);
    if (data.mot_status) bits.push('MOT: ' + data.mot_status + (data.mot_expiry_date ? ' until ' + data.mot_expiry_date : ''));
    const found = [data.make, data.year, data.colour].filter(Boolean).join(' · ');
    status.textContent = 'Found: ' + (found || 'vehicle') + (bits.length ? ' — DVLA: ' + bits.join(', ') + '.' : '.') +
      ' DVLA doesn\u2019t give the model or trim — pick those below and check everything before saving.';
    if (!form.elements.notes.value.trim() && bits.length) {
      form.elements.notes.value = 'DVLA: ' + bits.join(', ') + '.';
    }
  } catch (e) {
    status.textContent = e.message;
  } finally {
    btn.disabled = false;
    btn.textContent = 'Look up';
  }
}
$('#reg-lookup-btn').onclick = lookupReg;
$('#reg-lookup-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); lookupReg(); }
});
$('#show-add-car').onclick = () => $('#add-car-form').classList.toggle('hidden');
$('#add-car-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  delete body.make_other; delete body.model_other; delete body.engine_other;
  Object.assign(body, e.target._vehicleBody());
  try {
    const car = await api('/api/cars', 'POST', body);
    selectedCarId = car.id;
    e.target.reset(); e.target.classList.add('hidden');
    loadCars();
  } catch (err) { alert(err.message); }
});

$('#edit-car').onclick = () => {
  const car = cars.find((c) => c.id === selectedCarId);
  const f = $('#edit-car-form');
  f.classList.toggle('hidden');
  f._setVehicle(car);
  for (const k of ['trim', 'power_ps', 'registration', 'colour', 'notes']) {
    f.elements[k].value = car[k] ?? '';
  }
};
$('#edit-car-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  delete body.make_other; delete body.model_other; delete body.engine_other;
  Object.assign(body, e.target._vehicleBody());
  try {
    await api('/api/cars/' + selectedCarId, 'PATCH', body);
    e.target.classList.add('hidden');
    loadCars();
  } catch (err) { alert(err.message); }
});
$('#delete-car').onclick = async () => {
  if (!confirm('Delete this car and all its parts and plans? This can\u2019t be undone.')) return;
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
  const pickedId = Number($('#finder-car-select').value || 0);
  const pickedCar = pickedId ? cars.find((c) => c.id === pickedId) : null;
  const carText = pickedCar ? carSearchLabel(pickedCar) : '';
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
      $('#user-menu-label').textContent = user.email;
      closeUserMenu();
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
