// ── Supabase client ──────────────────────────────────────────
const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

// ── Estado ───────────────────────────────────────────────────
let currentUser  = null;
let processos    = [];
let equipe       = [];
let editId       = null;

// ── Helpers de data ──────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function diffDays(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const t = new Date(todayStr() + 'T00:00:00');
  return Math.round((d - t) / 86400000);
}

function fmtDate(s) {
  if (!s) return '—';
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
}

function vencInfo(dateStr) {
  if (!dateStr) return { cls: '', label: '—' };
  const d = diffDays(dateStr);
  if (d < 0)   return { cls: 'v-vn', label: 'VENCIDO' };
  if (d === 0) return { cls: 'v-hj', label: 'ÚLTIMO DIA' };
  if (d <= 3)  return { cls: 'v-cr', label: fmtDate(dateStr) };
  if (d <= 7)  return { cls: 'v-at', label: fmtDate(dateStr) };
  return       { cls: 'v-ok', label: fmtDate(dateStr) };
}

function statusCls(s) {
  if (s === 'Concluído')    return 'st-co';
  if (s === 'Em andamento') return 'st-ea';
  return 'st-ni';
}

function initials(name) {
  return (name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

// ── LOGIN ─────────────────────────────────────────────────────
document.getElementById('login-pass').addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});

async function doLogin() {
  const username = document.getElementById('login-user').value.trim().toLowerCase();
  const password = document.getElementById('login-pass').value;
  const errEl    = document.getElementById('login-error');
  errEl.textContent = '';

  if (!username || !password) { errEl.textContent = 'Preencha usuário e senha.'; return; }

  const { data, error } = await db
    .from('equipe')
    .select('*')
    .eq('username', username)
    .eq('senha', password)
    .single();

  if (error || !data) {
    errEl.textContent = 'Usuário ou senha incorretos.';
    return;
  }

  currentUser = data;
  document.getElementById('sidebar-name').textContent   = data.nome;
  document.getElementById('sidebar-avatar').textContent = initials(data.nome);
  document.getElementById('screen-login').classList.remove('active');
  document.getElementById('screen-main').classList.add('active');

  await loadAll();
}

function doLogout() {
  currentUser = null;
  processos   = [];
  equipe      = [];
  document.getElementById('screen-main').classList.remove('active');
  document.getElementById('screen-login').classList.add('active');
  document.getElementById('login-user').value = '';
  document.getElementById('login-pass').value = '';
}

// ── CARREGAMENTO ─────────────────────────────────────────────
async function loadAll() {
  await Promise.all([loadEquipe(), loadProcessos()]);
}

async function loadEquipe() {
  const { data } = await db.from('equipe').select('*').order('nome');
  equipe = data || [];
  populateSelects();
}

async function loadProcessos() {
  document.getElementById('table-loading').style.display = 'block';
  document.getElementById('data-table').style.display    = 'none';

  const { data } = await db.from('processos').select('*').order('created_at', { ascending: false });
  processos = data || [];

  document.getElementById('table-loading').style.display = 'none';
  document.getElementById('data-table').style.display    = 'table';
  renderTable();
}

// ── SELECTS ──────────────────────────────────────────────────
function populateSelects() {
  const fr = document.getElementById('f-resp');
  fr.innerHTML = '<option value="">Todos responsáveis</option>';
  equipe.forEach(m => {
    const o = document.createElement('option');
    o.textContent = m.nome;
    fr.appendChild(o);
  });

  const fm = document.getElementById('f-responsavel');
  fm.innerHTML = '';
  equipe.forEach(m => {
    const o = document.createElement('option');
    o.textContent = m.nome;
    fm.appendChild(o);
  });
}

// ── NAVEGAÇÃO ────────────────────────────────────────────────
function goPage(id, el) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  el.classList.add('active');

  if (id === 'recentes')  renderRecentes();
  if (id === 'dashboard') renderDashboard();
  if (id === 'equipe')    renderEquipeGrid();
}

