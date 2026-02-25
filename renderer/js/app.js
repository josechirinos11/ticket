'use strict';
// ═══════════════════════════════════════════════════════════════
//  TICKET FELMAN — SPA Renderer
// ═══════════════════════════════════════════════════════════════

// ── Estado global ──────────────────────────────────────────────
const state = {
  user:      null,
  page:      'login',
  ticketId:  null,
  imageFilename: null,   // imagen seleccionada en formulario nuevo ticket
  filters:   { estado: '', prioridad: '', search: '' },
};

// ── Constantes de dominio ──────────────────────────────────────
const STATUS = {
  abierto:    { label: 'Abierto',     cls: 'badge-blue',   dot: '🔵', icon: '📋' },
  procesando: { label: 'Procesando',  cls: 'badge-orange', dot: '🟠', icon: '⚙️' },
  pausado:    { label: 'Pausado',     cls: 'badge-gray',   dot: '⚪', icon: '⏸️' },
  terminado:  { label: 'Terminado',   cls: 'badge-green',  dot: '🟢', icon: '✅' },
};

const PRIORITY = {
  baja:    { label: 'Baja',    cls: 'badge-green' },
  media:   { label: 'Media',   cls: 'badge-blue' },
  alta:    { label: 'Alta',    cls: 'badge-orange' },
  urgente: { label: 'Urgente', cls: 'badge-red' },
};

const TIPO_REF = {
  fabricacion: 'N° Fabricación',
  presupuesto: 'N° Presupuesto',
  oferta:      'N° Oferta',
};

// ── Utilidades ─────────────────────────────────────────────────
function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
       + ' ' + date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

function statusBadge(estado) {
  const s = STATUS[estado] || STATUS.abierto;
  return `<span class="badge ${s.cls}">${s.dot} ${s.label}</span>`;
}

function priorityBadge(prioridad) {
  const p = PRIORITY[prioridad] || PRIORITY.media;
  return `<span class="badge ${p.cls}">${p.label}</span>`;
}

