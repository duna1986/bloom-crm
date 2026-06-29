
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const KEY = "bloom_crm_practicas_v8_persistente";
const DEFAULT_SUPABASE_URL = "https://wmvalzkkoivfwhhwhplw.supabase.co";
const DEFAULT_SUPABASE_ANON = "sb_publishable_fH2h9fGmXxTT5b9LMCfeQg_80RawgWH";

const uid = () => crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);

const seed = {
  empresas: [],
  seguimientos: [],
  tareas: [],
  alumnos: [],
  convenios: [],
  documentos: [],
  contactos: [],
  historial: [],
  usuarios: [],
  weekStart: new Date().toISOString().slice(0,10),
  selected: null,
  calendarMonth: new Date().toISOString().slice(0,7),
  night: false,
  weekStart: new Date().toISOString().slice(0,10),
  supabase: { url: DEFAULT_SUPABASE_URL, anon: DEFAULT_SUPABASE_ANON }
};

let state = loadState();
let editingCompanyId = null;
let editingTaskId = null;
let editingFollowId = null;
let editingAgreementId = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved) return structuredClone(seed);
    return {
      ...structuredClone(seed),
      ...saved,
      empresas: saved.empresas || [],
      seguimientos: saved.seguimientos || [],
      tareas: saved.tareas || [],
      alumnos: saved.alumnos || [],
      convenios: saved.convenios || [],
      documentos: saved.documentos || [],
      contactos: saved.contactos || [],
      historial: saved.historial || [],
      usuarios: saved.usuarios || [],
      weekStart: saved.weekStart || new Date().toISOString().slice(0,10),
      calendarMonth: saved.calendarMonth || new Date().toISOString().slice(0,7),
      weekStart: saved.weekStart || new Date().toISOString().slice(0,10),
      supabase: saved.supabase || { url: DEFAULT_SUPABASE_URL, anon: DEFAULT_SUPABASE_ANON },
    };
  } catch {
    return structuredClone(seed);
  }
}

function saveState() {
  const status = $("#saveStatus");
  try {
    if (status) {
      status.textContent = "Guardando...";
      status.className = "save-status saving";
    }
    localStorage.setItem(KEY, JSON.stringify(state));
    if (status) {
      status.textContent = "Guardado local";
      status.className = "save-status saved";
    }
  } catch (error) {
    console.error(error);
    if (status) {
      status.textContent = "Espacio insuficiente";
      status.className = "save-status error";
    }
    toast("No se pudo guardar. Exporta una copia y reduce documentos pesados.");
  }
}

function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2200);
}

function showView(id) {
  $$(".view").forEach((view) => view.classList.remove("active"));
  $("#" + id)?.classList.add("active");
  $$("[data-view]").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === id));
  $("#viewTitle").textContent = document.querySelector(`[data-view="${id}"]`)?.textContent.trim() || id;
  $("#sidebar")?.classList.remove("open");
  render();
}

function render() {
  document.body.classList.toggle("night", !!state.night);
  populateCompanySelects();
  renderSectors();
  renderStats();
  renderDashboard();
  renderCompanies();
  renderFollow();
  renderTasks();
  renderStudents();
  renderAgreements();
  renderKanban();
  renderCalendar();
  renderReports();
  renderDocuments();
  renderDocumentOwnerSelect();
  renderContacts();
  renderEmailContacts();
  renderHistory();
  renderCompany360();
  renderStudentPipeline();
  renderWeekAgenda();
    renderTopAlerts();
  renderCompany360();
  renderWeekAgenda();
  renderSidebar();
  saveState();
}

function populateCompanySelects() {
  const companyOptions = state.empresas.length
    ? state.empresas.map((e) => `<option>${escapeHtml(e.nombre_empresa)}</option>`).join("")
    : `<option value="">Sin empresas todavía</option>`;

  ["followCompany", "studentCompany", "agreementCompany", "taskCompany", "editTaskCompany", "editFollowCompany", "editAgreementCompany","contactCompany","contactCompanyFilter","emailCompany"].forEach((id) => {
    const el = $("#" + id);
    if (el) el.innerHTML = companyOptions;
  });

  const filter = $("#followCompanyFilter");
  if (filter) {
    const current = filter.value || "Todos";
    filter.innerHTML = `<option value="Todos">Todas las empresas</option>` + companyOptions;
    filter.value = [...filter.options].some((o) => o.value === current) ? current : "Todos";
  }
}

function renderSectors() {
  const counts = {};
  state.empresas.forEach((e) => counts[e.sector || "Sin sector"] = (counts[e.sector || "Sin sector"] || 0) + 1);
  const chips = $("#sectorChips");
  if (chips) chips.innerHTML = Object.entries(counts).slice(0, 5).map(([s, c]) => `<span>${escapeHtml(s)} · ${c}</span>`).join("") || `<span>Base limpia</span>`;

  const sectorFilter = $("#sectorFilter");
  if (sectorFilter) {
    const current = sectorFilter.value || "Todos";
    sectorFilter.innerHTML = `<option>Todos</option>` + Object.keys(counts).map((s) => `<option>${escapeHtml(s)}</option>`).join("");
    sectorFilter.value = [...sectorFilter.options].some((o) => o.value === current) ? current : "Todos";
  }
}

function renderStats() {
  const contactadas = state.empresas.filter((x) => ["contactada", "interesada", "convenio", "activa"].includes(x.estado_crm)).length;
  const convenios = state.empresas.filter((x) => ["convenio", "activa"].includes(x.estado_crm)).length + state.convenios.length;
  const pendientes = state.empresas.filter((x) => ["nueva", "contactar"].includes(x.estado_crm)).length;
  const asignados = state.alumnos.filter((a) => a.empresa_asignada).length;
  const activas = state.alumnos.filter((a) => a.estado === "prácticas").length;
  const alertas = state.seguimientos.filter((s) => s.fecha_proxima_accion).length;
  const tareasPend = state.tareas.filter((t) => t.estado !== "hecha").length;

  const stats = [
    ["Empresas totales", state.empresas.length, "empresas"],
    ["Contactadas", contactadas, "empresas"],
    ["Con convenio", convenios, "convenios"],
    ["Documentos", countDocuments(), "documentos"],
    ["Contactos", state.contactos.length, "contactos"],
    ["Pendientes", pendientes, "empresas"],
    ["Alumnos asignados", asignados, "alumnos"],
    ["Prácticas activas", activas, "alumnos"],
    ["Alertas", alertas, "calendario"],
    ["Tareas abiertas", tareasPend, "tareas"],
  ];

  if ($("#dashboard")?.classList.contains("active")) { const statsEl=$("#stats"); if(statsEl){ if(!$("#notifInsert")) statsEl.insertAdjacentHTML("afterend", `<div id="notifInsert">${renderNotifications()}</div>`); else $("#notifInsert").innerHTML=renderNotifications(); }}
  $("#stats").innerHTML = stats.map((s) =>
    `<article class="card stat" onclick="showView('${s[2]}')"><small>${s[0]}</small><b>${s[1]}</b><p class="kpi-note">Abrir ${s[2]}</p></article>`
  ).join("");
  $("#emptyNote").style.display = state.empresas.length ? "none" : "block";
}

function renderSidebar() {
  const pending = state.empresas.filter((e) => ["nueva", "contactar"].includes(e.estado_crm)).length;
  if ($("#sidebarPending")) $("#sidebarPending").textContent = pending;
}


function intelligentReminders() {
  return state.empresas
    .filter(e => daysSince(lastContactDate(e.nombre_empresa)) >= 10)
    .slice(0, 4)
    .map(e => `<article class="item"><b>Recordatorio inteligente</b><p>Hace ${daysSince(lastContactDate(e.nombre_empresa)) === Infinity ? "más de 10" : daysSince(lastContactDate(e.nombre_empresa))} días que no contactas con ${escapeHtml(e.nombre_empresa)}.</p></article>`);
}


function renderDashboard() {
  const smartAlerts = intelligentReminders();
  $("#priorityCompanies").innerHTML = state.empresas
    .filter((e) => e.prioridad === "alta" && ["nueva", "contactar"].includes(e.estado_crm))
    .slice(0, 5)
    .map((e) => `<article class="item"><b>${escapeHtml(e.nombre_empresa)}</b><p>${escapeHtml(e.sector)} · ${e.estado_crm}</p></article>`)
    .join("") || `<article class="item"><b>Sin empresas prioritarias</b><p>Añade empresas y marca prioridad alta para verlas aquí.</p></article>`;

  const followAlerts = [...state.seguimientos]
    .filter((s) => s.fecha_proxima_accion)
    .sort((a, b) => a.fecha_proxima_accion.localeCompare(b.fecha_proxima_accion))
    .slice(0, 5)
    .map((s) => `<article class="item"><b>${escapeHtml(s.empresa)}</b><p>${escapeHtml(s.proxima_accion || "Sin acción")} · ${s.fecha_proxima_accion}</p></article>`);

  $("#alertsList").innerHTML = smartAlerts.concat(followAlerts).join("") || `<article class="item"><b>Sin alertas</b><p>Cuando añadas seguimientos aparecerán aquí.</p></article>`;
}


/* Empresas */
function filteredCompanies() {
  const q = ($("#globalSearch")?.value || "").toLowerCase();
  const sector = $("#sectorFilter")?.value || "Todos";
  const status = $("#statusFilter")?.value || "Todos";
  const prio = $("#priorityFilter")?.value || "Todos";
  return state.empresas.filter((e) => {
    const text = Object.values(e).join(" ").toLowerCase();
    return (sector === "Todos" || (e.sector || "Sin sector") === sector) &&
      (status === "Todos" || e.estado_crm === status) &&
      (prio === "Todos" || e.prioridad === prio) &&
      (!q || text.includes(q));
  });
}

function renderCompanies() {
  const table = $("#companyTable");
  if (!table) return;
  const rows = filteredCompanies();
  table.innerHTML = rows.map((e) => `<tr onclick="selectCompany('${e.id}')">
    <td>${escapeHtml(e.nombre_empresa)}</td>
    <td>${escapeHtml(e.sector || "")}</td>
    <td>${escapeHtml(e.ciudad || "")}</td>
    <td>${escapeHtml(e.acepta_practicas || "por confirmar")}</td>
    <td><span class="badge status-${e.estado_crm}">${e.estado_crm}</span></td>
    <td><span class="badge prio-${e.prioridad}">${e.prioridad}</span></td>
    <td>${escapeHtml(e.ciclos_recomendados || "")}</td>
    <td>${Number(e.plazas_disponibles || 0)}</td>
    <td class="actions"><button onclick="event.stopPropagation();editCompany('${e.id}')">Editar</button></td>
  </tr>`).join("") || `<tr><td colspan="9">No hay empresas. Pulsa “Nueva empresa”.</td></tr>`;

  const selected = state.empresas.find((e) => e.id === state.selected) || state.empresas[0];
  const detail = $("#companyDetail");
  const timeline = $("#companyTimeline");
  if (!selected) {
    if (detail) detail.innerHTML = `<p class="eyebrow">Detalle empresa</p><h3>Sin empresa seleccionada</h3><p class="disabled-note">Añade una empresa para ver su ficha.</p>`;
    if (timeline) timeline.innerHTML = `<p class="disabled-note">Sin interacciones.</p>`;
    return;
  }
  state.selected = selected.id;
  if (detail) detail.innerHTML = `<p class="eyebrow">Detalle empresa</p>
    <h3>${escapeHtml(selected.nombre_empresa)}</h3>
    <div class="company-toolbar">
      <button onclick="quickStatus('${selected.id}','contactada')">Marcar contactada</button>
      <button onclick="quickStatus('${selected.id}','interesada')">Interesada</button>
      <button onclick="quickStatus('${selected.id}','convenio')">Convenio</button>
      <button onclick="addFollowFor('${escapeAttr(selected.nombre_empresa)}')">Añadir seguimiento</button>
      <button onclick="editCompany('${selected.id}')">Editar</button>
    </div>
    <div class="list">
      <article class="item"><b>${escapeHtml(selected.sector || "Sin sector")}</b><p>${escapeHtml(selected.ciudad || "")}, ${escapeHtml(selected.isla || "")}</p></article>
      <article class="item"><b>Contacto</b><p>${escapeHtml(selected.contacto_nombre || "Pendiente")} · ${escapeHtml(selected.contacto_email || "sin email")} · ${escapeHtml(selected.contacto_telefono || "sin teléfono")}</p></article>
      <article class="item"><b>Ciclos</b><p>${escapeHtml(selected.ciclos_recomendados || "Pendiente")}</p></article>
      <article class="item"><b>Plazas y tutor</b><p>${Number(selected.plazas_disponibles || 0)} plazas · Tutor: ${escapeHtml(selected.tutor_asignado || "pendiente")}</p></article>
      <article class="item"><b>Notas</b><p>${escapeHtml(selected.notas || "")}</p></article>
    </div>`;

  if (timeline) timeline.innerHTML = state.seguimientos.filter((s) => s.empresa === selected.nombre_empresa)
    .map((s) => `<article class="item"><b>${s.fecha} · ${s.tipo_interaccion}</b><p>${escapeHtml(s.resultado || "")}<br>Próxima: ${escapeHtml(s.proxima_accion || "")} · ${s.fecha_proxima_accion || "sin fecha"}</p></article>`)
    .join("") || `<p>Sin interacciones registradas.</p>`;
}

