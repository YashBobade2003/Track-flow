import { VALID_STATUSES } from "./db.js";

/**
 * Escapes HTML special characters to prevent XSS when building markup.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Validates and returns a safe http/https URL or empty string.
 * @param {string} rawUrl
 * @returns {string}
 */
export function sanitizeHttpUrl(rawUrl) {
  if (!rawUrl || !rawUrl.trim()) return "";
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Displays a temporary toast notification.
 * @param {string} message
 * @param {"info" | "success" | "error"} [type]
 */
export function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "success" ? "toast-success" : type === "error" ? "toast-error" : ""}`.trim();
  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3500);
}

/**
 * Computes live KPI metrics from the user's applications.
 * @param {Array<Record<string, any>>} applications
 */
export function computeKpis(applications) {
  const total = applications.length;
  const interviews = applications.filter((app) => app.status === "Interview").length;
  const offers = applications.filter((app) => app.status === "Offer").length;

  const nonWishlist = applications.filter((app) => app.status !== "Wishlist");
  const responded = nonWishlist.filter(
    (app) => app.status === "Interview" || app.status === "Offer"
  ).length;
  const responseRate =
    nonWishlist.length > 0 ? Math.round((responded / nonWishlist.length) * 100) : 0;

  return { total, interviews, offers, responseRate };
}

/**
 * Renders the 4 KPI cards.
 * @param {Array<Record<string, any>>} applications
 */
export function renderKpis(applications) {
  const { total, interviews, offers, responseRate } = computeKpis(applications);
  document.getElementById("kpi-total").textContent = String(total);
  document.getElementById("kpi-interviews").textContent = String(interviews);
  document.getElementById("kpi-offers").textContent = String(offers);
  document.getElementById("kpi-response-rate").textContent = `${responseRate}%`;
}

/**
 * Updates the count badges on the status filter pills.
 * @param {Array<Record<string, any>>} applications
 */
export function renderStatusCounts(applications) {
  const counts = { All: applications.length };
  for (const status of VALID_STATUSES) {
    counts[status] = 0;
  }
  for (const app of applications) {
    if (Object.prototype.hasOwnProperty.call(counts, app.status)) {
      counts[app.status] += 1;
    }
  }

  const pills = document.querySelectorAll("#status-pills .pill");
  pills.forEach((pill) => {
    const status = pill.dataset.status;
    const countEl = pill.querySelector(".pill-count");
    if (countEl && status && Object.prototype.hasOwnProperty.call(counts, status)) {
      countEl.textContent = String(counts[status]);
    }
  });
}

function buildStatusOptions(selectedStatus) {
  return VALID_STATUSES.map(
    (status) =>
      `<option value="${escapeHtml(status)}"${status === selectedStatus ? " selected" : ""}>${escapeHtml(status)}</option>`
  ).join("");
}

/**
 * Renders the Table view.
 * @param {Array<Record<string, any>>} applications
 * @param {{
 *   onStatusChange: (id: string, status: string) => void,
 *   onEdit: (app: Record<string, any>) => void,
 *   onDelete: (app: Record<string, any>) => void
 * }} handlers
 */
export function renderTableView(applications, handlers) {
  const tbody = document.getElementById("table-body");
  tbody.innerHTML = "";

  const fragment = document.createDocumentFragment();

  for (const app of applications) {
    const tr = document.createElement("tr");
    const safeUrl = sanitizeHttpUrl(app.jobUrl);

    const linkHtml = safeUrl
      ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="job-link" title="Open job posting" aria-label="Open job posting for ${escapeHtml(app.company)}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
        </a>`
      : "";

    tr.innerHTML = `
      <td class="company-cell">${escapeHtml(app.company)}</td>
      <td>
        <div class="role-cell">
          <span>${escapeHtml(app.role)}</span>
          ${linkHtml}
        </div>
      </td>
      <td>${app.location ? escapeHtml(app.location) : "—"}</td>
      <td><span class="badge badge-mode">${escapeHtml(app.workMode || "Remote")}</span></td>
      <td>
        <select class="inline-status-select status-${escapeHtml(app.status)}" aria-label="Status for ${escapeHtml(app.company)}">
          ${buildStatusOptions(app.status)}
        </select>
      </td>
      <td>${app.appliedDate ? escapeHtml(app.appliedDate) : "—"}</td>
      <td class="col-actions">
        <div class="row-actions">
          <button type="button" class="icon-btn btn-edit" title="Edit application" aria-label="Edit ${escapeHtml(app.company)}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button type="button" class="icon-btn icon-btn-danger btn-delete" title="Delete application" aria-label="Delete ${escapeHtml(app.company)}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      </td>
    `;

    const statusSelect = tr.querySelector(".inline-status-select");
    statusSelect.addEventListener("change", (e) => {
      handlers.onStatusChange(app.id, e.target.value);
    });

    tr.querySelector(".btn-edit").addEventListener("click", () => handlers.onEdit(app));
    tr.querySelector(".btn-delete").addEventListener("click", () => handlers.onDelete(app));

    fragment.appendChild(tr);
  }

  tbody.appendChild(fragment);
}