function avatarInitials(nombre) {
  return (nombre || '?').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function escape(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ── Toast ──────────────────────────────────────────────────────
function toast(msg, type = 'success') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type] || ''}</span> ${escape(msg)}`;
  document.getElementById('toast-container').prepend(t);
  setTimeout(() => t.remove(), 3500);
}

// ── Modal ──────────────────────────────────────────────────────
function openModal(html) {
  document.getElementById('modal-box').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.getElementById('modal-box').innerHTML = '';
}

// ── Navegación ─────────────────────────────────────────────────
function navigate(page, params = {}) {
  state.page = page;
  Object.assign(state, params);
  render();
}

// ══════════════════════════════════════════════════════════════
//  RENDER PRINCIPAL
// ══════════════════════════════════════════════════════════════
function render() {
  const app = document.getElementById('app');
  if (!state.user) {
    app.innerHTML = renderLogin();
    setupLoginEvents();
    return;
  }
  app.innerHTML = renderLayout(getPageContent());
  setupNavEvents();
  setupPageEvents();
}

function getPageContent() {
  switch (state.page) {
    case 'dashboard':    return renderDashboard();
    case 'mis-tickets':  return renderTicketList('mine');
    case 'all-tickets':  return renderTicketList('all');
    case 'nuevo-ticket': return renderNuevoTicket();
    case 'detalle':      return renderDetallePlaceholder();
    case 'usuarios':     return renderUsuarios();
    default:             return renderDashboard();
  }
}

// ══════════════════════════════════════════════════════════════
//  LOGIN
// ══════════════════════════════════════════════════════════════
function renderLogin() {
  return `
  <div class="login-wrapper">
    <div class="login-card">
      <div class="login-brand">
        <div class="logo">🎫</div>
        <h1>Ticket Felman</h1>
        <p>Sistema de gestión de tickets internos</p>
      </div>
      <div id="login-error" class="login-error"></div>
      <div class="form-group">
        <label for="inp-user">Usuario</label>
        <input id="inp-user" class="form-control" type="text" placeholder="Nombre de usuario" autofocus />
      </div>
      <div class="form-group">
        <label for="inp-pass">Contraseña</label>
        <input id="inp-pass" class="form-control" type="password" placeholder="Contraseña" />
      </div>
      <button id="btn-login" class="btn btn-primary w-full" style="justify-content:center;padding:11px;">
        Iniciar sesión
      </button>
    </div>
  </div>`;
}

function setupLoginEvents() {
  const doLogin = async () => {
    const username = document.getElementById('inp-user').value.trim();
    const password = document.getElementById('inp-pass').value;
    const errEl    = document.getElementById('login-error');
    const btn      = document.getElementById('btn-login');

    if (!username || !password) {
      errEl.textContent = 'Ingresa usuario y contraseña';
      errEl.classList.add('show');
      return;
    }
    btn.disabled   = true;
    btn.textContent = 'Verificando...';

    const res = await window.api.login({ username, password });
    if (res.success) {
      state.user = res.user;
      navigate('dashboard');
    } else {
      errEl.textContent = res.message || 'Error al iniciar sesión';
      errEl.classList.add('show');
      btn.disabled    = false;
      btn.textContent = 'Iniciar sesión';
    }
  };

  document.getElementById('btn-login').addEventListener('click', doLogin);
  document.getElementById('inp-pass').addEventListener('keydown', e => {
    if (e.key === 'Enter') doLogin();
  });
  document.getElementById('inp-user').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('inp-pass').focus();
  });
}

// ══════════════════════════════════════════════════════════════
//  LAYOUT CON SIDEBAR
// ══════════════════════════════════════════════════════════════
function renderLayout(content) {
  const u = state.user;
  const isDev = u.rol === 'desarrollador';

  const navItem = (id, icon, label) => {
    const active = state.page === id ? 'active' : '';
    return `<div class="nav-item ${active}" data-page="${id}">
      <span class="icon">${icon}</span> ${label}
    </div>`;
  };

  return `
  <div class="layout">
    <nav class="sidebar">
      <div class="sidebar-brand">
        <h1>🎫 Ticket Felman</h1>
        <p>Sistema de tickets</p>
      </div>
      <div class="sidebar-nav">
        <div class="nav-section">
          <div class="nav-label">Principal</div>
          ${navItem('dashboard',    '📊', 'Dashboard')}
          ${navItem('nuevo-ticket', '➕', 'Nuevo Ticket')}
          ${navItem('mis-tickets',  '📋', 'Mis Tickets')}
        </div>
        ${isDev ? `
        <div class="nav-section">
          <div class="nav-label">Desarrollador</div>
          ${navItem('all-tickets', '🗂️', 'Todos los Tickets')}
          ${navItem('usuarios',    '👥', 'Usuarios')}
        </div>` : ''}
      </div>
      <div class="sidebar-footer">
        <div class="user-chip">
          <div class="user-avatar">${avatarInitials(u.nombre)}</div>
          <div class="user-info">
            <div class="name">${escape(u.nombre)}</div>
            <div class="role">${isDev ? '🔧 Desarrollador' : '👤 Usuario'}</div>
          </div>
        </div>
        <button id="btn-logout" class="btn-logout">🚪 Cerrar sesión</button>
      </div>
    </nav>
    <div class="main-content">
      <div id="page-container">${content}</div>
    </div>
  </div>`;
}

function setupNavEvents() {
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.addEventListener('click', () => {
      state.imageFilename = null;
      navigate(el.dataset.page);
    });
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    state.user = null;
    state.page = 'login';
    state.imageFilename = null;
    render();
  });
}

// ══════════════════════════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════════════════════════
function renderDashboard() {
  return `
  <div class="topbar">
    <h2>📊 Dashboard</h2>
    <div class="topbar-actions">
      <button class="btn btn-primary btn-sm" data-page="nuevo-ticket">➕ Nuevo Ticket</button>
    </div>
  </div>
  <div class="page-body" id="dashboard-body">
    <div class="loading"><div class="spinner"></div> Cargando estadísticas...</div>
  </div>`;
}

async function loadDashboard() {
  const body = document.getElementById('dashboard-body');
  if (!body) return;

  const res = await window.api.getStats();
  if (!res.success) {
    body.innerHTML = `<div class="empty-state"><p>Error al cargar estadísticas: ${escape(res.message)}</p></div>`;
    return;
  }

  const c = res.counts;
  const recientes = res.recientes || [];

  body.innerHTML = `
  <div class="stats-grid">
    <div class="stat-card blue">
      <div class="stat-label">Abiertos</div>
      <div class="stat-value">${c.abierto || 0}</div>
      <div class="stat-sub">Esperando atención</div>
    </div>
    <div class="stat-card orange">
      <div class="stat-label">En Proceso</div>
      <div class="stat-value">${c.procesando || 0}</div>
      <div class="stat-sub">En desarrollo</div>
    </div>
    <div class="stat-card gray">
      <div class="stat-label">Pausados</div>
      <div class="stat-value">${c.pausado || 0}</div>
      <div class="stat-sub">En espera</div>
    </div>
    <div class="stat-card green">
      <div class="stat-label">Terminados</div>
      <div class="stat-value">${c.terminado || 0}</div>
      <div class="stat-sub">Completados</div>
    </div>
    <div class="stat-card" style="border-left-color:#7C3AED">
      <div class="stat-label">Total</div>
      <div class="stat-value">${c.total || 0}</div>
      <div class="stat-sub">Todos los tickets</div>
    </div>
  </div>

  <div class="section-title">🕐 Tickets Recientes</div>
  ${recientes.length === 0
    ? `<div class="empty-state"><div class="empty-icon">🎫</div><h3>No hay tickets</h3><p>Crea el primer ticket usando el botón "Nuevo Ticket"</p></div>`
    : `<div class="tickets-list">${recientes.map(ticketCard).join('')}</div>`
  }`;

  body.querySelectorAll('.ticket-card').forEach(el => {
    el.addEventListener('click', () => navigate('detalle', { ticketId: +el.dataset.id }));
  });
  body.querySelector('[data-page="nuevo-ticket"]')?.addEventListener('click', () => navigate('nuevo-ticket'));
}

// ══════════════════════════════════════════════════════════════
//  LISTA DE TICKETS
// ══════════════════════════════════════════════════════════════
function renderTicketList(mode) {
  const title = mode === 'mine' ? '📋 Mis Tickets' : '🗂️ Todos los Tickets';
  return `
  <div class="topbar">
    <h2>${title}</h2>
    <div class="topbar-actions">
      <button class="btn btn-primary btn-sm" data-page="nuevo-ticket">➕ Nuevo Ticket</button>
    </div>
  </div>
  <div class="page-body">
    <div class="filters-bar">
      <div class="filter-group">
        <label>Estado:</label>
        <select class="select-sm" id="filter-estado">
          <option value="">Todos</option>
          <option value="abierto"    ${state.filters.estado==='abierto'    ?'selected':''}>Abierto</option>
          <option value="procesando" ${state.filters.estado==='procesando' ?'selected':''}>Procesando</option>
          <option value="pausado"    ${state.filters.estado==='pausado'    ?'selected':''}>Pausado</option>
          <option value="terminado"  ${state.filters.estado==='terminado'  ?'selected':''}>Terminado</option>
        </select>
      </div>
      <div class="filter-group">
        <label>Prioridad:</label>
        <select class="select-sm" id="filter-prio">
          <option value="">Todas</option>
          <option value="baja"    ${state.filters.prioridad==='baja'    ?'selected':''}>Baja</option>
          <option value="media"   ${state.filters.prioridad==='media'   ?'selected':''}>Media</option>
          <option value="alta"    ${state.filters.prioridad==='alta'    ?'selected':''}>Alta</option>
          <option value="urgente" ${state.filters.prioridad==='urgente' ?'selected':''}>Urgente</option>
        </select>
      </div>
      <div class="filter-group">
        <input class="input-sm" id="filter-search" type="text" placeholder="🔍 Buscar..." value="${escape(state.filters.search)}" />
      </div>
      <button class="btn btn-outline btn-sm" id="btn-filter-clear">Limpiar</button>
    </div>
    <div id="tickets-list-body">
      <div class="loading"><div class="spinner"></div> Cargando tickets...</div>
    </div>
  </div>`;
}

async function loadTicketList(mode) {
  const body = document.getElementById('tickets-list-body');
  if (!body) return;

  const res = mode === 'mine'
    ? await window.api.getMyTickets(state.user.id)
    : await window.api.getTickets(state.filters);

  if (!res.success) {
    body.innerHTML = `<div class="empty-state"><p>Error: ${escape(res.message)}</p></div>`;
    return;
  }

  let tickets = res.tickets || [];

  // Filtro cliente-side para "mis tickets"
  if (mode === 'mine' && state.filters.estado) {
    tickets = tickets.filter(t => t.estado === state.filters.estado);
  }
  if (mode === 'mine' && state.filters.prioridad) {
    tickets = tickets.filter(t => t.prioridad === state.filters.prioridad);
  }
  if (mode === 'mine' && state.filters.search) {
    const q = state.filters.search.toLowerCase();
    tickets = tickets.filter(t =>
      t.titulo.toLowerCase().includes(q) ||
      (t.numero_referencia || '').toLowerCase().includes(q)
    );
  }

  body.innerHTML = tickets.length === 0
    ? `<div class="empty-state">
        <div class="empty-icon">🎫</div>
        <h3>No hay tickets</h3>
        <p>No se encontraron tickets con los filtros actuales</p>
      </div>`
    : `<div class="tickets-list">${tickets.map(ticketCard).join('')}</div>`;

  body.querySelectorAll('.ticket-card').forEach(el => {
    el.addEventListener('click', () => navigate('detalle', { ticketId: +el.dataset.id }));
  });
}

function ticketCard(t) {
  return `
  <div class="ticket-card ${t.estado}" data-id="${t.id}">
    <div>
      <div class="ticket-title">${escape(t.titulo)}</div>
      <div class="ticket-meta">
        ${statusBadge(t.estado)}
        ${priorityBadge(t.prioridad)}
        <span class="sep">·</span>
        <span>${TIPO_REF[t.tipo_referencia] || ''}: <strong>${escape(t.numero_referencia || '—')}</strong></span>
        <span class="sep">·</span>
        <span>👤 ${escape(t.usuario_nombre || '—')}</span>
        ${t.desarrollador_nombre ? `<span class="sep">·</span><span>🔧 ${escape(t.desarrollador_nombre)}</span>` : ''}
      </div>
    </div>
    <div class="ticket-right">
      <span class="ticket-id">#${t.id}</span>
      <span class="text-muted text-sm">${formatDate(t.created_at)}</span>
    </div>
  </div>`;
}

function setupFilterEvents(mode) {
  const aplicar = () => {
    state.filters.estado    = document.getElementById('filter-estado')?.value || '';
    state.filters.prioridad = document.getElementById('filter-prio')?.value   || '';
    state.filters.search    = document.getElementById('filter-search')?.value || '';
    loadTicketList(mode);
  };

  document.getElementById('filter-estado')?.addEventListener('change', aplicar);
  document.getElementById('filter-prio')?.addEventListener('change', aplicar);

  let searchTimer;
  document.getElementById('filter-search')?.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(aplicar, 350);
  });

  document.getElementById('btn-filter-clear')?.addEventListener('click', () => {
    state.filters = { estado: '', prioridad: '', search: '' };
    navigate(state.page);
  });

  document.querySelector('[data-page="nuevo-ticket"]')?.addEventListener('click', () => navigate('nuevo-ticket'));
}

// ══════════════════════════════════════════════════════════════
//  NUEVO TICKET
// ══════════════════════════════════════════════════════════════
function renderNuevoTicket() {
  return `
  <div class="topbar">
    <h2>➕ Nuevo Ticket</h2>
  </div>
  <div class="page-body">
    <div class="form-card">
      <div class="form-group">
        <label for="nt-titulo">Título <span style="color:var(--danger)">*</span></label>
        <input id="nt-titulo" class="form-control" type="text" placeholder="Describe brevemente el problema o solicitud" maxlength="200" />
      </div>

      <div class="form-group">
        <label for="nt-desc">Descripción <span style="color:var(--danger)">*</span></label>
        <textarea id="nt-desc" class="form-control" rows="5" placeholder="Explica el problema con el mayor detalle posible..."></textarea>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label>Tipo de referencia <span style="color:var(--danger)">*</span></label>
          <div class="radio-group" id="nt-tipo-grupo">
            <label class="radio-option">
              <input type="radio" name="tipo_ref" value="fabricacion" checked />
              🏭 N° Fabricación
            </label>
            <label class="radio-option">
              <input type="radio" name="tipo_ref" value="presupuesto" />
              📄 N° Presupuesto
            </label>
            <label class="radio-option">
              <input type="radio" name="tipo_ref" value="oferta" />
              💼 N° Oferta
            </label>
          </div>
        </div>
        <div class="form-group">
          <label for="nt-ref">Número de referencia <span style="color:var(--danger)">*</span></label>
          <input id="nt-ref" class="form-control" type="text" placeholder="Ej: FAB-2026-001" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="nt-prio">Prioridad</label>
          <select id="nt-prio" class="form-control">
            <option value="baja">🟢 Baja</option>
            <option value="media" selected>🔵 Media</option>
            <option value="alta">🟠 Alta</option>
            <option value="urgente">🔴 Urgente</option>
          </select>
        </div>
        <div class="form-group">
          <label>Imagen de referencia (opcional)</label>
          <div id="img-upload-area" class="img-upload-area" title="Clic para seleccionar imagen">
            <div class="upload-icon">🖼️</div>
            <p>Clic para seleccionar imagen</p>
            <p class="text-sm text-muted">JPG, PNG, GIF, BMP, WEBP</p>
          </div>
          <div id="img-preview-container" style="display:none;margin-top:10px;">
            <div class="img-preview-wrap">
              <img id="img-preview" class="img-preview" src="" alt="Preview" />
              <button id="img-remove" class="img-remove" title="Quitar imagen">✕</button>
            </div>
            <div class="text-sm text-muted mt-4" id="img-name"></div>
          </div>
        </div>
      </div>

      <div id="nt-errors" style="color:var(--danger);font-size:13px;margin-bottom:12px;display:none;"></div>

      <div style="display:flex;gap:10px;justify-content:flex-end;">
        <button class="btn btn-outline" id="btn-cancel-nt">Cancelar</button>
        <button class="btn btn-primary" id="btn-submit-nt">🎫 Crear Ticket</button>
      </div>
    </div>
  </div>`;
}

function setupNuevoTicketEvents() {
  // Imagen
  document.getElementById('img-upload-area').addEventListener('click', async () => {
    const res = await window.api.selectImage();
    if (!res.success) return;
    state.imageFilename = res.filename;

    const imgRes = await window.api.getImage(res.filename);
    if (imgRes.success) {
      document.getElementById('img-preview').src = imgRes.base64;
      document.getElementById('img-name').textContent = res.filename;
      document.getElementById('img-preview-container').style.display = 'block';
      document.getElementById('img-upload-area').style.display = 'none';
    }
  });

  document.getElementById('img-remove')?.addEventListener('click', () => {
    state.imageFilename = null;
    document.getElementById('img-preview-container').style.display = 'none';
    document.getElementById('img-upload-area').style.display = '';
  });

  // Cancelar
  document.getElementById('btn-cancel-nt').addEventListener('click', () => navigate('mis-tickets'));

  // Enviar
  document.getElementById('btn-submit-nt').addEventListener('click', async () => {
    const titulo = document.getElementById('nt-titulo').value.trim();
    const desc   = document.getElementById('nt-desc').value.trim();
    const ref    = document.getElementById('nt-ref').value.trim();
    const prio   = document.getElementById('nt-prio').value;
    const tipo   = document.querySelector('input[name="tipo_ref"]:checked')?.value || 'fabricacion';
    const errEl  = document.getElementById('nt-errors');
    const btn    = document.getElementById('btn-submit-nt');

    const errors = [];
    if (!titulo) errors.push('El título es obligatorio');
    if (!desc)   errors.push('La descripción es obligatoria');
    if (!ref)    errors.push('El número de referencia es obligatorio');

    if (errors.length) {
      errEl.innerHTML = errors.map(e => `• ${e}`).join('<br>');
      errEl.style.display = 'block';
      return;
    }

    errEl.style.display = 'none';
    btn.disabled    = true;
    btn.textContent = 'Guardando...';

    const res = await window.api.createTicket({
      titulo,
      descripcion:       desc,
      numero_referencia: ref,
      tipo_referencia:   tipo,
      prioridad:         prio,
      imagen_path:       state.imageFilename || null,
      usuario_id:        state.user.id,
    });

    if (res.success) {
      state.imageFilename = null;
      toast('Ticket creado correctamente ✅');
      navigate('detalle', { ticketId: res.ticketId });
    } else {
      toast(res.message || 'Error al crear el ticket', 'error');
      btn.disabled    = false;
      btn.textContent = '🎫 Crear Ticket';
    }
  });
}

// ══════════════════════════════════════════════════════════════
//  DETALLE DE TICKET
// ══════════════════════════════════════════════════════════════
function renderDetallePlaceholder() {
  return `
  <div class="topbar">
    <h2>📄 Detalle del Ticket</h2>
    <div class="topbar-actions">
      <button class="btn btn-outline btn-sm" id="btn-back-detail">← Volver</button>
    </div>
  </div>
  <div class="page-body" id="detalle-body">
    <div class="loading"><div class="spinner"></div> Cargando ticket...</div>
  </div>`;
}

async function loadDetalle(ticketId) {
  const body = document.getElementById('detalle-body');
  if (!body) return;

  const res = await window.api.getTicketDetail(ticketId);
  if (!res.success) {
    body.innerHTML = `<div class="empty-state"><p>Error: ${escape(res.message)}</p></div>`;
    return;
  }

  const t = res.ticket;
  const h = res.historial || [];
  const isDev = state.user.rol === 'desarrollador';

  // Imagen
  let imgHtml = '';
  if (t.imagen_path) {
    const imgRes = await window.api.getImage(t.imagen_path);
    if (imgRes.success) {
      imgHtml = `
      <div class="detail-section">
        <h4>📎 Imagen de referencia</h4>
        <img src="${imgRes.base64}" class="detail-img" id="zoom-img" alt="Referencia" title="Clic para ampliar" />
      </div>`;
    }
  }

  // Historial
  const histHtml = h.length === 0
    ? '<div class="text-muted text-sm">Sin actividad registrada</div>'
    : h.map(item => {
        let dot = 'creacion', icon = '📋', textoTop = '';
        if (item.tipo === 'creacion') {
          textoTop = `Ticket creado`;
        } else if (item.tipo === 'cambio_estado') {
          dot  = 'estado'; icon = '🔄';
          const ant = STATUS[item.estado_anterior]?.label || item.estado_anterior;
          const nue = STATUS[item.estado_nuevo]?.label    || item.estado_nuevo;
          textoTop = `<div class="estado-arrow">${statusBadge(item.estado_anterior)} → ${statusBadge(item.estado_nuevo)}</div>`;
        } else if (item.tipo === 'feedback') {
          dot = 'feedback'; icon = '💬';
          textoTop = 'Comentario del desarrollador';
        }

        const body = item.mensaje
          ? `<div class="timeline-body">${escape(item.mensaje)}</div>`
          : '';

        return `
        <div class="timeline-item">
          <div class="timeline-dot ${dot}">${icon}</div>
          <div class="timeline-content">
            <div class="timeline-header">
              <span class="timeline-who">${escape(item.usuario_nombre || '—')}</span>
              <span class="badge ${item.usuario_rol === 'desarrollador' ? 'badge-blue' : 'badge-gray'}" style="font-size:10px">
                ${item.usuario_rol === 'desarrollador' ? '🔧 Dev' : '👤 Usuario'}
              </span>
              <span class="timeline-when">${formatDate(item.created_at)}</span>
            </div>
            <div>${textoTop}</div>
            ${body}
          </div>
        </div>`;
      }).join('');

  // Panel desarrollador
  const devHtml = isDev && t.estado !== 'terminado' ? `
  <div class="dev-panel" id="dev-panel">
    <h4>🔧 Panel Desarrollador</h4>
    <div class="status-buttons">
      ${['abierto','procesando','pausado','terminado'].map(s => `
        <button class="status-btn ${s} ${t.estado === s ? 'active' : ''}" data-status="${s}">
          ${STATUS[s].dot} ${STATUS[s].label}
        </button>`).join('')}
    </div>
    <div class="form-group">
      <label for="dev-feedback">Feedback / Respuesta</label>
      <textarea id="dev-feedback" class="form-control" rows="3"
        placeholder="Describe qué se hizo o el motivo del cambio de estado..."></textarea>
    </div>
    <div style="display:flex;gap:10px;justify-content:flex-end;">
      <button class="btn btn-primary btn-sm" id="btn-apply-status">Aplicar cambio</button>
    </div>
  </div>
  <div class="info-card" id="add-comment-card">
    <h4>💬 Agregar Comentario</h4>
    <div class="form-group">
      <textarea id="comment-text" class="form-control" rows="2" placeholder="Escribe un comentario..."></textarea>
    </div>
    <button class="btn btn-outline btn-sm" id="btn-add-comment">Enviar comentario</button>
  </div>` : (isDev && t.estado === 'terminado' ? `
  <div class="info-card" id="add-comment-card">
    <h4>💬 Agregar Comentario</h4>
    <div class="form-group">
      <textarea id="comment-text" class="form-control" rows="2" placeholder="Escribe un comentario..."></textarea>
    </div>
    <button class="btn btn-outline btn-sm" id="btn-add-comment">Enviar comentario</button>
  </div>` : '');

  body.innerHTML = `
  <div class="detail-grid">
    <div>
      <div class="detail-card">
        <div class="detail-header">
          <div class="detail-title">${escape(t.titulo)}</div>
          <span class="ticket-id">#${t.id}</span>
        </div>
        <div class="detail-badges">
          ${statusBadge(t.estado)}
          ${priorityBadge(t.prioridad)}
          <span class="chip">📎 ${TIPO_REF[t.tipo_referencia] || t.tipo_referencia}: ${escape(t.numero_referencia || '—')}</span>
        </div>
        <div class="detail-section">
          <h4>📝 Descripción</h4>
          <div class="detail-description">${escape(t.descripcion)}</div>
        </div>
        ${imgHtml}
      </div>

      <div class="detail-card" style="margin-top:16px;">
        <div class="section-title">📅 Historial de actividad</div>
        <div class="timeline">${histHtml}</div>
      </div>
    </div>

    <div class="side-panel">
      <div class="info-card">
        <h4>ℹ️ Información</h4>
        <div class="info-row">
          <span class="info-key">Estado</span>
          <span class="info-val">${statusBadge(t.estado)}</span>
        </div>
        <div class="info-row">
          <span class="info-key">Prioridad</span>
          <span class="info-val">${priorityBadge(t.prioridad)}</span>
        </div>
        <div class="info-row">
          <span class="info-key">Creado por</span>
          <span class="info-val">${escape(t.usuario_nombre)}</span>
        </div>
        <div class="info-row">
          <span class="info-key">Asignado a</span>
          <span class="info-val">${escape(t.desarrollador_nombre || '—')}</span>
        </div>
        <div class="info-row">
          <span class="info-key">Referencia</span>
          <span class="info-val">${TIPO_REF[t.tipo_referencia]}</span>
        </div>
        <div class="info-row">
          <span class="info-key">N° Referencia</span>
          <span class="info-val">${escape(t.numero_referencia || '—')}</span>
        </div>
        <div class="info-row">
          <span class="info-key">Creado</span>
          <span class="info-val">${formatDate(t.created_at)}</span>
        </div>
        <div class="info-row">
          <span class="info-key">Actualizado</span>
          <span class="info-val">${formatDate(t.updated_at)}</span>
        </div>
      </div>
      ${devHtml}
    </div>
  </div>`;

  // Eventos zoom imagen
  document.getElementById('zoom-img')?.addEventListener('click', () => {
    const src = document.getElementById('zoom-img').src;
    const ov  = document.createElement('div');
    ov.className = 'img-zoom-overlay';
    ov.innerHTML = `<img src="${src}" alt="Imagen ampliada" />`;
    ov.addEventListener('click', () => ov.remove());
    document.body.appendChild(ov);
  });

  // Eventos panel desarrollador
  let selectedStatus = t.estado;
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.status-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedStatus = btn.dataset.status;
    });
  });

  document.getElementById('btn-apply-status')?.addEventListener('click', async () => {
    const feedback = document.getElementById('dev-feedback').value.trim();
    const btn      = document.getElementById('btn-apply-status');

    if (selectedStatus === t.estado) {
      toast('Selecciona un estado diferente al actual', 'warning');
      return;
    }

    btn.disabled    = true;
    btn.textContent = 'Guardando...';

    const res = await window.api.updateTicketStatus({
      ticket_id:    t.id,
      nuevo_estado: selectedStatus,
      usuario_id:   state.user.id,
      feedback:     feedback || null,
    });

    if (res.success) {
      toast(`Estado cambiado a "${STATUS[selectedStatus].label}"`);
      navigate('detalle', { ticketId: t.id });
    } else {
      toast(res.message || 'Error al actualizar estado', 'error');
      btn.disabled    = false;
      btn.textContent = 'Aplicar cambio';
    }
  });

  document.getElementById('btn-add-comment')?.addEventListener('click', async () => {
    const msg = document.getElementById('comment-text').value.trim();
    if (!msg) { toast('Escribe un comentario', 'warning'); return; }

    const res = await window.api.addFeedback({ ticket_id: t.id, usuario_id: state.user.id, mensaje: msg });
    if (res.success) {
      toast('Comentario agregado');
      navigate('detalle', { ticketId: t.id });
    } else {
      toast(res.message || 'Error', 'error');
    }
  });

  // Volver
  document.getElementById('btn-back-detail')?.addEventListener('click', () => {
    navigate(state.user.rol === 'desarrollador' ? 'all-tickets' : 'mis-tickets');
  });
}

// ══════════════════════════════════════════════════════════════
//  USUARIOS (solo desarrollador)
// ══════════════════════════════════════════════════════════════
function renderUsuarios() {
  return `
  <div class="topbar">
    <h2>👥 Gestión de Usuarios</h2>
    <div class="topbar-actions">
      <button class="btn btn-primary btn-sm" id="btn-nuevo-usuario">➕ Nuevo Usuario</button>
    </div>
  </div>
  <div class="page-body" id="usuarios-body">
    <div class="loading"><div class="spinner"></div> Cargando usuarios...</div>
  </div>`;
}

async function loadUsuarios() {
  const body = document.getElementById('usuarios-body');
  if (!body) return;

  const res = await window.api.getUsers();
  if (!res.success) {
    body.innerHTML = `<div class="empty-state"><p>Error: ${escape(res.message)}</p></div>`;
    return;
  }

  const users = res.users || [];

  body.innerHTML = `
  <div class="users-table-wrap">
    <table>
      <thead>
        <tr>
          <th>#</th><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Estado</th><th>Creado</th><th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${users.map(u => `
        <tr>
          <td>${u.id}</td>
          <td><strong>${escape(u.nombre)}</strong></td>
          <td><code>${escape(u.username)}</code></td>
          <td>${u.rol === 'desarrollador'
              ? `<span class="badge badge-blue">🔧 Desarrollador</span>`
              : `<span class="badge badge-gray">👤 Usuario</span>`}
          </td>
          <td>${u.activo
              ? `<span class="badge badge-green">Activo</span>`
              : `<span class="badge badge-red">Inactivo</span>`}
          </td>
          <td class="text-muted text-sm">${formatDate(u.created_at)}</td>
          <td>
            <button class="btn btn-outline btn-sm btn-edit-user"
              data-id="${u.id}"
              data-nombre="${escape(u.nombre)}"
              data-username="${escape(u.username)}"
              data-rol="${u.rol}"
              data-activo="${u.activo}">✏️ Editar</button>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;

  // Botón nuevo usuario
  document.getElementById('btn-nuevo-usuario')?.addEventListener('click', () => {
    openModal(`
    <div class="modal-title">➕ Nuevo Usuario</div>
    <div class="form-group">
      <label>Nombre completo</label>
      <input id="nu-nombre" class="form-control" type="text" placeholder="Nombre y apellido" />
    </div>
    <div class="form-group">
      <label>Nombre de usuario</label>
      <input id="nu-username" class="form-control" type="text" placeholder="usuario123" />
    </div>
    <div class="form-group">
      <label>Contraseña</label>
      <input id="nu-pass" class="form-control" type="password" placeholder="Mínimo 6 caracteres" />
    </div>
    <div class="form-group">
      <label>Rol</label>
      <select id="nu-rol" class="form-control">
        <option value="usuario">👤 Usuario</option>
        <option value="desarrollador">🔧 Desarrollador</option>
      </select>
    </div>
    <div id="nu-error" style="color:var(--danger);font-size:12px;display:none;"></div>
    <div class="modal-footer">
      <button class="btn btn-outline" id="nu-cancel">Cancelar</button>
      <button class="btn btn-primary" id="nu-submit">Crear Usuario</button>
    </div>`);

    document.getElementById('nu-cancel').addEventListener('click', closeModal);
    document.getElementById('nu-submit').addEventListener('click', async () => {
      const nombre   = document.getElementById('nu-nombre').value.trim();
      const username = document.getElementById('nu-username').value.trim();
      const pass     = document.getElementById('nu-pass').value;
      const rol      = document.getElementById('nu-rol').value;
      const errEl    = document.getElementById('nu-error');
      const btn      = document.getElementById('nu-submit');

      if (!nombre || !username || !pass) {
        errEl.textContent = 'Todos los campos son obligatorios';
        errEl.style.display = 'block';
        return;
      }
      if (pass.length < 6) {
        errEl.textContent = 'La contraseña debe tener al menos 6 caracteres';
        errEl.style.display = 'block';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Guardando...';
      const res = await window.api.createUser({ nombre, username, password: pass, rol });
      if (res.success) {
        toast('Usuario creado correctamente');
        closeModal();
        loadUsuarios();
      } else {
        errEl.textContent = res.message || 'Error al crear usuario';
        errEl.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Crear Usuario';
      }
    });
  });

  // Botones editar
  body.querySelectorAll('.btn-edit-user').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = btn.dataset;
      openModal(`
      <div class="modal-title">✏️ Editar Usuario</div>
      <div class="form-group">
        <label>Nombre completo</label>
        <input id="eu-nombre" class="form-control" type="text" value="${escape(d.nombre)}" />
      </div>
      <div class="form-group">
        <label>Rol</label>
        <select id="eu-rol" class="form-control">
          <option value="usuario"       ${d.rol === 'usuario'       ? 'selected' : ''}>👤 Usuario</option>
          <option value="desarrollador" ${d.rol === 'desarrollador' ? 'selected' : ''}>🔧 Desarrollador</option>
        </select>
      </div>
      <div class="form-group">
        <label>Estado</label>
        <select id="eu-activo" class="form-control">
          <option value="1" ${d.activo === '1' ? 'selected' : ''}>✅ Activo</option>
          <option value="0" ${d.activo === '0' ? 'selected' : ''}>❌ Inactivo</option>
        </select>
      </div>
      <div class="form-group">
        <label>Nueva contraseña <span class="text-muted text-sm">(dejar vacío para no cambiar)</span></label>
        <input id="eu-pass" class="form-control" type="password" placeholder="Nueva contraseña..." />
      </div>
      <div id="eu-error" style="color:var(--danger);font-size:12px;display:none;"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" id="eu-cancel">Cancelar</button>
        <button class="btn btn-primary" id="eu-submit">Guardar Cambios</button>
      </div>`);

      document.getElementById('eu-cancel').addEventListener('click', closeModal);
      document.getElementById('eu-submit').addEventListener('click', async () => {
        const nombre = document.getElementById('eu-nombre').value.trim();
        const rol    = document.getElementById('eu-rol').value;
        const activo = parseInt(document.getElementById('eu-activo').value);
        const pass   = document.getElementById('eu-pass').value;
        const errEl  = document.getElementById('eu-error');
        const submitBtn = document.getElementById('eu-submit');

        if (!nombre) {
          errEl.textContent = 'El nombre es obligatorio';
          errEl.style.display = 'block';
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Guardando...';

        const res = await window.api.updateUser({
          id: +d.id, nombre, rol, activo, password: pass || null
        });

        if (res.success) {
          toast('Usuario actualizado');
          closeModal();
          loadUsuarios();
        } else {
          errEl.textContent = res.message || 'Error al actualizar';
          errEl.style.display = 'block';
          submitBtn.disabled = false;
          submitBtn.textContent = 'Guardar Cambios';
        }
      });
    });
  });
}

// ══════════════════════════════════════════════════════════════
//  SETUP DE EVENTOS POR PÁGINA
// ══════════════════════════════════════════════════════════════
function setupPageEvents() {
  // Botón volver en topbar (detalle)
  document.getElementById('btn-back-detail')?.addEventListener('click', () => {
    navigate(state.user.rol === 'desarrollador' ? 'all-tickets' : 'mis-tickets');
  });

  // Botón nuevo ticket en topbar
  document.querySelector('[data-page="nuevo-ticket"]')?.addEventListener('click', () => navigate('nuevo-ticket'));

  // Cargar datos según la página
  switch (state.page) {
    case 'dashboard':
      loadDashboard();
      break;
    case 'mis-tickets':
      loadTicketList('mine');
      setupFilterEvents('mine');
      break;
    case 'all-tickets':
      loadTicketList('all');
      setupFilterEvents('all');
      break;
    case 'nuevo-ticket':
      setupNuevoTicketEvents();
      break;
    case 'detalle':
      loadDetalle(state.ticketId);
      break;
    case 'usuarios':
      loadUsuarios();
      break;
  }
}

// ── Cerrar modal al clicar fuera ──────────────────────────────
document.getElementById('modal-overlay')?.addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

// ── Init ───────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  render();
});