window.selectCompany = (id) => { state.selected = id; renderCompanies(); saveState(); showView('empresa360'); };
window.editCompany = (id) => openCompanyDialog(state.empresas.find((e) => e.id === id));
window.quickStatus = (id, status) => {
  const company = state.empresas.find((e) => e.id === id);
  if (!company) return;
  company.estado_crm = status;
  if (status === "convenio") company.acepta_practicas = "sí";
  logHistory("empresa", `Empresa ${company.nombre_empresa} pasó a ${status}`, company.nombre_empresa);
  toast("Estado actualizado");
  render();
};
window.addFollowFor = (companyName) => {
  showView("seguimiento");
  $("#followCompany").value = companyName;
  $("#followDate").value = today();
};

function openCompanyDialog(company = null) {
  editingCompanyId = company?.id || null;
  $("#dialogTitle").textContent = company ? "Editar empresa" : "Nueva empresa";
  const defaults = {
    nombre_empresa: "", sector: "", subsector: "", ciudad: "Las Palmas de Gran Canaria", isla: "Gran Canaria", web: "", fuente: "",
    acepta_practicas: "por confirmar", tipo_practicas: "", ciclos_recomendados: "", plazas_disponibles: 0, tutor_asignado: "",
    contacto_nombre: "", contacto_email: "", contacto_telefono: "", estado_crm: "nueva", prioridad: "media", notas: ""
  };
  Object.keys(defaults).forEach((key) => {
    const el = $("#f_" + key);
    if (el) el.value = company?.[key] ?? defaults[key];
  });
  $("#deleteCompany").style.display = company ? "inline-block" : "none";
  $("#companyDialog").showModal();
}

function saveCompanyFromDialog(event) {
  event.preventDefault();
  const keys = ["nombre_empresa","sector","subsector","ciudad","isla","web","fuente","acepta_practicas","tipo_practicas","ciclos_recomendados","plazas_disponibles","tutor_asignado","contacto_nombre","contacto_email","contacto_telefono","estado_crm","prioridad","notas"];
  const company = { id: editingCompanyId || uid() };
  keys.forEach((key) => {
    const value = $("#f_" + key)?.value || "";
    company[key] = key === "plazas_disponibles" ? Number(value || 0) : value;
  });
  if (!company.nombre_empresa.trim()) return toast("El nombre de empresa es obligatorio");
  if (editingCompanyId) state.empresas = state.empresas.map((e) => e.id === editingCompanyId ? company : e);
  else { state.empresas.unshift(company); state.selected = company.id; }
  $("#companyDialog").close();
  logHistory("empresa", editingCompanyId ? `Se editó empresa ${company.nombre_empresa}` : `Se creó empresa ${company.nombre_empresa}`, company.nombre_empresa);
  toast("Empresa guardada");
  render();
}
function deleteCurrentCompany() {
  if (!editingCompanyId || !confirm("¿Eliminar empresa?")) return;
  const company = state.empresas.find((e) => e.id === editingCompanyId);
  state.empresas = state.empresas.filter((e) => e.id !== editingCompanyId);
  state.seguimientos = state.seguimientos.filter((s) => s.empresa !== company?.nombre_empresa);
  state.tareas = state.tareas.filter((t) => t.empresa !== company?.nombre_empresa);
  state.convenios = state.convenios.filter((c) => c.empresa !== company?.nombre_empresa);
  state.alumnos = state.alumnos.map((a) => a.empresa_asignada === company?.nombre_empresa ? {...a, empresa_asignada: ""} : a);
  state.selected = state.empresas[0]?.id || null;
  $("#companyDialog").close();
  logHistory("empresa", `Se eliminó empresa ${company?.nombre_empresa || ""}`, company?.nombre_empresa || "");
  toast("Empresa eliminada");
  render();
}

/* Seguimiento */
function filteredFollows() {
  const q = ($("#followSearch")?.value || "").toLowerCase();
  const company = $("#followCompanyFilter")?.value || "Todos";
  const type = $("#followTypeFilter")?.value || "Todos";
  const pending = $("#followPendingFilter")?.value || "Todos";
  const todayDate = today(), week = datePlus(7);
  return [...state.seguimientos].filter((s) => {
    const text = Object.values(s).join(" ").toLowerCase();
    const due = s.fecha_proxima_accion || "";
    return (!q || text.includes(q)) &&
      (company === "Todos" || s.empresa === company) &&
      (type === "Todos" || s.tipo_interaccion === type) &&
      (pending === "Todos" || (pending === "pendientes" && due) || (pending === "vencidas" && due && due < todayDate) || (pending === "semana" && due && due >= todayDate && due <= week));
  }).sort((a,b) => (a.fecha_proxima_accion || "9999").localeCompare(b.fecha_proxima_accion || "9999"));
}
function renderFollow() {
  if (!$("#followTimeline")) return;
  const items = filteredFollows();
  $("#followTimeline").innerHTML = items.map(followHTML).join("") || `<p class="kpi-note">No hay seguimientos.</p>`;
  renderFollowSummary(items);
}
function followHTML(s) {
  const cls = s.resultado_estado === "positivo" ? "good" : s.resultado_estado === "sin respuesta" ? "bad" : s.resultado_estado === "requiere seguimiento" ? "warn" : "";
  const overdue = s.fecha_proxima_accion && s.fecha_proxima_accion < today();
  return `<article class="timeline-item">
    <div class="timeline-top"><div><h4>${escapeHtml(s.empresa)}</h4><p>${escapeHtml(s.resultado || "Sin resultado")}</p></div><span class="follow-chip ${cls}">${escapeHtml(s.resultado_estado || "pendiente")}</span></div>
    <div class="task-meta"><span>${s.fecha || "sin fecha"}</span><span>${escapeHtml(s.tipo_interaccion)}</span><span>${escapeHtml(s.responsable || "sin responsable")}</span><span class="${overdue ? "follow-chip bad" : "follow-chip"}">Próxima: ${s.fecha_proxima_accion || "sin fecha"}</span></div>
    <p class="kpi-note"><b>Próxima acción:</b> ${escapeHtml(s.proxima_accion || "No definida")}</p>
    <div class="timeline-actions"><button onclick="editFollow('${s.id}')">Editar</button><button onclick="completeFollow('${s.id}')">Cerrar</button><button onclick="createTaskFromFollow('${s.id}')">Crear tarea</button><button onclick="deleteFollow('${s.id}')">Eliminar</button></div>
  </article>`;
}
function renderFollowSummary(items) {
  const vencidas = items.filter((s) => s.fecha_proxima_accion && s.fecha_proxima_accion < today()).length;
  const semana = items.filter((s) => { const d = s.fecha_proxima_accion || ""; return d >= today() && d <= datePlus(7); }).length;
  const positivas = items.filter((s) => s.resultado_estado === "positivo").length;
  $("#followSummary").innerHTML = [["Total", items.length],["Vencidas", vencidas],["Próx. 7 días", semana],["Positivas", positivas]].map(([l,v]) => `<article><b>${v}</b><span>${l}</span></article>`).join("");
}
function addFollowFromForm(event) {
  event.preventDefault();
  if (!state.empresas.length) return toast("Añade una empresa antes de crear seguimiento");
  state.seguimientos.unshift({ id: uid(), fecha: $("#followDate").value || today(), empresa: $("#followCompany").value, tipo_interaccion: $("#followType").value, resultado_estado: $("#followResultStatus").value, resultado: $("#followResult").value, proxima_accion: $("#followNext").value, fecha_proxima_accion: $("#followNextDate").value, responsable: $("#followOwner").value });
  event.target.reset(); $("#followDate").value = today(); logHistory("seguimiento", `Se añadió seguimiento para ${$("#followCompany").value}`, $("#followCompany").value);
  toast("Seguimiento añadido"); render();
}
window.editFollow = (id) => {
  const s = state.seguimientos.find((x) => x.id === id); if (!s) return;
  editingFollowId = id;
  $("#editFollowDate").value = s.fecha || ""; $("#editFollowCompany").value = s.empresa || ""; $("#editFollowType").value = s.tipo_interaccion || "llamada"; $("#editFollowResultStatus").value = s.resultado_estado || "pendiente"; $("#editFollowResult").value = s.resultado || ""; $("#editFollowNext").value = s.proxima_accion || ""; $("#editFollowNextDate").value = s.fecha_proxima_accion || ""; $("#editFollowOwner").value = s.responsable || "";
  $("#followDialog").showModal();
};
function saveFollowFromDialog(event) {
  event.preventDefault();
  const s = state.seguimientos.find((x) => x.id === editingFollowId);
  if (s) { s.fecha=$("#editFollowDate").value; s.empresa=$("#editFollowCompany").value; s.tipo_interaccion=$("#editFollowType").value; s.resultado_estado=$("#editFollowResultStatus").value; s.resultado=$("#editFollowResult").value; s.proxima_accion=$("#editFollowNext").value; s.fecha_proxima_accion=$("#editFollowNextDate").value; s.responsable=$("#editFollowOwner").value; }
  $("#followDialog").close(); logHistory("seguimiento", `Se actualizó seguimiento de ${s?.empresa || ""}`, s?.empresa || "");
  toast("Seguimiento actualizado"); render();
}
window.completeFollow = (id) => { const s = state.seguimientos.find((x) => x.id === id); if (s) { s.resultado_estado="cerrado"; s.proxima_accion=""; s.fecha_proxima_accion=""; logHistory("seguimiento", `Se cerró seguimiento de ${s.empresa}`, s.empresa);
  toast("Seguimiento cerrado"); render(); } };
window.deleteFollow = (id) => { if (!confirm("¿Eliminar seguimiento?")) return; state.seguimientos = state.seguimientos.filter((s) => s.id !== id); render(); };
window.createTaskFromFollow = (id) => {
  const s = state.seguimientos.find((x) => x.id === id); if (!s) return;
  state.tareas.unshift({ id: uid(), titulo: s.proxima_accion || `Seguimiento ${s.empresa}`, empresa: s.empresa, prioridad: "media", responsable: s.responsable || "", fecha_limite: s.fecha_proxima_accion || "", estado: "pendiente", notas: `Creada desde seguimiento: ${s.resultado || ""}` });
  toast("Tarea creada"); showView("tareas");
};