/**
 * Renders the Kanban board view with drag-and-drop and quick-move support.
 * @param {Array<Record<string, any>>} applications
 * @param {{
 *   onStatusChange: (id: string, status: string) => void,
 *   onEdit: (app: Record<string, any>) => void,
 *   onDelete: (app: Record<string, any>) => void
 * }} handlers
 */
export function renderKanbanView(applications, handlers) {
  const board = document.getElementById("kanban-view");
  board.innerHTML = "";

  const fragment = document.createDocumentFragment();

  for (const status of VALID_STATUSES) {
    const columnApps = applications.filter((app) => app.status === status);

    const column = document.createElement("div");
    column.className = "kanban-column";
    column.dataset.status = status;

    column.innerHTML = `
      <div class="kanban-column-header">
        <div class="kanban-column-title">
          <span class="badge status-${escapeHtml(status)}">${escapeHtml(status)}</span>
        </div>
        <span class="kanban-count">${columnApps.length}</span>
      </div>
      <div class="kanban-cards"></div>
    `;

    const cardsContainer = column.querySelector(".kanban-cards");

    // Drag-and-drop column target handlers
    column.addEventListener("dragover", (e) => {
      e.preventDefault();
      column.classList.add("drag-over");
    });

    column.addEventListener("dragleave", (e) => {
      if (!column.contains(e.relatedTarget)) {
        column.classList.remove("drag-over");
      }
    });

    column.addEventListener("drop", (e) => {
      e.preventDefault();
      column.classList.remove("drag-over");
      const draggedId = e.dataTransfer.getData("text/plain");
      const sourceStatus = e.dataTransfer.getData("application/x-status");
      if (draggedId && sourceStatus !== status) {
        handlers.onStatusChange(draggedId, status);
      }
    });

    for (const app of columnApps) {
      const card = document.createElement("article");
      card.className = "kanban-card";
      card.draggable = true;
      card.dataset.id = app.id;

      const safeUrl = sanitizeHttpUrl(app.jobUrl);
      const linkHtml = safeUrl
        ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="job-link" title="Open job posting" aria-label="Open job posting">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </a>`
        : "";

      card.innerHTML = `
        <div class="kanban-card-top">
          <span class="kanban-company">${escapeHtml(app.company)}</span>
          ${linkHtml}
        </div>
        <div class="kanban-role">${escapeHtml(app.role)}</div>
        <div class="kanban-meta">
          <span>${app.location ? escapeHtml(app.location) : "Location N/A"} · ${escapeHtml(app.workMode || "Remote")}</span>
          <span>${app.appliedDate ? escapeHtml(app.appliedDate) : ""}</span>
        </div>
        <div class="kanban-card-footer">
          <select class="kanban-move-select" aria-label="Move ${escapeHtml(app.company)} to stage">
            ${buildStatusOptions(app.status)}
          </select>
          <div class="row-actions">
            <button type="button" class="icon-btn btn-edit" title="Edit application" aria-label="Edit ${escapeHtml(app.company)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
            <button type="button" class="icon-btn icon-btn-danger btn-delete" title="Delete application" aria-label="Delete ${escapeHtml(app.company)}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </div>
      `;

      card.addEventListener("dragstart", (e) => {
        card.classList.add("dragging");
        e.dataTransfer.setData("text/plain", app.id);
        e.dataTransfer.setData("application/x-status", app.status);
        e.dataTransfer.effectAllowed = "move";
      });

      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
      });

      card.querySelector(".kanban-move-select").addEventListener("change", (e) => {
        handlers.onStatusChange(app.id, e.target.value);
      });

      card.querySelector(".btn-edit").addEventListener("click", () => handlers.onEdit(app));
      card.querySelector(".btn-delete").addEventListener("click", () => handlers.onDelete(app));

      cardsContainer.appendChild(card);
    }

    fragment.appendChild(column);
  }

  board.appendChild(fragment);
}

/**
 * Escapes a single CSV field according to RFC 4180 and neutralizes formula injection.
 * @param {string} raw
 * @returns {string}
 */
function formatCsvCell(raw) {
  let str = String(raw ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Exports the provided applications array as a downloadable CSV file.
 * @param {Array<Record<string, any>>} applications
 */
export function exportApplicationsToCsv(applications) {
  const headers = [
    "Company",
    "Role",
    "Location",
    "Work Mode",
    "Status",
    "Applied Date",
    "Job URL",
    "Notes"
  ];

  const rows = applications.map((app) =>
    [
      app.company,
      app.role,
      app.location,
      app.workMode,
      app.status,
      app.appliedDate,
      app.jobUrl,
      app.notes
    ]
      .map(formatCsvCell)
      .join(",")
  );

  const csvContent = [headers.map(formatCsvCell).join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const today = new Date().toISOString().slice(0, 10);
  const link = document.createElement("a");
  link.href = url;
  link.download = `applications-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