// ── TABELA ───────────────────────────────────────────────────
function getFiltered() {
  const s   = document.getElementById('search').value.toLowerCase();
  const fr  = document.getElementById('f-resp').value;
  const fs  = document.getElementById('f-status').value;
  const fsi = document.getElementById('f-sis').value;

  return processos.filter(p => {
    if (s && !p.numero?.toLowerCase().includes(s) &&
             !p.indiciado?.toLowerCase().includes(s) &&
             !p.descricao?.toLowerCase().includes(s)) return false;
    if (fr  && p.responsavel !== fr)  return false;
    if (fs  && p.status !== fs)       return false;
    if (fsi && p.sistema !== fsi)     return false;
    return true;
  });
}

function renderTable() {
  const now = todayStr();
  let ni = 0, ea = 0, co = 0, ve = 0;

  processos.forEach(p => {
    if (p.status === 'Não iniciado')  ni++;
    else if (p.status === 'Em andamento') ea++;
    else co++;
    if (p.vencimento && p.vencimento < now) ve++;
  });

  document.getElementById('m-total').textContent = processos.length;
  document.getElementById('m-ni').textContent    = ni;
  document.getElementById('m-ea').textContent    = ea;
  document.getElementById('m-co').textContent    = co;
  document.getElementById('m-ve').textContent    = ve;

  const data = getFiltered();
  const tb   = document.getElementById('tbody');

  if (!data.length) {
    tb.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2rem;color:#444">Nenhum processo encontrado.</td></tr>`;
    return;
  }

  tb.innerHTML = data.map(p => {
    const { cls, label } = vencInfo(p.vencimento);
    const sc  = statusCls(p.status);
    const sis = p.sistema === 'PJE' ? 'sis-pje' : 'sis-saj';
    return `<tr>
      <td class="proc">${p.numero || '—'}</td>
      <td><span class="badge-venc ${cls}">${label}</span></td>
      <td><span class="badge-sis ${sis}">${p.sistema}</span></td>
      <td class="indic">${p.indiciado || '—'}</td>
      <td class="desc">${p.descricao || '—'}</td>
      <td>${p.responsavel || '—'}</td>
      <td><span class="badge-status ${sc}">${p.status}</span></td>
      <td>
        <button class="btn-icon" onclick="editProcess('${p.id}')" title="Editar"><i class="ti ti-edit"></i></button>
        <button class="btn-icon" onclick="deleteProcess('${p.id}')" title="Remover"><i class="ti ti-trash"></i></button>
      </td>
    </tr>`;
  }).join('');
}

// ── RECENTES ─────────────────────────────────────────────────
function renderRecentes() {
  const sorted = [...processos].slice(0, 10);
  const el     = document.getElementById('recentes-list');

  if (!sorted.length) {
    el.innerHTML = `<div class="empty-state"><i class="ti ti-inbox"></i><p>Nenhum processo cadastrado ainda.</p></div>`;
    return;
  }

  el.innerHTML = sorted.map(p => {
    const { cls, label } = vencInfo(p.vencimento);
    return `<div class="recente-card" onclick="goToProcess('${p.id}')">
      <div class="recente-venc"><span class="badge-venc ${cls}" style="font-size:10px">${label}</span></div>
      <div class="recente-info">
        <div class="recente-proc">${p.numero}</div>
        <div class="recente-desc">${p.descricao || '—'}</div>
        <div class="recente-resp"><i class="ti ti-user" style="font-size:11px"></i> ${p.responsavel} · ${p.sistema}</div>
      </div>
      <i class="ti ti-arrow-right recente-arrow"></i>
    </div>`;
  }).join('');
}

function goToProcess(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-processos').classList.add('active');
  document.querySelector('.nav-item').classList.add('active');
  const p = processos.find(x => x.id === id);
  if (p) document.getElementById('search').value = p.numero;
  renderTable();
}

// ── DASHBOARD ────────────────────────────────────────────────
function renderDashboard() {
  const now = todayStr();
  const tb  = document.getElementById('dash-tbody');

  tb.innerHTML = equipe.map(m => {
    const ps = processos.filter(p => p.responsavel === m.nome);
    const ea = ps.filter(p => p.status === 'Em andamento').length;
    const co = ps.filter(p => p.status === 'Concluído').length;
    const ve = ps.filter(p => p.vencimento && p.vencimento < now).length;
    return `<tr>
      <td>${m.nome}</td>
      <td style="color:#fff">${ps.length}</td>
      <td style="color:var(--yellow-fg)">${ea}</td>
      <td style="color:var(--green-fg)">${co}</td>
      <td style="color:${ve > 0 ? 'var(--red-fg)' : 'var(--muted2)'}">${ve}</td>
    </tr>`;
  }).join('');
}