/* Tareas */
function renderTasks() {
  if (!$("#taskBoard")) return;
  const cols = ["pendiente", "en progreso", "hecha"];
  $("#taskBoard").innerHTML = cols.map((col) => `<section class="task-column" data-task-status="${col}"><h3>${col}</h3>${state.tareas.filter((t) => t.estado === col).map(taskCard).join("") || '<p class="kpi-note">Sin tareas.</p>'}</section>`).join("");
  $$(".task-column").forEach((col) => {
    col.ondragover = (e) => { e.preventDefault(); col.classList.add("drop-over"); };
    col.ondragleave = () => col.classList.remove("drop-over");
    col.ondrop = (e) => { e.preventDefault(); col.classList.remove("drop-over"); const id = e.dataTransfer.getData("text/task-id"); const t = state.tareas.find((x) => x.id === id); if (t) { t.estado = col.dataset.taskStatus; toast("Tarea movida"); render(); } };
  });
  $$(".task-card").forEach((card) => card.ondragstart = (e) => e.dataTransfer.setData("text/task-id", card.dataset.id));
}
function taskCard(t) {
  return `<article class="task-card" draggable="true" data-id="${t.id}"><b>${escapeHtml(t.titulo)}</b><p>${escapeHtml(t.empresa || "Sin empresa")} · ${escapeHtml(t.responsable || "Sin responsable")}</p><div class="task-meta"><span>${escapeHtml(t.prioridad)}</span><span>${t.fecha_limite || "sin fecha"}</span><span>${escapeHtml(t.estado)}</span></div><div class="task-actions-row"><button onclick="editTask('${t.id}')">Editar</button><button onclick="quickTaskDone('${t.id}')">Hecha</button><button onclick="deleteTask('${t.id}')">Eliminar</button></div></article>`;
}
function addTaskFromForm(event) {
  event.preventDefault();
  if (!state.empresas.length) return toast("Añade una empresa antes de crear tareas");
  state.tareas.unshift({ id: uid(), titulo: $("#taskTitle").value, empresa: $("#taskCompany").value, prioridad: $("#taskPriority").value, responsable: $("#taskOwner").value, fecha_limite: $("#taskDue").value, estado: "pendiente", notas: "" });
  event.target.reset(); logHistory("tarea", `Se creó tarea ${$("#taskTitle").value}`, $("#taskCompany").value);
  toast("Tarea añadida"); render();
}
window.editTask = (id) => {
  const t = state.tareas.find((x) => x.id === id); if (!t) return;
  editingTaskId = id; $("#editTaskTitle").value=t.titulo||""; $("#editTaskCompany").value=t.empresa||""; $("#editTaskPriority").value=t.prioridad||"media"; $("#editTaskOwner").value=t.responsable||""; $("#editTaskDue").value=t.fecha_limite||""; $("#editTaskStatus").value=t.estado||"pendiente"; $("#editTaskNotes").value=t.notas||""; $("#taskDialog").showModal();
};
function saveTaskFromDialog(event) {
  event.preventDefault(); const t = state.tareas.find((x) => x.id === editingTaskId);
  if (t) { t.titulo=$("#editTaskTitle").value; t.empresa=$("#editTaskCompany").value; t.prioridad=$("#editTaskPriority").value; t.responsable=$("#editTaskOwner").value; t.fecha_limite=$("#editTaskDue").value; t.estado=$("#editTaskStatus").value; t.notas=$("#editTaskNotes").value; }
  $("#taskDialog").close(); logHistory("tarea", `Se editó tarea ${t?.titulo || ""}`, t?.empresa || "");
  toast("Tarea guardada"); render();
}
window.quickTaskDone = (id) => { const t = state.tareas.find((x) => x.id === id); if (t) { t.estado = "hecha"; render(); } };
window.deleteTask = (id) => { if (!confirm("¿Eliminar tarea?")) return; state.tareas = state.tareas.filter((t) => t.id !== id); render(); };

/* Alumnos */

function renderStudents() {
  if (!$("#studentsGrid")) return;
  $("#studentsGrid").innerHTML = state.alumnos.map((a) => `<article class="mini-card">
    <h3>${escapeHtml(a.nombre)}</h3>
    <p>${escapeHtml(a.ciclo)} · ${escapeHtml(a.curso)}</p>
    <p>Disponibilidad: ${escapeHtml(a.disponibilidad)}</p>
    <p>Empresa: ${escapeHtml(a.empresa_asignada || "Sin asignar")} · ${escapeHtml(a.estado)}</p>
    <p>Tutor/fechas: ${escapeHtml(a.tutor || "pendiente")} · ${escapeHtml(a.fecha_inicio || "sin inicio")} → ${escapeHtml(a.fecha_fin || "sin fin")}</p>
    <p>Evaluación: ${escapeHtml(a.evaluacion || "pendiente")}</p>
    ${a.documento ? `<div class="doc-list"><span class="doc-pill"><span>${escapeHtml(a.documento.name)}</span><a href="${a.documento.data}" download="${escapeAttr(a.documento.name)}">Descargar</a></span></div>` : ""}
    <div class="task-actions-row"><button onclick="editStudent('${a.id}')">Editar</button><button onclick="deleteStudent('${a.id}')">Eliminar</button></div>
  </article>`).join("") || `<p class="kpi-note">Sin alumnos todavía.</p>`;
}

function addStudentFromForm(event) {
  event.preventDefault();
  state.alumnos.unshift({ id: uid(), nombre: $("#studentName").value, ciclo: $("#studentCycle").value, curso: $("#studentCourse").value, disponibilidad: $("#studentAvailability").value, empresa_asignada: $("#studentCompany").value, estado: $("#studentStatus").value });
  event.target.reset(); logHistory("alumno", `Se añadió alumno ${$("#studentName").value}`, $("#studentCompany").value);
  toast("Alumno añadido"); render();
}
window.deleteStudent = (id) => { if (!confirm("¿Eliminar alumno?")) return; state.alumnos = state.alumnos.filter((a) => a.id !== id); render(); };

/* Convenios + documentos */
async function fileToData(file) {
  if (!file) return null;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve({ id: uid(), name: file.name, type: file.type || "application/octet-stream", size: file.size, data: reader.result, addedAt: new Date().toISOString() });
    reader.readAsDataURL(file);
  });
}
function docLink(doc, label) {
  if (!doc) return `<span class="disabled-note">${label}: sin documento</span>`;
  return `<span class="doc-pill"><span>${label}: ${escapeHtml(doc.name)}</span><a download="${escapeAttr(doc.name)}" href="${doc.data}">Descargar</a></span>`;
}
function renderAgreements() {
  if (!$("#agreementsGrid")) return;
  $("#agreementsGrid").innerHTML = state.convenios.map((c) => `<article class="mini-card"><h3>${escapeHtml(c.empresa)}</h3><p>${escapeHtml(c.centro_educativo || "")}</p><p>${c.fecha_inicio || "sin inicio"} → ${c.fecha_fin || "sin fin"}</p><p>Tutores: ${escapeHtml(c.tutor_empresa || "")} / ${escapeHtml(c.tutor_centro || "")}</p><p>Documentación: ${escapeHtml(c.documentación_estado || "pendiente")}</p>${checklistHTML(c.checklist || {})}<div class="doc-list">${docLink(c.documento_borrador, "Para enviar")}${docLink(c.documento_firmado, "Firmado")}</div><div class="task-actions-row"><button onclick="editAgreement('${c.id}')">Editar</button><button onclick="deleteAgreement('${c.id}')">Eliminar</button></div></article>`).join("") || `<p class="kpi-note">Sin convenios todavía.</p>`;
}
async function addAgreementFromForm(event) {
  event.preventDefault();
  if (!state.empresas.length) return toast("Añade una empresa antes de crear convenios");
  const draft = await fileToData($("#agreementDraftFile").files[0]);
  const signed = await fileToData($("#agreementSignedFile").files[0]);
  state.convenios.unshift({ id: uid(), empresa: $("#agreementCompany").value, centro_educativo: $("#agreementCenter").value, fecha_inicio: $("#agreementStart").value, fecha_fin: $("#agreementEnd").value, tutor_empresa: $("#agreementTutorCompany").value, tutor_centro: $("#agreementTutorCenter").value, documentación_estado: $("#agreementDocs").value, documento_borrador: draft, documento_firmado: signed, checklist: getDocChecklist("") });
  event.target.reset(); logHistory("convenio", `Se añadió convenio para ${$("#agreementCompany").value}`, $("#agreementCompany").value);
  if (draft) logHistory("documento", `Se añadió documento para enviar a ${$("#agreementCompany").value}`, $("#agreementCompany").value);
  if (signed) logHistory("documento", `Se añadió documento firmado de ${$("#agreementCompany").value}`, $("#agreementCompany").value);
  toast("Convenio añadido"); render();
}
window.editAgreement = (id) => {
  const c = state.convenios.find((x) => x.id === id); if (!c) return;
  editingAgreementId = id; $("#editAgreementCompany").value=c.empresa||""; $("#editAgreementCenter").value=c.centro_educativo||""; $("#editAgreementStart").value=c.fecha_inicio||""; $("#editAgreementEnd").value=c.fecha_fin||""; $("#editAgreementTutorCompany").value=c.tutor_empresa||""; $("#editAgreementTutorCenter").value=c.tutor_centro||""; $("#editAgreementDocs").value=c.documentación_estado||"pendiente"; setDocChecklist(c.checklist || {}, "edit"); $("#agreementDialog").showModal();
};
async function saveAgreementFromDialog(event) {
  event.preventDefault();
  const c = state.convenios.find((x) => x.id === editingAgreementId);
  if (c) {
    c.empresa=$("#editAgreementCompany").value; c.centro_educativo=$("#editAgreementCenter").value; c.fecha_inicio=$("#editAgreementStart").value; c.fecha_fin=$("#editAgreementEnd").value; c.tutor_empresa=$("#editAgreementTutorCompany").value; c.tutor_centro=$("#editAgreementTutorCenter").value; c.documentación_estado=$("#editAgreementDocs").value; c.checklist = getDocChecklist("edit");
    const draft = await fileToData($("#editAgreementDraftFile").files[0]); if (draft) { c.documento_borrador = draft; logHistory("documento", `Se reemplazó documento para enviar de ${c.empresa}`, c.empresa); }
    const signed = await fileToData($("#editAgreementSignedFile").files[0]); if (signed) { c.documento_firmado = signed; logHistory("documento", `Se añadió/reemplazó documento firmado de ${c.empresa}`, c.empresa); }
  }
  $("#agreementDialog").close(); logHistory("convenio", `Se actualizó convenio de ${c?.empresa || ""}`, c?.empresa || "");
  toast("Convenio guardado"); render();
}
window.deleteAgreement = (id) => { if (!confirm("¿Eliminar convenio?")) return; state.convenios = state.convenios.filter((c) => c.id !== id); render(); };

function createAgreementTemplate() {
  if (!state.empresas.length) return toast("Añade una empresa antes");
  const company = state.empresas.find((e) => e.id === state.selected) || state.empresas[0];
  showView("convenios");
  $("#agreementCompany").value = company.nombre_empresa;
  $("#agreementCenter").value = "Centro educativo";
  $("#agreementDocs").value = "borrador";
  toast("Borrador preparado");
}
function downloadTemplate() {
  const text = `MODELO DE CONVENIO DE PRÁCTICAS

Empresa:
Centro educativo:
Fecha inicio:
Fecha fin:
Tutor/a empresa:
Tutor/a centro:
Alumno/a:
Ciclo formativo:

Objeto:
Regular la colaboración para la realización de prácticas formativas.

Documentación:
- Anexo de alumnado
- Calendario
- Plan formativo
- Protección de datos
- Firmas`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.download = "plantilla-convenio-practicas.txt";
  a.click();
}

/* Kanban, calendar, reports */
function renderKanban() {
  if (!$("#kanbanBoard")) return;
  const cols = ["nueva","contactar","contactada","interesada","convenio","activa","descartada"];
  $("#kanbanBoard").innerHTML = cols.map((c) => `<section class="card col" data-company-status="${c}"><h3>${c}<span class="pipeline-count">${state.empresas.filter((e) => e.estado_crm === c).length}</span></h3><div class="list">${state.empresas.filter((e) => e.estado_crm === c).map((e) => `<article class="item" draggable="true" data-company-id="${e.id}"><b>${escapeHtml(e.nombre_empresa)}</b><p>${escapeHtml(e.sector || "")}</p><span class="badge prio-${e.prioridad}">${e.prioridad}</span></article>`).join("")}</div></section>`).join("");
  $$("#kanbanBoard .col").forEach((col) => {
    col.ondragover = (e) => { e.preventDefault(); col.classList.add("drop-over"); };
    col.ondragleave = () => col.classList.remove("drop-over");
    col.ondrop = (e) => { e.preventDefault(); col.classList.remove("drop-over"); const id=e.dataTransfer.getData("text/company-id"); const company=state.empresas.find((x)=>x.id===id); if(company){company.estado_crm=col.dataset.companyStatus; render();} };
  });
  $$("#kanbanBoard [data-company-id]").forEach((card) => card.ondragstart = (e) => e.dataTransfer.setData("text/company-id", card.dataset.companyId));
}

function renderCalendar() {
  if (!$("#monthCalendar")) return;
  const [year, month] = (state.calendarMonth || today().slice(0,7)).split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const start = new Date(first);
  const startDay = (first.getDay() + 6) % 7;
  start.setDate(first.getDate() - startDay);
  const title = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(first);
  $("#calendarMonthTitle").textContent = title.charAt(0).toUpperCase() + title.slice(1);

  const events = calendarEvents();
  const cells = [];
  for (let i=0; i<42; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const iso = d.toISOString().slice(0,10);
    const inMonth = d.getMonth() === month - 1;
    const dayEvents = events.filter(e => e.date === iso);
    cells.push(`<div class="day-cell ${inMonth ? "" : "out"}"><span class="num">${d.getDate()}</span>${dayEvents.map(e => `<span class="day-event" title="${escapeAttr(e.title)}">${e.icon} ${escapeHtml(e.title)}</span>`).join("")}</div>`);
  }
  $("#monthCalendar").innerHTML = cells.join("");
  $("#calendarList").innerHTML = events.sort((a,b)=>a.date.localeCompare(b.date)).map((i) => `<article class="mini-card"><h3>${i.date}</h3><p><b>${escapeHtml(i.type)} · ${escapeHtml(i.title)}</b></p><p>${escapeHtml(i.text || "")}</p></article>`).join("") || `<p class="kpi-note">Sin próximas acciones.</p>`;
}
function calendarEvents() {
  return [
    ...state.seguimientos.filter((s) => s.fecha_proxima_accion).map((s) => ({ icon:"📞", type: "Seguimiento", date: s.fecha_proxima_accion, title: s.empresa, text: s.proxima_accion })),
    ...state.tareas.filter((t) => t.fecha_limite && t.estado !== "hecha").map((t) => ({ icon:"✅", type: "Tarea", date: t.fecha_limite, title: t.titulo, text: t.empresa })),
    ...state.convenios.filter((c) => c.fecha_fin).map((c) => ({ icon:"🤝", type: "Fin convenio", date: c.fecha_fin, title: c.empresa, text: c.documentación_estado })),
  ];
}

function renderReports() {
  if (!$("#sectorReport")) return;
  const sectors = {}, statuses = {};
  state.empresas.forEach((e) => { sectors[e.sector || "Sin sector"] = (sectors[e.sector || "Sin sector"] || 0) + 1; statuses[e.estado_crm] = (statuses[e.estado_crm] || 0) + 1; });
  const maxSector = Math.max(1, ...Object.values(sectors));
  $("#sectorReport").innerHTML = Object.entries(sectors).map(([k,v]) => `<div class="report-row"><span>${escapeHtml(k)}</span><b>${v}</b><div class="report-bar"><i style="width:${(v/maxSector)*100}%"></i></div></div>`).join("") || `<p class="kpi-note">Sin datos.</p>`;
  const maxStatus = Math.max(1, ...Object.values(statuses));
  $("#statusReport").innerHTML = ["nueva","contactar","contactada","interesada","convenio","activa","descartada"].map((k) => `<div class="report-row"><span>${k}</span><b>${statuses[k] || 0}</b><div class="report-bar"><i style="width:${((statuses[k]||0)/maxStatus)*100}%"></i></div></div>`).join("");
  $("#suggestionsList").innerHTML = state.empresas.length ? `<article class="item"><b>Prioriza empresas sin seguimiento</b><p>${state.empresas.filter((e) => !state.seguimientos.some((s) => s.empresa === e.nombre_empresa)).length} empresas sin contacto registrado.</p></article><article class="item"><b>Revisa documentación</b><p>${state.convenios.filter((c) => c.documentación_estado !== "firmado").length} convenios pendientes de firma.</p></article>` : `<article class="item"><b>Añade empresas</b><p>La base está vacía para que introduzcas solo contactos reales.</p></article>`;
}

/* Import/export */
function exportJSON() { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"})); a.download="bloom-crm-backup-completo-con-documentos.json"; a.click(); }
function exportCSV() {
  const headers=["nombre_empresa","sector","subsector","ciudad","isla","web","fuente","acepta_practicas","tipo_practicas","ciclos_recomendados","plazas_disponibles","tutor_asignado","contacto_nombre","contacto_email","contacto_telefono","estado_crm","prioridad","notas"];
  const rows=[headers.join(",")].concat(state.empresas.map((e)=>headers.map((h)=>`"${String(e[h]??"").replaceAll('"','""')}"`).join(",")));
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv;charset=utf-8"})); a.download="bloom-crm-empresas.csv"; a.click();
}
function importJSON(event) {
  const file=event.target.files?.[0]; if(!file) return;
  const reader=new FileReader();
  reader.onload=()=>{try{const imported=JSON.parse(reader.result); state={...structuredClone(seed),...imported}; toast("Datos importados"); render();}catch{toast("JSON no válido")}};
  reader.readAsText(file);
}
function resetData() { if(!confirm("¿Reiniciar todos los datos?")) return; localStorage.removeItem(KEY); state=structuredClone(seed); render(); }


/* Documentos */
function countDocuments() {
  const fromConvenios = state.convenios.reduce((total, convenio) => {
    return total + (convenio.documento_borrador ? 1 : 0) + (convenio.documento_firmado ? 1 : 0);
  }, 0);
  return fromConvenios + (state.documentos || []).length;
}

function allDocuments() {
  const docs = [];
  state.convenios.forEach((convenio) => {
    if (convenio.documento_borrador) {
      docs.push({
        id: convenio.documento_borrador.id || convenio.id + "-borrador",
        kind: "borrador",
        label: "Para enviar",
        ownerType: "convenio",
        ownerName: convenio.empresa,
        convenio,
        doc: convenio.documento_borrador,
      });
    }
    if (convenio.documento_firmado) {
      docs.push({
        id: convenio.documento_firmado.id || convenio.id + "-firmado",
        kind: "firmado",
        label: "Firmado",
        ownerType: "convenio",
        ownerName: convenio.empresa,
        convenio,
        doc: convenio.documento_firmado,
      });
    }
  });
  (state.documentos || []).forEach((item) => {
    docs.push({
      id: item.id,
      kind: item.kind || "general",
      label: item.label || item.kind || "General",
      ownerType: item.ownerType || "empresa",
      ownerName: item.ownerName || "",
      convenio: { empresa: item.ownerName || "", documentación_estado: item.kind || "general" },
      doc: item.doc,
      notes: item.notes || "",
      status: item.status || item.kind || "para enviar",
    });
  });
  return docs;
}

function renderDocuments() {
  const grid = $("#documentsGrid");
  if (!grid) return;
  const q = ($("#documentSearch")?.value || "").toLowerCase();
  const type = $("#documentTypeFilter")?.value || "Todos";
  const statusFilter = $("#documentStatusFilter")?.value || "Todos";
  const docs = allDocuments().filter((item) => {
    const text = `${item.doc.name} ${item.convenio.empresa} ${item.convenio.documentación_estado} ${item.kind}`.toLowerCase();
    return (!q || text.includes(q)) && (type === "Todos" || item.kind === type) && (statusFilter === "Todos" || (item.status || item.kind || item.convenio?.documentación_estado) === statusFilter);
  });

  grid.innerHTML = docs.map(documentCardHTML).join("") || `<article class="mini-card"><h3>Sin documentos</h3><p>Sube PDF/Word desde la pestaña Convenios o desde este archivo central.</p></article>`;
}

function formatBytes(bytes) {
  if (!bytes) return "tamaño desconocido";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}


/* v9 helpers */
function logHistory(type, text, entity = "") {
  if (!state.historial) state.historial = [];
  state.historial.unshift({ id: uid(), date: new Date().toISOString(), type, text, entity });
  state.historial = state.historial.slice(0, 500);
}

function getDocChecklist(prefix = "") {
  return {
    convenioEnviado: !!$("#" + prefix + "DocCheckConvenioEnviado")?.checked,
    firmado: !!$("#" + prefix + "DocCheckFirmado")?.checked,
    dni: !!$("#" + prefix + "DocCheckDni")?.checked,
    seguro: !!$("#" + prefix + "DocCheckSeguro")?.checked,
    anexo: !!$("#" + prefix + "DocCheckAnexo")?.checked,
    plan: !!$("#" + prefix + "DocCheckPlan")?.checked,
    proteccion: !!$("#" + prefix + "DocCheckProteccion")?.checked,
  };
}
function setDocChecklist(checklist = {}, prefix = "") {
  const ids = [
    ["DocCheckConvenioEnviado", "convenioEnviado"],
    ["DocCheckFirmado", "firmado"],
    ["DocCheckDni", "dni"],
    ["DocCheckSeguro", "seguro"],
    ["DocCheckAnexo", "anexo"],
    ["DocCheckPlan", "plan"],
    ["DocCheckProteccion", "proteccion"],
  ];
  ids.forEach(([id, key]) => { const el = $("#" + prefix + id); if (el) el.checked = !!checklist[key]; });
}
function checklistHTML(checklist = {}) {
  const items = [
    ["Convenio enviado", checklist.convenioEnviado],
    ["Firmado", checklist.firmado],
    ["DNI/NIE", checklist.dni],
    ["Seguro", checklist.seguro],
    ["Anexo", checklist.anexo],
    ["Plan formativo", checklist.plan],
    ["Protección de datos", checklist.proteccion],
  ];
  return `<div class="doc-list">${items.map(([label, ok]) => `<span class="doc-pill"><span>${ok ? "✅" : "○"} ${label}</span></span>`).join("")}</div>`;
}
function lastContactDate(companyName) {
  const dates = state.seguimientos.filter(s => s.empresa === companyName && s.fecha).map(s => s.fecha).sort();
  return dates.length ? dates[dates.length - 1] : null;
}
function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  return Math.floor((new Date(today()) - new Date(dateStr)) / 86400000);
}

/* Contactos */
function renderContacts() {
  const grid = $("#contactsGrid");
  if (!grid) return;
  const companyFilter = $("#contactCompanyFilter");
  if (companyFilter) {
    const current = companyFilter.value || "Todos";
    companyFilter.innerHTML = `<option value="Todos">Todas las empresas</option>` + state.empresas.map(e => `<option>${escapeHtml(e.nombre_empresa)}</option>`).join("");
    companyFilter.value = [...companyFilter.options].some(o => o.value === current) ? current : "Todos";
  }
  const q = ($("#contactSearch")?.value || "").toLowerCase();
  const company = $("#contactCompanyFilter")?.value || "Todos";
  const contacts = state.contactos.filter(c => {
    const text = Object.values(c).join(" ").toLowerCase();
    return (!q || text.includes(q)) && (company === "Todos" || c.empresa === company);
  });
  grid.innerHTML = contacts.map(c => `<article class="mini-card contact-card">
    <header><h3>${escapeHtml(c.nombre)}</h3><span class="role-pill">${escapeHtml(c.rol)}</span></header>
    <p>${escapeHtml(c.empresa)}</p><p>☎ ${escapeHtml(c.telefono || "sin teléfono")} · ✉ ${escapeHtml(c.email || "sin email")}</p>
    <p>${escapeHtml(c.notas || "")}</p>
    <div class="task-actions-row"><button onclick="editContact('${c.id}')">Editar</button><button onclick="deleteContact('${c.id}')">Eliminar</button></div>
  </article>`).join("") || `<p class="kpi-note">Sin contactos todavía.</p>`;
}
function addContactFromForm(event) {
  event.preventDefault();
  if (!state.empresas.length) return toast("Añade una empresa antes de crear contactos");
  const contact = { id: uid(), empresa: $("#contactCompany").value, nombre: $("#contactName").value, rol: $("#contactRole").value, telefono: $("#contactPhone").value, email: $("#contactEmail").value, notas: $("#contactNotes").value };
  state.contactos.unshift(contact);
  logHistory("empresa", `Se añadió contacto ${contact.nombre} a ${contact.empresa}`, contact.empresa);
  event.target.reset(); toast("Contacto añadido"); render();
}
window.deleteContact = (id) => {
  const c = state.contactos.find(x => x.id === id);
  if (!confirm("¿Eliminar contacto?")) return;
  state.contactos = state.contactos.filter(x => x.id !== id);
  if (c) logHistory("empresa", `Se eliminó contacto ${c.nombre} de ${c.empresa}`, c.empresa);
  render();
};
window.editContact = (id) => {
  const c = state.contactos.find(x => x.id === id); if(!c) return;
  const nuevo = prompt("Editar nombre del contacto:", c.nombre);
  if (nuevo === null) return;
  c.nombre = nuevo.trim() || c.nombre;
  logHistory("empresa", `Se editó contacto ${c.nombre}`, c.empresa);
  render();
};