// ── EQUIPE ───────────────────────────────────────────────────
function renderEquipeGrid() {
  const el = document.getElementById('equipe-grid');
  el.innerHTML = equipe.map(m => {
    const count = processos.filter(p => p.responsavel === m.nome).length;
    return `<div class="equipe-card">
      <div class="equipe-avatar">${initials(m.nome)}</div>
      <div>
        <div class="equipe-name">${m.nome}</div>
        <div class="equipe-count">${count} processo${count !== 1 ? 's' : ''}</div>
      </div>
    </div>`;
  }).join('') +
  `<button class="btn-add-equipe" onclick="openModalEquipe()">
    <i class="ti ti-user-plus"></i> Adicionar membro
  </button>`;
}

function openModalEquipe() {
  document.getElementById('eq-nome').value = '';
  document.getElementById('eq-user').value = '';
  document.getElementById('eq-pass').value = '';
  document.getElementById('modal-equipe').classList.add('open');
}

function closeModalEquipe() {
  document.getElementById('modal-equipe').classList.remove('open');
}

async function saveMembro() {
  const nome = document.getElementById('eq-nome').value.trim();
  const user = document.getElementById('eq-user').value.trim().toLowerCase();
  const pass = document.getElementById('eq-pass').value;

  if (!nome || !user || !pass) { alert('Preencha todos os campos.'); return; }

  const { error } = await db.from('equipe').insert({ nome, username: user, senha: pass });
  if (error) { alert('Erro ao salvar: ' + error.message); return; }

  closeModalEquipe();
  await loadEquipe();
  renderEquipeGrid();
}

document.getElementById('modal-equipe').addEventListener('click', function(e) {
  if (e.target === this) closeModalEquipe();
});

// ── MODAL PROCESSO ───────────────────────────────────────────
function openModal(p) {
  editId = p ? p.id : null;
  document.getElementById('modal-title').textContent  = p ? 'Editar processo' : 'Novo processo';
  document.getElementById('f-numero').value           = p?.numero       || '';
  document.getElementById('f-venc').value             = p?.vencimento   || '';
  document.getElementById('f-sistema').value          = p?.sistema      || 'SAJ';
  document.getElementById('f-indiciado').value        = p?.indiciado    || '';
  document.getElementById('f-desc').value             = p?.descricao    || '';
  document.getElementById('f-responsavel').value      = p?.responsavel  || equipe[0]?.nome || '';
  document.getElementById('f-status-modal').value     = p?.status       || 'Não iniciado';
  document.getElementById('modal').classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  editId = null;
}

document.getElementById('modal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

async function saveProcess() {
  const btn = document.getElementById('btn-save');
  btn.disabled = true;
  btn.textContent = 'Salvando…';

  const obj = {
    numero:      document.getElementById('f-numero').value.trim(),
    vencimento:  document.getElementById('f-venc').value   || null,
    sistema:     document.getElementById('f-sistema').value,
    indiciado:   document.getElementById('f-indiciado').value.trim(),
    descricao:   document.getElementById('f-desc').value.trim(),
    responsavel: document.getElementById('f-responsavel').value,
    status:      document.getElementById('f-status-modal').value,
  };

  if (!obj.numero) {
    alert('Informe o número do processo.');
    btn.disabled = false; btn.textContent = 'Salvar processo';
    return;
  }

  let error;
  if (editId) {
    ({ error } = await db.from('processos').update(obj).eq('id', editId));
  } else {
    ({ error } = await db.from('processos').insert(obj));
  }

  btn.disabled = false; btn.textContent = 'Salvar processo';

  if (error) { alert('Erro ao salvar: ' + error.message); return; }

  closeModal();
  await loadProcessos();
}

async function editProcess(id) {
  const p = processos.find(x => x.id === id);
  if (p) openModal(p);
}

async function deleteProcess(id) {
  if (!confirm('Remover este processo?')) return;
  const { error } = await db.from('processos').delete().eq('id', id);
  if (error) { alert('Erro: ' + error.message); return; }
  await loadProcessos();
}