/* Emails */
function renderEmailContacts() {
  const select = $("#emailContact");
  if (!select) return;
  const company = $("#emailCompany")?.value;
  const contacts = state.contactos.filter(c => c.empresa === company);
  select.innerHTML = contacts.length ? contacts.map(c => `<option value="${c.id}">${escapeHtml(c.nombre)} · ${escapeHtml(c.rol)}</option>`).join("") : `<option value="">Sin contacto específico</option>`;
}
function generateEmail() {
  const companyName = $("#emailCompany").value || "la empresa";
  const contact = state.contactos.find(c => c.id === $("#emailContact").value);
  const name = contact?.nombre ? `Hola ${contact.nombre},` : "Buenos días,";
  const tpl = $("#emailTemplate").value;
  let subject = "", body = "";
  if (tpl === "primer") {
    subject = `Colaboración para alumnado en prácticas - ${companyName}`;
    body = `${name}

Me pongo en contacto para valorar una posible colaboración con ${companyName} para la acogida de alumnado en prácticas.

Nos gustaría conocer si actualmente contemplan recibir estudiantes en formación y qué perfiles podrían encajar mejor con su actividad.

Quedo a su disposición para enviar información del centro, ciclos formativos y documentación necesaria.

Muchas gracias por su tiempo.

Un saludo,`;
  } else if (tpl === "seguimiento") {
    subject = `Seguimiento colaboración prácticas - ${companyName}`;
    body = `${name}

Le escribo para hacer seguimiento de la posible colaboración para prácticas formativas con ${companyName}.

Quedo pendiente de cualquier información que necesiten para avanzar o resolver dudas sobre el procedimiento.

Muchas gracias.

Un saludo,`;
  } else if (tpl === "convenio") {
    subject = `Envío de convenio de prácticas - ${companyName}`;
    body = `${name}

Adjunto/comparto el convenio de colaboración para la realización de prácticas formativas.

Cuando puedan revisarlo, quedamos atentos a cualquier ajuste o documentación adicional que necesiten.

Muchas gracias por la colaboración.

Un saludo,`;
  } else {
    subject = `Recordatorio firma convenio - ${companyName}`;
    body = `${name}

Le escribo como recordatorio amable sobre la firma del convenio de prácticas pendiente.

Si necesitan que reenviemos la documentación o cualquier dato adicional, quedo a su disposición.

Muchas gracias.

Un saludo,`;
  }
  $("#emailSubject").value = subject;
  $("#emailBody").value = body;
}
async function copyEmail() {
  const text = `Asunto: ${$("#emailSubject").value}\n\n${$("#emailBody").value}`;
  try { await navigator.clipboard.writeText(text); toast("Email copiado"); }
  catch { $("#emailBody").select(); document.execCommand("copy"); toast("Email copiado"); }
}
function openMailto() {
  const contact = state.contactos.find(c => c.id === $("#emailContact").value);
  const to = contact?.email || "";
  const subject = encodeURIComponent($("#emailSubject").value);
  const body = encodeURIComponent($("#emailBody").value);
  location.href = `mailto:${to}?subject=${subject}&body=${body}`;
}
function saveEmailAsFollow() {
  if (!$("#emailCompany").value) return toast("Selecciona empresa");
  state.seguimientos.unshift({ id: uid(), fecha: today(), empresa: $("#emailCompany").value, tipo_interaccion: "email", resultado_estado: "pendiente", resultado: $("#emailSubject").value, proxima_accion: "Esperar respuesta", fecha_proxima_accion: datePlus(7), responsable: "" });
  logHistory("email", `Se guardó email como seguimiento para ${$("#emailCompany").value}`, $("#emailCompany").value);
  toast("Seguimiento creado desde email"); render();
}

/* Historial */
function renderHistory() {
  const list = $("#historyList"); if (!list) return;
  const q = ($("#historySearch")?.value || "").toLowerCase();
  const type = $("#historyTypeFilter")?.value || "Todos";
  const items = state.historial.filter(h => {
    const text = Object.values(h).join(" ").toLowerCase();
    return (!q || text.includes(q)) && (type === "Todos" || h.type === type);
  });
  list.innerHTML = items.map(h => `<article class="mini-card history-item"><h3>${escapeHtml(h.type)}</h3><p>${new Date(h.date).toLocaleString("es-ES")}</p><p>${escapeHtml(h.text)}</p></article>`).join("") || `<p class="kpi-note">Sin historial todavía.</p>`;
}

/* CSV import/report */
function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", inside = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (ch === '"' && inside && next === '"') { cell += '"'; i++; }
    else if (ch === '"') inside = !inside;
    else if (ch === "," && !inside) { row.push(cell); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !inside) {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell); cell = "";
      if (row.some(v => v.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(v => v.trim())) rows.push(row);
  return rows;
}
function importCompaniesCSV(event) {
  const file = event.target.files?.[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const rows = parseCSV(reader.result);
    if (rows.length < 2) return toast("CSV vacío");
    const headers = rows[0].map(h => h.trim());
    let count = 0;
    rows.slice(1).forEach(row => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = row[i] || "");
      if (!obj.nombre_empresa && !obj.empresa && !obj.nombre) return;
      state.empresas.unshift({
        id: uid(),
        nombre_empresa: obj.nombre_empresa || obj.empresa || obj.nombre,
        sector: obj.sector || "",
        subsector: obj.subsector || "",
        ciudad: obj.ciudad || "Las Palmas de Gran Canaria",
        isla: obj.isla || "Gran Canaria",
        web: obj.web || "",
        fuente: obj.fuente || "CSV",
        acepta_practicas: obj.acepta_practicas || "por confirmar",
        tipo_practicas: obj.tipo_practicas || "",
        ciclos_recomendados: obj.ciclos_recomendados || obj.ciclos || "",
        plazas_disponibles: Number(obj.plazas_disponibles || obj.plazas || 0),
        tutor_asignado: obj.tutor_asignado || "",
        contacto_nombre: obj.contacto_nombre || "",
        contacto_email: obj.contacto_email || obj.email || "",
        contacto_telefono: obj.contacto_telefono || obj.telefono || "",
        estado_crm: obj.estado_crm || "nueva",
        prioridad: obj.prioridad || "media",
        notas: obj.notas || "",
      });
      count++;
    });
    logHistory("empresa", `Se importaron ${count} empresas desde CSV`, "CSV");
    toast(`Importadas ${count} empresas`);
    render();
  };
  reader.readAsText(file);
}
function downloadCsvTemplate() {
  const headers = ["nombre_empresa","sector","subsector","ciudad","isla","web","fuente","acepta_practicas","tipo_practicas","ciclos_recomendados","plazas_disponibles","tutor_asignado","contacto_nombre","contacto_email","contacto_telefono","estado_crm","prioridad","notas"];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([headers.join(",") + "\\n"], { type: "text/csv;charset=utf-8" }));
  a.download = "plantilla-empresas-bloom-crm.csv";
  a.click();
}
function exportReportCSV() {
  const rows = [
    ["Métrica","Valor"],
    ["Empresas totales", state.empresas.length],
    ["Empresas contactadas", state.empresas.filter(e => ["contactada","interesada","convenio","activa"].includes(e.estado_crm)).length],
    ["Convenios activos", state.convenios.filter(c => c.documentación_estado === "firmado").length],
    ["Alumnos asignados", state.alumnos.filter(a => a.empresa_asignada).length],
    ["Pendientes", state.empresas.filter(e => ["nueva","contactar"].includes(e.estado_crm)).length],
    ["Tareas abiertas", state.tareas.filter(t => t.estado !== "hecha").length],
  ];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(v => `"${String(v).replaceAll('"','""')}"`).join(",")).join("\\n")], { type:"text/csv;charset=utf-8" }));
  a.download = "informe-bloom-crm.csv";
  a.click();
}
function exportReportPDF() {
  const html = `<html><head><title>Informe Bloom CRM</title><style>body{font-family:Arial;padding:32px;color:#7A3447}h1{color:#F27A9A}table{border-collapse:collapse;width:100%}td,th{border:1px solid #FFD1DC;padding:8px}</style></head><body>
  <h1>Informe Bloom CRM Prácticas</h1>
  <p>Fecha: ${new Date().toLocaleDateString("es-ES")}</p>
  <table>
    <tr><th>Métrica</th><th>Valor</th></tr>
    <tr><td>Empresas totales</td><td>${state.empresas.length}</td></tr>
    <tr><td>Empresas contactadas</td><td>${state.empresas.filter(e => ["contactada","interesada","convenio","activa"].includes(e.estado_crm)).length}</td></tr>
    <tr><td>Convenios firmados</td><td>${state.convenios.filter(c => c.documentación_estado === "firmado").length}</td></tr>
    <tr><td>Alumnos asignados</td><td>${state.alumnos.filter(a => a.empresa_asignada).length}</td></tr>
    <tr><td>Pendientes</td><td>${state.empresas.filter(e => ["nueva","contactar"].includes(e.estado_crm)).length}</td></tr>
  </table>
  <h2>Empresas</h2>
  <ul>${state.empresas.map(e => `<li>${escapeHtml(e.nombre_empresa)} — ${escapeHtml(e.estado_crm)}</li>`).join("")}</ul>
  </body></html>`;
  const win = window.open("", "_blank");
  win.document.write(html);
  win.document.close();
  win.print();
}

/* Search global improved */
function globalSearchAll() {
  const q = ($("#globalSearch")?.value || "").toLowerCase();
  if (!q) return;
  const results = [];
  state.empresas.forEach(e => { if (Object.values(e).join(" ").toLowerCase().includes(q)) results.push(["empresa", e.nombre_empresa, "empresas"]); });
  state.alumnos.forEach(a => { if (Object.values(a).join(" ").toLowerCase().includes(q)) results.push(["alumno", a.nombre, "alumnos"]); });
  state.tareas.forEach(t => { if (Object.values(t).join(" ").toLowerCase().includes(q)) results.push(["tarea", t.titulo, "tareas"]); });
  state.convenios.forEach(c => { if (Object.values(c).join(" ").toLowerCase().includes(q)) results.push(["convenio", c.empresa, "convenios"]); });
  if (results.length && !$("#dashboard").classList.contains("active")) return;
  if (results.length) {
    $("#priorityCompanies").innerHTML = results.slice(0,6).map(r => `<article class="item global-result" onclick="showView('${r[2]}')"><b>${escapeHtml(r[1])}</b><p>${r[0]} · abrir ${r[2]}</p></article>`).join("");
  }
}



/* v10 professional features */
let activeCompanyTab = "datos";
let editingStudentId = null;

function cardList(items, render) {
  return items.length ? `<div class="cards">${items.map(x => `<article class="mini-card">${render(x)}</article>`).join("")}</div>` : `<p class="kpi-note">Sin registros.</p>`;
}
function renderCompany360() {
  const select = $("#company360Select"); if (!select) return;
  const current = select.value || state.selected || state.empresas[0]?.id || "";
  select.innerHTML = state.empresas.length ? state.empresas.map(e => `<option value="${e.id}">${escapeHtml(e.nombre_empresa)}</option>`).join("") : `<option value="">Sin empresas</option>`;
  select.value = state.empresas.some(e => e.id === current) ? current : (state.empresas[0]?.id || "");
  const company = state.empresas.find(e => e.id === select.value);
  const content = $("#company360Content");
  if (!company) { content.innerHTML = `<p class="kpi-note">Añade una empresa para ver su ficha avanzada.</p>`; return; }
  state.selected = company.id;
  const by = (arr) => arr.filter(x => x.empresa === company.nombre_empresa);
  const docs = allDocuments().filter(d => d.convenio.empresa === company.nombre_empresa);
  const panels = {
    datos: `<div class="tab-grid"><div class="info-block"><b>Empresa</b>${escapeHtml(company.nombre_empresa)}</div><div class="info-block"><b>Sector</b>${escapeHtml(company.sector||"")}</div><div class="info-block"><b>Ciudad</b>${escapeHtml(company.ciudad||"")}</div><div class="info-block"><b>Estado</b>${escapeHtml(company.estado_crm||"")}</div><div class="info-block"><b>Prioridad</b>${escapeHtml(company.prioridad||"")}</div><div class="info-block"><b>Plazas</b>${Number(company.plazas_disponibles||0)}</div><div class="info-block"><b>Teléfono</b>${escapeHtml(company.contacto_telefono||"pendiente")}</div><div class="info-block"><b>Email</b>${escapeHtml(company.contacto_email||"pendiente")}</div><div class="info-block"><b>Notas</b>${escapeHtml(company.notas||"")}</div></div>`,
    contactos: cardList(by(state.contactos||[]), c => `<h3>${escapeHtml(c.nombre)}</h3><p>${escapeHtml(c.rol)} · ${escapeHtml(c.telefono||"")} · ${escapeHtml(c.email||"")}</p>`),
    seguimientos: cardList(by(state.seguimientos), s => `<h3>${escapeHtml(s.tipo_interaccion)}</h3><p>${escapeHtml(s.fecha)} · ${escapeHtml(s.resultado||"")}</p><p>${escapeHtml(s.proxima_accion||"")}</p>`),
    tareas: cardList(by(state.tareas), t => `<h3>${escapeHtml(t.titulo)}</h3><p>${escapeHtml(t.estado)} · ${escapeHtml(t.fecha_limite||"sin fecha")}</p>`),
    convenios: cardList(by(state.convenios), c => `<h3>${escapeHtml(c.centro_educativo||"Convenio")}</h3><p>${escapeHtml(c.documentación_estado)} · ${escapeHtml(c.fecha_inicio||"")} → ${escapeHtml(c.fecha_fin||"")}</p>${checklistHTML(c.checklist||{})}`),
    alumnos: cardList(state.alumnos.filter(a => a.empresa_asignada === company.nombre_empresa), a => `<h3>${escapeHtml(a.nombre)}</h3><p>${escapeHtml(a.ciclo)} · ${escapeHtml(a.estado)}</p><p>${escapeHtml(a.fecha_inicio||"")} → ${escapeHtml(a.fecha_fin||"")}</p>`),
    documentos: docs.length ? docs.map(d => `<article class="mini-card document-card"><h3>${escapeHtml(d.doc.name)}</h3><p>${escapeHtml(d.label)} · ${formatBytes(d.doc.size||0)}</p><a href="${d.doc.data}" download="${escapeAttr(d.doc.name)}">Descargar</a></article>`).join("") : `<p class="kpi-note">Sin documentos.</p>`,
    historial: cardList((state.historial||[]).filter(h => h.entity === company.nombre_empresa || h.text.includes(company.nombre_empresa)), h => `<h3>${escapeHtml(h.type)}</h3><p>${new Date(h.date).toLocaleString("es-ES")}</p><p>${escapeHtml(h.text)}</p>`)
  };
  content.innerHTML = panels[activeCompanyTab] || panels.datos;
}
function renderStudentPipeline() {
  const board = $("#studentPipeline"); if (!board) return;
  const states = ["sin asignar","propuesta","entrevista","prácticas","finalizado"];
  board.innerHTML = states.map(st => { const items = state.alumnos.filter(a => a.estado === st); return `<section class="task-column" data-student-status="${st}"><h3>${st}<span class="pipeline-count">${items.length}</span></h3>${items.map(studentPipelineCard).join("") || '<p class="kpi-note">Sin alumnos.</p>'}</section>`; }).join("");
  $$("#studentPipeline .task-column").forEach(col => { col.ondragover=e=>{e.preventDefault();col.classList.add("drop-over")}; col.ondragleave=()=>col.classList.remove("drop-over"); col.ondrop=e=>{e.preventDefault();col.classList.remove("drop-over"); const id=e.dataTransfer.getData("text/student-id"); const s=state.alumnos.find(a=>a.id===id); if(s){const old=s.estado; s.estado=col.dataset.studentStatus; logHistory("alumno",`Alumno ${s.nombre} pasó de ${old} a ${s.estado}`,s.empresa_asignada||s.nombre); render();}}});
  $$("#studentPipeline [data-student-id]").forEach(card=>card.ondragstart=e=>e.dataTransfer.setData("text/student-id",card.dataset.studentId));
}
function studentPipelineCard(a){return `<article class="task-card pipeline-card ${a.estado}" draggable="true" data-student-id="${a.id}"><b>${escapeHtml(a.nombre)}</b><p>${escapeHtml(a.ciclo||"")} · ${escapeHtml(a.empresa_asignada||"Sin empresa")}</p><div class="task-meta"><span>${escapeHtml(a.tutor||"sin tutor")}</span><span>${escapeHtml(a.fecha_inicio||"sin inicio")}</span></div><div class="task-actions-row"><button onclick="editStudent('${a.id}')">Editar</button></div></article>`;}
window.editStudent = (id) => { const a=state.alumnos.find(x=>x.id===id); if(!a)return; editingStudentId=id; $("#editStudentName").value=a.nombre||""; $("#editStudentCycle").value=a.ciclo||""; $("#editStudentCourse").value=a.curso||""; $("#editStudentAvailability").value=a.disponibilidad||""; $("#editStudentCompany").innerHTML=state.empresas.map(e=>`<option>${escapeHtml(e.nombre_empresa)}</option>`).join("")||`<option value="">Sin empresa</option>`; $("#editStudentCompany").value=a.empresa_asignada||""; $("#editStudentStatus").value=a.estado||"sin asignar"; $("#editStudentTutor").value=a.tutor||""; $("#editStudentStart").value=a.fecha_inicio||""; $("#editStudentEnd").value=a.fecha_fin||""; $("#editStudentEvaluation").value=a.evaluacion||"pendiente"; $("#editStudentNotes").value=a.notas||""; $("#studentDialog").showModal(); };
async function saveStudentFromDialog(e){e.preventDefault(); const a=state.alumnos.find(x=>x.id===editingStudentId); if(a){a.nombre=$("#editStudentName").value; a.ciclo=$("#editStudentCycle").value; a.curso=$("#editStudentCourse").value; a.disponibilidad=$("#editStudentAvailability").value; a.empresa_asignada=$("#editStudentCompany").value; a.estado=$("#editStudentStatus").value; a.tutor=$("#editStudentTutor").value; a.fecha_inicio=$("#editStudentStart").value; a.fecha_fin=$("#editStudentEnd").value; a.evaluacion=$("#editStudentEvaluation").value; a.notas=$("#editStudentNotes").value; const doc=await fileToData($("#editStudentFile").files[0]); if(doc)a.documento=doc; logHistory("alumno",`Se editó alumno ${a.nombre}`,a.empresa_asignada||a.nombre);} $("#studentDialog").close(); render();}
function renderNotifications(){const overdue=state.seguimientos.filter(s=>s.fecha_proxima_accion&&s.fecha_proxima_accion<today()).length+state.tareas.filter(t=>t.fecha_limite&&t.fecha_limite<today()&&t.estado!=="hecha").length; const week=calendarEvents().filter(e=>e.date>=today()&&e.date<=datePlus(7)).length; const noContact=state.empresas.filter(e=>daysSince(lastContactDate(e.nombre_empresa))>=10).length; const unsigned=state.convenios.filter(c=>c.documentación_estado!=="firmado").length; const unassigned=state.alumnos.filter(a=>!a.empresa_asignada||a.estado==="sin asignar").length; return `<div class="notification-grid"><article class="notification" onclick="showView('calendario')"><strong>${overdue}</strong><span>Vencidos</span></article><article class="notification" onclick="showView('agenda')"><strong>${week}</strong><span>Esta semana</span></article><article class="notification" onclick="showView('empresas')"><strong>${noContact}</strong><span>Sin contacto 10+ días</span></article><article class="notification" onclick="showView('convenios')"><strong>${unsigned}</strong><span>Convenios sin firmar</span></article><article class="notification" onclick="showView('pipelineAlumnos')"><strong>${unassigned}</strong><span>Alumnos sin asignar</span></article></div>`;}
function renderWeekAgenda(){const host=$("#weekAgenda"); if(!host)return; const base=startOfWeek(new Date(state.weekStart||today())); state.weekStart=base.toISOString().slice(0,10); const end=new Date(base); end.setDate(base.getDate()+6); $("#weekTitle").textContent=`${base.toLocaleDateString("es-ES")} - ${end.toLocaleDateString("es-ES")}`; const events=calendarEvents(); host.innerHTML=Array.from({length:7}).map((_,i)=>{const d=new Date(base); d.setDate(base.getDate()+i); const iso=d.toISOString().slice(0,10); const dayEvents=events.filter(e=>e.date===iso); return `<section class="week-day"><h3>${d.toLocaleDateString("es-ES",{weekday:"short",day:"numeric"})}</h3>${dayEvents.map(e=>`<span class="week-event">${e.icon} ${escapeHtml(e.type)}<br><b>${escapeHtml(e.title)}</b></span>`).join("")||'<p class="kpi-note">Sin eventos.</p>'}</section>`;}).join("");}
function startOfWeek(date){const d=new Date(date); const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day); d.setHours(0,0,0,0); return d;}
function renderUsers(){const grid=$("#usersGrid"); if(!grid)return; state.usuarios=state.usuarios||[]; grid.innerHTML=state.usuarios.map(u=>`<article class="mini-card"><h3>${escapeHtml(u.nombre)}</h3><p>${escapeHtml(u.email||"")}</p><p><span class="role-pill">${escapeHtml(u.rol)}</span></p><div class="task-actions-row"><button onclick="deleteUser('${u.id}')">Eliminar</button></div></article>`).join("")||'<p class="kpi-note">Sin usuarios locales.</p>';}
function addUserFromForm(e){e.preventDefault(); state.usuarios=state.usuarios||[]; state.usuarios.unshift({id:uid(),nombre:$("#userName").value,email:$("#userEmail").value,rol:$("#userRole").value}); logHistory("usuario",`Se añadió usuario ${$("#userName").value}`,$("#userName").value); e.target.reset(); render();}
window.deleteUser=id=>{state.usuarios=(state.usuarios||[]).filter(u=>u.id!==id); render();};
function saveSupabaseConfig(){state.supabase={url:$("#supabaseUrl").value,anon:$("#supabaseAnon").value,savedAt:new Date().toISOString()}; toast("Configuración Supabase guardada"); render();}
function downloadSchemaSQL(){const schema=`create table bloom_crm_backups (id text primary key, data jsonb not null, updated_at timestamptz default now());\ncreate table empresas (id uuid primary key default gen_random_uuid(), data jsonb not null, created_at timestamptz default now());
create table contactos (id uuid primary key default gen_random_uuid(), empresa_id uuid, data jsonb not null, created_at timestamptz default now());
create table seguimientos (id uuid primary key default gen_random_uuid(), empresa_id uuid, data jsonb not null, created_at timestamptz default now());
create table tareas (id uuid primary key default gen_random_uuid(), empresa_id uuid, data jsonb not null, created_at timestamptz default now());
create table alumnos (id uuid primary key default gen_random_uuid(), empresa_id uuid, data jsonb not null, created_at timestamptz default now());
create table convenios (id uuid primary key default gen_random_uuid(), empresa_id uuid, data jsonb not null, created_at timestamptz default now());
create table documentos (id uuid primary key default gen_random_uuid(), owner_type text, owner_id text, name text, mime text, storage_path text, created_at timestamptz default now());
create table historial (id uuid primary key default gen_random_uuid(), type text, text text, entity text, created_at timestamptz default now());
create table usuarios (id uuid primary key default gen_random_uuid(), name text, email text, role text, created_at timestamptz default now());`; const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([schema],{type:"text/sql"})); a.download="bloom-crm-supabase-schema.sql"; a.click();}


function renderDocumentOwnerSelect() {
  const ownerType = $("#documentOwnerType")?.value || "empresa";
  const select = $("#documentOwnerSelect");
  if (!select) return;
  let options = [];
  if (ownerType === "empresa") options = state.empresas.map(e => ({ id: e.id, name: e.nombre_empresa }));
  if (ownerType === "alumno") options = state.alumnos.map(a => ({ id: a.id, name: a.nombre }));
  if (ownerType === "convenio") options = state.convenios.map(c => ({ id: c.id, name: `${c.empresa} · ${c.centro_educativo || "Convenio"}` }));
  select.innerHTML = options.length ? options.map(o => `<option value="${o.id}">${escapeHtml(o.name)}</option>`).join("") : `<option value="">Sin registros</option>`;
}
function resolveDocumentOwner(type, id) {
  if (type === "empresa") {
    const e = state.empresas.find(x => x.id === id);
    return e ? e.nombre_empresa : "";
  }
  if (type === "alumno") {
    const a = state.alumnos.find(x => x.id === id);
    return a ? a.nombre : "";
  }
  if (type === "convenio") {
    const c = state.convenios.find(x => x.id === id);
    return c ? `${c.empresa} · ${c.centro_educativo || "Convenio"}` : "";
  }
  return "";
}
async function addStandaloneDocument(event) {
  event.preventDefault();
  const file = $("#documentFileInput").files[0];
  if (!file) return toast("Selecciona un documento");
  const ownerType = $("#documentOwnerType").value;
  const ownerId = $("#documentOwnerSelect").value;
  const ownerName = resolveDocumentOwner(ownerType, ownerId);
  if (!ownerName) return toast("Crea primero una empresa, alumno o convenio");
  const doc = await fileToData(file);
  const kind = $("#documentKind").value;
  state.documentos = state.documentos || [];
  state.documentos.unshift({
    id: uid(),
    ownerType,
    ownerId,
    ownerName,
    kind,
    status: $("#documentStatus").value,
    label: $("#documentKind").selectedOptions[0]?.textContent || kind,
    notes: $("#documentNotes").value,
    doc,
    createdAt: new Date().toISOString()
  });
  logHistory("documento", `Se subió documento ${doc.name} para ${ownerName}`, ownerName);
  event.target.reset();
  render();
  toast("Documento guardado");
}
window.deleteStandaloneDocument = (id) => {
  if (!confirm("¿Eliminar documento?")) return;
  state.documentos = (state.documentos || []).filter(d => d.id !== id);
  render();
};

/* Events */
document.addEventListener("DOMContentLoaded", () => {
  $$("[data-view]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
  $$("[data-view-jump]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.viewJump)));
  $("#menuBtn")?.addEventListener("click", () => $("#sidebar")?.classList.toggle("open"));
  $("#newCompanyBtn")?.addEventListener("click", () => openCompanyDialog());
  $("#emptyAddCompany")?.addEventListener("click", () => openCompanyDialog());
  $("#quickFollowBtn")?.addEventListener("click", () => showView("seguimiento"));
  $("#csvBtn")?.addEventListener("click", exportCSV);
  $("#exportBtn")?.addEventListener("click", exportJSON);
  $("#importBtn")?.addEventListener("click", () => $("#importInput")?.click());
  $("#importInput")?.addEventListener("change", importJSON);
  $("#documentSearch")?.addEventListener("input", renderDocuments);
  $("#documentTypeFilter")?.addEventListener("change", renderDocuments);
  $("#documentOwnerType")?.addEventListener("change", renderDocumentOwnerSelect);
  $("#documentUploadForm")?.addEventListener("submit", addStandaloneDocument);
  $("#resetBtn")?.addEventListener("click", resetData);
  $("#darkBtn")?.addEventListener("click", () => { state.night=!state.night; render(); });
  $("#globalSearch")?.addEventListener("input", () => { render(); globalSearchAll(); });

  ["sectorFilter","statusFilter","priorityFilter"].forEach((id) => document.addEventListener("change", (e) => { if(e.target.id===id) renderCompanies(); }));
  ["followSearch","followCompanyFilter","followTypeFilter","followPendingFilter"].forEach((id) => {
    document.addEventListener("input", (e) => { if(e.target.id===id) renderFollow(); });
    document.addEventListener("change", (e) => { if(e.target.id===id) renderFollow(); });
  });
  $("#clearFollowFilters")?.addEventListener("click", () => { $("#followSearch").value=""; $("#followCompanyFilter").value="Todos"; $("#followTypeFilter").value="Todos"; $("#followPendingFilter").value="Todos"; renderFollow(); });

  $("#cancelCompany")?.addEventListener("click", () => $("#companyDialog")?.close());
  $("#deleteCompany")?.addEventListener("click", deleteCurrentCompany);
  $("#companyForm")?.addEventListener("submit", saveCompanyFromDialog);

  $("#followForm")?.addEventListener("submit", addFollowFromForm);
  $("#followEditForm")?.addEventListener("submit", saveFollowFromDialog);
  $("#cancelFollowEdit")?.addEventListener("click", () => $("#followDialog")?.close());
  $("#deleteFollowBtn")?.addEventListener("click", () => { if(editingFollowId) window.deleteFollow(editingFollowId); $("#followDialog")?.close(); });

  $("#taskForm")?.addEventListener("submit", addTaskFromForm);
  $("#taskEditForm")?.addEventListener("submit", saveTaskFromDialog);
  $("#cancelTaskEdit")?.addEventListener("click", () => $("#taskDialog")?.close());
  $("#deleteTaskBtn")?.addEventListener("click", () => { if(editingTaskId) window.deleteTask(editingTaskId); $("#taskDialog")?.close(); });

  $("#studentForm")?.addEventListener("submit", addStudentFromForm);
  $("#agreementForm")?.addEventListener("submit", addAgreementFromForm);
  $("#agreementEditForm")?.addEventListener("submit", saveAgreementFromDialog);
  $("#cancelAgreementEdit")?.addEventListener("click", () => $("#agreementDialog")?.close());
  $("#deleteAgreementBtn")?.addEventListener("click", () => { if(editingAgreementId) window.deleteAgreement(editingAgreementId); $("#agreementDialog")?.close(); });
  $("#agreementTemplateBtn")?.addEventListener("click", createAgreementTemplate);
  $("#downloadTemplateBtn")?.addEventListener("click", downloadTemplate);


  $("#contactForm")?.addEventListener("submit", addContactFromForm);
  $("#contactSearch")?.addEventListener("input", renderContacts);
  $("#contactCompanyFilter")?.addEventListener("change", renderContacts);
  $("#emailCompany")?.addEventListener("change", renderEmailContacts);
  $("#generateEmailBtn")?.addEventListener("click", (e) => { e.preventDefault(); generateEmail(); });
  $("#copyEmailBtn")?.addEventListener("click", (e) => { e.preventDefault(); copyEmail(); });
  $("#mailtoBtn")?.addEventListener("click", (e) => { e.preventDefault(); openMailto(); });
  $("#saveEmailFollowBtn")?.addEventListener("click", (e) => { e.preventDefault(); saveEmailAsFollow(); });
  $("#historySearch")?.addEventListener("input", renderHistory);
  $("#historyTypeFilter")?.addEventListener("change", renderHistory);
  $("#csvCompanyInput")?.addEventListener("change", importCompaniesCSV);
  $("#downloadCsvTemplateBtn")?.addEventListener("click", (e) => { e.preventDefault(); downloadCsvTemplate(); });
  $("#reportCsvBtn")?.addEventListener("click", exportReportCSV);
  $("#reportPdfBtn")?.addEventListener("click", exportReportPDF);
  $("#prevMonthBtn")?.addEventListener("click", () => { const [y,m]=(state.calendarMonth||today().slice(0,7)).split("-").map(Number); const d=new Date(y,m-2,1); state.calendarMonth=d.toISOString().slice(0,7); render(); });
  $("#nextMonthBtn")?.addEventListener("click", () => { const [y,m]=(state.calendarMonth||today().slice(0,7)).split("-").map(Number); const d=new Date(y,m,1); state.calendarMonth=d.toISOString().slice(0,7); render(); });


  $("#company360Select")?.addEventListener("change", renderCompany360);
  $("#company360EditBtn")?.addEventListener("click", () => { const c=state.empresas.find(e=>e.id===$("#company360Select").value); if(c) editCompany(c.id); });
  $("#company360FollowBtn")?.addEventListener("click", () => { const c=state.empresas.find(e=>e.id===$("#company360Select").value); if(c) addFollowFor(c.nombre_empresa); });
  $("#company360TaskBtn")?.addEventListener("click", () => { const c=state.empresas.find(e=>e.id===$("#company360Select").value); if(c){showView("tareas"); $("#taskCompany").value=c.nombre_empresa;} });
  $$("#companyTabs button").forEach(btn => btn.addEventListener("click", () => { activeCompanyTab=btn.dataset.companyTab; $$("#companyTabs button").forEach(b=>b.classList.toggle("active", b===btn)); renderCompany360(); }));
  $("#studentEditForm")?.addEventListener("submit", saveStudentFromDialog);
  $("#cancelStudentEdit")?.addEventListener("click", () => $("#studentDialog")?.close());
  $("#deleteStudentBtn")?.addEventListener("click", () => { if(editingStudentId) window.deleteStudent(editingStudentId); $("#studentDialog")?.close(); });
  $("#prevWeekBtn")?.addEventListener("click", () => { const d=new Date(state.weekStart||today()); d.setDate(d.getDate()-7); state.weekStart=d.toISOString().slice(0,10); render(); });
  $("#nextWeekBtn")?.addEventListener("click", () => { const d=new Date(state.weekStart||today()); d.setDate(d.getDate()+7); state.weekStart=d.toISOString().slice(0,10); render(); });
  
  $("#downloadSchemaBtn")?.addEventListener("click", downloadSchemaSQL);


  $("#company360Select")?.addEventListener("change", renderCompany360);
  $$("#companyTabs button").forEach(btn => btn.addEventListener("click", () => { activeCompanyTab = btn.dataset.companyTab; $$("#companyTabs button").forEach(b => b.classList.toggle("active", b === btn)); renderCompany360(); }));
  $("#company360EditBtn")?.addEventListener("click", () => { const c=state.empresas.find(e=>e.id===$("#company360Select").value); if(c) editCompany(c.id); });
  $("#company360CallBtn")?.addEventListener("click", () => setCompanyAction("llamar"));
  $("#company360EmailBtn")?.addEventListener("click", () => setCompanyAction("email"));
  $("#company360MeetingBtn")?.addEventListener("click", () => setCompanyAction("reunión"));
  $("#company360AgreementBtn")?.addEventListener("click", () => setCompanyAction("convenio"));
  $("#company360TaskBtn")?.addEventListener("click", () => setCompanyAction("tarea"));
  $("#prevWeekBtn")?.addEventListener("click", () => { const d=new Date(state.weekStart||today()); d.setDate(d.getDate()-7); state.weekStart=d.toISOString().slice(0,10); render(); });
  $("#nextWeekBtn")?.addEventListener("click", () => { const d=new Date(state.weekStart||today()); d.setDate(d.getDate()+7); state.weekStart=d.toISOString().slice(0,10); render(); });
  $("#documentStatusFilter")?.addEventListener("change", renderDocuments);
  $("#syncSupabaseBtn")?.addEventListener("click", syncToSupabase);
  $("#loadSupabaseBtn")?.addEventListener("click", loadFromSupabase);
  $("#backupExportBtn")?.addEventListener("click", exportJSON);
  $("#backupImportBtn")?.addEventListener("click", () => $("#backupImportInput")?.click());
  $("#backupImportInput")?.addEventListener("change", importJSON);
  $("#backupCsvBtn")?.addEventListener("click", exportCSV);
  $("#backupReportBtn")?.addEventListener("click", exportReportPDF);


  if ($("#supabaseUrl")) $("#supabaseUrl").value = state.supabase?.url || DEFAULT_SUPABASE_URL;
  if ($("#supabaseAnon")) $("#supabaseAnon").value = state.supabase?.anon || DEFAULT_SUPABASE_ANON;

  render();
});

/* Helpers */
function today(){ return new Date().toISOString().slice(0,10); }
function datePlus(days){ return new Date(Date.now()+days*86400000).toISOString().slice(0,10); }
function escapeHtml(value){ return String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#039;"); }
function escapeAttr(value){ return escapeHtml(value).replaceAll("`","&#096;"); }


/* ===== v14 cloud + Excel import patch ===== */
let bloomCloudTimer = null;

function bloomSetCloudStatus(text, cls="") {
  const el = document.querySelector("#cloudStatus");
  if (!el) return;
  el.textContent = text;
  el.className = cls;
}

function bloomCloudClient() {
  if (!state.supabase?.url || !state.supabase?.anon || !window.supabase) return null;
  return window.supabase.createClient(state.supabase.url, state.supabase.anon);
}

const bloomOriginalSaveState = saveState;
saveState = function() {
  bloomOriginalSaveState();
  bloomScheduleCloudSync();
};

function bloomScheduleCloudSync() {
  if (!state.supabase?.url || !state.supabase?.anon) {
    bloomSetCloudStatus("Local", "warn");
    return;
  }
  clearTimeout(bloomCloudTimer);
  bloomSetCloudStatus("Pendiente de nube", "warn");
  bloomCloudTimer = setTimeout(() => syncToSupabase(true), 1500);
}

async function syncToSupabase(silent=false) {
  const client = bloomCloudClient();
  if (!client) {
    bloomSetCloudStatus("Configura nube", "warn");
    if (!silent) toast("Configura Supabase en Ajustes");
    return;
  }
  try {
    bloomSetCloudStatus("Sincronizando...", "warn");
    const payload = { id: "local-main", data: state, updated_at: new Date().toISOString() };
    const { error } = await client.from("bloom_crm_backups").upsert(payload);
    if (error) throw error;
    bloomSetCloudStatus("Nube guardada", "ok");
    if (!silent) toast("Datos guardados en Supabase");
  } catch (error) {
    console.error(error);
    bloomSetCloudStatus("Error nube", "error");
    if (!silent) toast("Error Supabase. Crea la tabla bloom_crm_backups.");
  }
}

async function loadFromSupabase() {
  const client = bloomCloudClient();
  if (!client) {
    bloomSetCloudStatus("Configura nube", "warn");
    toast("Configura Supabase en Ajustes");
    return;
  }
  try {
    bloomSetCloudStatus("Cargando nube...", "warn");
    const { data, error } = await client.from("bloom_crm_backups").select("data").eq("id","local-main").single();
    if (error) throw error;
    if (data?.data) {
      state = data.data;
      localStorage.setItem(KEY, JSON.stringify(state));
      render();
      bloomSetCloudStatus("Nube cargada", "ok");
      toast("Datos cargados desde Supabase");
    }
  } catch (error) {
    console.error(error);
    bloomSetCloudStatus("Sin copia nube", "error");
    toast("No hay copia en Supabase o falta la tabla");
  }
}

function saveSupabaseConfig() {
  state.supabase = {
    url: document.querySelector("#supabaseUrl")?.value.trim() || "",
    anon: document.querySelector("#supabaseAnon")?.value.trim() || "",
    savedAt: new Date().toISOString()
  };
  localStorage.setItem(KEY, JSON.stringify(state));
  bloomSetCloudStatus(state.supabase.url ? "Nube configurada" : "Local", state.supabase.url ? "ok" : "warn");
  toast("Configuración Supabase guardada");
}

function downloadSchemaSQL() {
  const schema = `create table if not exists bloom_crm_backups (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz default now()
);`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([schema], { type: "text/sql" }));
  a.download = "bloom-crm-supabase-schema.sql";
  a.click();
}

function normalizeHeaderV14(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
}
function pickV14(raw, names) {
  const map = {};
  Object.keys(raw).forEach(k => map[normalizeHeaderV14(k)] = raw[k]);
  for (const name of names) {
    const value = map[normalizeHeaderV14(name)];
    if (value !== undefined && value !== null && String(value).trim() !== "") return String(value).trim();
  }
  return "";
}
function normalizeCompanyRowV14(raw) {
  const estado = normalizeHeaderV14(pickV14(raw, ["estado_crm","estado crm","estado","fase"]));
  const prioridad = normalizeHeaderV14(pickV14(raw, ["prioridad","priority"]));
  return {
    nombre_empresa: pickV14(raw, ["nombre_empresa","nombre empresa","empresa","nombre","company","razon social","razón social"]),
    sector: pickV14(raw, ["sector","actividad","categoria","categoría"]),
    subsector: pickV14(raw, ["subsector","sub sector","especialidad"]),
    ciudad: pickV14(raw, ["ciudad","municipio","localidad"]) || "Las Palmas de Gran Canaria",
    isla: pickV14(raw, ["isla"]) || "Gran Canaria",
    web: pickV14(raw, ["web","website","url","pagina web","página web"]),
    fuente: pickV14(raw, ["fuente","origen"]) || "Excel/CSV",
    acepta_practicas: pickV14(raw, ["acepta_practicas","acepta practicas","acepta prácticas","practicas","prácticas"]) || "por confirmar",
    tipo_practicas: pickV14(raw, ["tipo_practicas","tipo practicas","tipo prácticas","tipo"]),
    ciclos_recomendados: pickV14(raw, ["ciclos_recomendados","ciclos recomendados","ciclos","fp","formacion","formación"]),
    plazas_disponibles: Number(pickV14(raw, ["plazas_disponibles","plazas disponibles","plazas","vacantes"]) || 0),
    tutor_asignado: pickV14(raw, ["tutor_asignado","tutor asignado","tutor","responsable"]),
    contacto_nombre: pickV14(raw, ["contacto_nombre","contacto nombre","contacto","persona contacto","persona de contacto"]),
    contacto_email: pickV14(raw, ["contacto_email","contacto email","email","correo","mail","e-mail"]),
    contacto_telefono: pickV14(raw, ["contacto_telefono","contacto telefono","contacto teléfono","telefono","teléfono","tel","phone","movil","móvil"]),
    estado_crm: ["nueva","contactar","contactada","interesada","convenio","activa","descartada"].includes(estado) ? estado : "nueva",
    prioridad: ["alta","media","baja"].includes(prioridad) ? prioridad : "media",
    notas: pickV14(raw, ["notas","observaciones","comentarios","nota"])
  };
}
async function importCompaniesCSV(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    let rows = [];
    const name = file.name.toLowerCase();
    if ((name.endsWith(".xlsx") || name.endsWith(".xls")) && window.XLSX) {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    } else {
      const text = await file.text();
      const parsed = parseCSV(text);
      const headers = parsed[0] || [];
      rows = parsed.slice(1).map(row => {
        const obj = {};
        headers.forEach((h, i) => obj[h] = row[i] || "");
        return obj;
      });
    }
    let imported = 0, skipped = 0;
    rows.forEach(raw => {
      const company = normalizeCompanyRowV14(raw);
      if (!company.nombre_empresa) { skipped++; return; }
      const duplicate = state.empresas.some(e => e.nombre_empresa.trim().toLowerCase() === company.nombre_empresa.trim().toLowerCase());
      if (duplicate) { skipped++; return; }
      state.empresas.unshift({ id: uid(), ...company });
      imported++;
    });
    logHistory("empresa", `Importación Excel/CSV: ${imported} empresas añadidas, ${skipped} omitidas`, "Importación");
    event.target.value = "";
    render();
    toast(`Importadas ${imported} empresas. Omitidas ${skipped}.`);
  } catch (error) {
    console.error(error);
    toast("No se pudo importar. Revisa el Excel/CSV.");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelector("#cloudSetupBtn")?.addEventListener("click", () => { showView("ajustes"); document.querySelector("#supabaseUrl")?.focus(); });
  document.querySelector("#cloudSyncNowBtn")?.addEventListener("click", () => syncToSupabase(false));
  document.querySelector("#cloudLoadNowBtn")?.addEventListener("click", loadFromSupabase);
  document.querySelector("#syncSupabaseBtn")?.addEventListener("click", () => syncToSupabase(false));
  document.querySelector("#loadSupabaseBtn")?.addEventListener("click", loadFromSupabase);
  document.querySelector("#saveSupabaseBtn")?.addEventListener("click", saveSupabaseConfig);
  document.querySelector("#downloadSchemaBtn")?.addEventListener("click", downloadSchemaSQL);
  document.querySelector("#openImportGuideBtn")?.addEventListener("click", () => document.querySelector("#importGuideDialog")?.showModal());
  bloomSetCloudStatus(state.supabase?.url ? "Nube configurada" : "Local", state.supabase?.url ? "ok" : "warn");
});


/* ===== v16 GitHub Pages Supabase REST fix ===== */
async function supabaseRestUpsertBackup() {
  const url = state.supabase?.url || DEFAULT_SUPABASE_URL;
  const key = state.supabase?.anon || DEFAULT_SUPABASE_ANON;
  if (!url || !key) throw new Error("Supabase no configurado");

  const response = await fetch(`${url}/rest/v1/bloom_crm_backups`, {
    method: "POST",
    headers: {
      "apikey": key,
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json",
      "Prefer": "resolution=merge-duplicates,return=minimal"
    },
    body: JSON.stringify({
      id: "local-main",
      data: state,
      updated_at: new Date().toISOString()
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase save failed ${response.status}: ${text}`);
  }
}

async function supabaseRestLoadBackup() {
  const url = state.supabase?.url || DEFAULT_SUPABASE_URL;
  const key = state.supabase?.anon || DEFAULT_SUPABASE_ANON;
  if (!url || !key) throw new Error("Supabase no configurado");

  const response = await fetch(`${url}/rest/v1/bloom_crm_backups?id=eq.local-main&select=data`, {
    method: "GET",
    headers: {
      "apikey": key,
      "Authorization": `Bearer ${key}`,
      "Accept": "application/json"
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase load failed ${response.status}: ${text}`);
  }

  const rows = await response.json();
  return rows?.[0]?.data || null;
}

// Override cloud functions to avoid CDN/cache issues on GitHub Pages
syncToSupabase = async function(silent=false) {
  try {
    bloomSetCloudStatus?.("Sincronizando...", "warn");
    await supabaseRestUpsertBackup();
    bloomSetCloudStatus?.("Nube guardada", "ok");
    if (!silent) toast("Datos guardados en Supabase");
  } catch (error) {
    console.error(error);
    bloomSetCloudStatus?.("Error nube", "error");
    if (!silent) toast("Error guardando en Supabase. Revisa tabla/policies.");
  }
};

loadFromSupabase = async function() {
  try {
    bloomSetCloudStatus?.("Cargando nube...", "warn");
    const data = await supabaseRestLoadBackup();
    if (data) {
      state = data;
      localStorage.setItem(KEY, JSON.stringify(state));
      render();
      bloomSetCloudStatus?.("Nube cargada", "ok");
      toast("Datos cargados desde Supabase");
    } else {
      bloomSetCloudStatus?.("Sin copia nube", "warn");
      toast("No hay datos guardados todavía");
    }
  } catch (error) {
    console.error(error);
    bloomSetCloudStatus?.("Error nube", "error");
    toast("Error cargando Supabase. Revisa tabla/policies.");
  }
};



document.addEventListener("DOMContentLoaded", () => {
  document.querySelector("#diagnoseCloudBtn")?.addEventListener("click", async () => {
    try {
      await supabaseRestUpsertBackup();
      toast("Diagnóstico OK: GitHub puede escribir en Supabase");
      alert("Diagnóstico OK: la página puede escribir en Supabase.");
    } catch (error) {
      console.error(error);
      alert("Error nube: " + error.message + "\n\nComprueba que la tabla bloom_crm_backups existe y que las policies permiten anon insert/update/select.");
    }
  });
});



/* ===== v17 auto cloud load for mobile/first device ===== */
const BLOOM_BACKUP_ID = "local-main";

async function bloomHasCloudData() {
  try {
    const url = state.supabase?.url || DEFAULT_SUPABASE_URL;
    const key = state.supabase?.anon || DEFAULT_SUPABASE_ANON;
    const response = await fetch(`${url}/rest/v1/bloom_crm_backups?id=eq.${BLOOM_BACKUP_ID}&select=id`, {
      headers: { "apikey": key, "Authorization": `Bearer ${key}`, "Accept": "application/json" }
    });
    if (!response.ok) return false;
    const rows = await response.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

async function bloomAutoLoadCloudIfEmpty() {
  const localHasData =
    (state.empresas && state.empresas.length) ||
    (state.alumnos && state.alumnos.length) ||
    (state.convenios && state.convenios.length) ||
    (state.seguimientos && state.seguimientos.length) ||
    (state.tareas && state.tareas.length);

  if (localHasData) return;

  const url = state.supabase?.url || DEFAULT_SUPABASE_URL;
  const key = state.supabase?.anon || DEFAULT_SUPABASE_ANON;
  if (!url || !key) return;

  try {
    bloomSetCloudStatus?.("Buscando nube...", "warn");
    const data = await supabaseRestLoadBackup();
    if (data) {
      state = data;
      if (!state.supabase) state.supabase = { url, anon: key };
      localStorage.setItem(KEY, JSON.stringify(state));
      render();
      bloomSetCloudStatus?.("Nube cargada", "ok");
      toast("Datos cargados automáticamente desde Supabase");
    } else {
      bloomSetCloudStatus?.("Nube vacía", "warn");
    }
  } catch (error) {
    console.error("Auto cloud load failed", error);
    bloomSetCloudStatus?.("No se pudo cargar nube", "error");
  }
}

// Override REST helpers with fixed backup ID and clearer errors
supabaseRestUpsertBackup = async function() {
  const url = state.supabase?.url || DEFAULT_SUPABASE_URL;
  const key = state.supabase?.anon || DEFAULT_SUPABASE_ANON;
  if (!url || !key) throw new Error("Supabase no configurado");

  const response = await fetch(`${url}/rest/v1/bloom_crm_backups`, {
    method: "POST",
    headers: {
      "apikey": key,
      "Authorization": `Bearer ${key}`,
      "Content-Type": "application/json",
      "Prefer": "resolution=merge-duplicates,return=representation"
    },
    body: JSON.stringify({
      id: BLOOM_BACKUP_ID,
      data: state,
      updated_at: new Date().toISOString()
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase save failed ${response.status}: ${text}`);
  }
};

supabaseRestLoadBackup = async function() {
  const url = state.supabase?.url || DEFAULT_SUPABASE_URL;
  const key = state.supabase?.anon || DEFAULT_SUPABASE_ANON;
  if (!url || !key) throw new Error("Supabase no configurado");

  const response = await fetch(`${url}/rest/v1/bloom_crm_backups?id=eq.${BLOOM_BACKUP_ID}&select=data`, {
    method: "GET",
    headers: {
      "apikey": key,
      "Authorization": `Bearer ${key}`,
      "Accept": "application/json"
    }
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase load failed ${response.status}: ${text}`);
  }

  const rows = await response.json();
  return rows?.[0]?.data || null;
};

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(bloomAutoLoadCloudIfEmpty, 900);
});
