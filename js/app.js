import { isFirebaseConfigured } from "./firebase-config.js";
import {
  validateAuthInputs,
  mapAuthError,
  subscribeToAuthState,
  signInUser,
  signUpUser,
  signOutUser
} from "./auth.js";
import {
  subscribeToUserApplications,
  createApplication,
  updateApplication,
  updateApplicationStatus,
  deleteApplication
} from "./db.js";
import {
  showToast,
  sanitizeHttpUrl,
  renderKpis,
  renderStatusCounts,
  renderTableView,
  renderKanbanView,
  exportApplicationsToCsv
} from "./ui.js";

// =========================================================
// Application State
// =========================================================
const state = {
  authMode: "signin", // "signin" | "signup"
  currentUser: null,
  applications: [],
  unsubscribeApps: null,
  searchQuery: "",
  statusFilter: "All",
  workModeFilter: "All",
  activeView: "table", // "table" | "kanban"
  pendingDeleteId: null
};

// =========================================================
// DOM Elements
// =========================================================
const authLoadingEl = document.getElementById("auth-loading");
const authViewEl = document.getElementById("auth-view");
const appViewEl = document.getElementById("app-view");
const configWarningEl = document.getElementById("config-warning");

const tabSignIn = document.getElementById("tab-signin");
const tabSignUp = document.getElementById("tab-signup");
const authForm = document.getElementById("auth-form");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const authEmailError = document.getElementById("auth-email-error");
const authPasswordError = document.getElementById("auth-password-error");
const authErrorBanner = document.getElementById("auth-error");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const togglePasswordBtn = document.getElementById("toggle-password");

const userEmailBadge = document.getElementById("user-email-badge");
const btnSignOut = document.getElementById("btn-signout");
const btnAddApp = document.getElementById("btn-add-app");
const btnEmptyAdd = document.getElementById("btn-empty-add");
const btnExportCsv = document.getElementById("btn-export-csv");

const searchInput = document.getElementById("search-input");
const workModeFilterSelect = document.getElementById("work-mode-filter");
const statusPillsContainer = document.getElementById("status-pills");
const btnViewTable = document.getElementById("btn-view-table");
const btnViewKanban = document.getElementById("btn-view-kanban");

const emptyStateEl = document.getElementById("empty-state");
const emptyStateTitle = document.getElementById("empty-state-title");
const emptyStateDesc = document.getElementById("empty-state-desc");
const tableViewEl = document.getElementById("table-view");
const kanbanViewEl = document.getElementById("kanban-view");

// Add/Edit Modal Elements
const appModal = document.getElementById("app-modal");
const modalTitle = document.getElementById("modal-title");
const modalCloseBtn = document.getElementById("modal-close-btn");
const modalCancelBtn = document.getElementById("modal-cancel-btn");
const modalSaveBtn = document.getElementById("modal-save-btn");
const applicationForm = document.getElementById("application-form");
const appIdInput = document.getElementById("app-id");
const appCompanyInput = document.getElementById("app-company");
const appRoleInput = document.getElementById("app-role");
const appLocationInput = document.getElementById("app-location");
const appWorkModeInput = document.getElementById("app-work-mode");
const appStatusInput = document.getElementById("app-status");
const appDateInput = document.getElementById("app-date");
const appUrlInput = document.getElementById("app-url");
const appNotesInput = document.getElementById("app-notes");
const appCompanyError = document.getElementById("app-company-error");
const appRoleError = document.getElementById("app-role-error");
const appUrlError = document.getElementById("app-url-error");

// Delete Modal Elements
const deleteModal = document.getElementById("delete-modal");
const deleteConfirmText = document.getElementById("delete-confirm-text");
const deleteCloseBtn = document.getElementById("delete-close-btn");
const deleteCancelBtn = document.getElementById("delete-cancel-btn");
const deleteConfirmBtn = document.getElementById("delete-confirm-btn");

// =========================================================
// Auth View Logic
// =========================================================
if (!isFirebaseConfigured) {
  configWarningEl.classList.remove("hidden");
}

function clearAuthErrors() {
  authErrorBanner.classList.add("hidden");
  authErrorBanner.textContent = "";
  authEmailError.classList.add("hidden");
  authPasswordError.classList.add("hidden");
  authEmailInput.classList.remove("input-invalid");
  authPasswordInput.classList.remove("input-invalid");
}

function setAuthMode(mode) {
  state.authMode = mode;
  clearAuthErrors();

  const isSignIn = mode === "signin";
  tabSignIn.classList.toggle("active", isSignIn);
  tabSignIn.setAttribute("aria-selected", String(isSignIn));
  tabSignUp.classList.toggle("active", !isSignIn);
  tabSignUp.setAttribute("aria-selected", String(!isSignIn));

  authPasswordInput.setAttribute("autocomplete", isSignIn ? "current-password" : "new-password");
  authSubmitBtn.textContent = isSignIn ? "Sign In" : "Create Account";
}

tabSignIn.addEventListener("click", () => setAuthMode("signin"));
tabSignUp.addEventListener("click", () => setAuthMode("signup"));

togglePasswordBtn.addEventListener("click", () => {
  const isHidden = authPasswordInput.type === "password";
  authPasswordInput.type = isHidden ? "text" : "password";
  togglePasswordBtn.setAttribute("aria-pressed", String(isHidden));
  togglePasswordBtn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
  togglePasswordBtn.querySelector(".icon-eye").classList.toggle("hidden", isHidden);
  togglePasswordBtn.querySelector(".icon-eye-off").classList.toggle("hidden", !isHidden);
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthErrors();

  const email = authEmailInput.value;
  const password = authPasswordInput.value;
  const validation = validateAuthInputs(email, password);

  if (!validation.valid) {
    if (validation.emailError) {
      authEmailError.textContent = validation.emailError;
      authEmailError.classList.remove("hidden");
      authEmailInput.classList.add("input-invalid");
    }
    if (validation.passwordError) {
      authPasswordError.textContent = validation.passwordError;
      authPasswordError.classList.remove("hidden");
      authPasswordInput.classList.add("input-invalid");
    }
    return;
  }

  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = state.authMode === "signin" ? "Signing in..." : "Creating account...";

  try {
    if (state.authMode === "signin") {
      await signInUser(email, password);
    } else {
      await signUpUser(email, password);
    }
    authForm.reset();
  } catch (error) {
    authErrorBanner.textContent = mapAuthError(error);
    authErrorBanner.classList.remove("hidden");
  } finally {
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = state.authMode === "signin" ? "Sign In" : "Create Account";
  }
});

btnSignOut.addEventListener("click", async () => {
  try {
    await signOutUser();
    showToast("Signed out successfully.");
  } catch {
    showToast("Could not sign out. Please try again.", "error");
  }
});

// =========================================================
// Filtering & Rendering Pipeline
// =========================================================
function getFilteredApplications() {
  const queryText = state.searchQuery.trim().toLowerCase();

  return state.applications.filter((app) => {
    if (state.statusFilter !== "All" && app.status !== state.statusFilter) {
      return false;
    }
    if (state.workModeFilter !== "All" && app.workMode !== state.workModeFilter) {
      return false;
    }
    if (queryText) {
      const haystack = `${app.company || ""} ${app.role || ""} ${app.location || ""}`.toLowerCase();
      if (!haystack.includes(queryText)) {
        return false;
      }
    }
    return true;
  });
}

const crudHandlers = {
  onStatusChange: async (id, newStatus) => {
    try {
      await updateApplicationStatus(id, newStatus);
      showToast(`Moved to ${newStatus}.`, "success");
    } catch {
      showToast("Failed to update status.", "error");
      renderDashboard();
    }
  },
  onEdit: (app) => openAppModal(app),
  onDelete: (app) => openDeleteModal(app)
};

function renderDashboard() {
  renderKpis(state.applications);
  renderStatusCounts(state.applications);

  const filtered = getFilteredApplications();
  const hasAnyApps = state.applications.length > 0;
  const hasFilteredApps = filtered.length > 0;

  if (!hasFilteredApps) {
    tableViewEl.classList.add("hidden");
    kanbanViewEl.classList.add("hidden");
    emptyStateEl.classList.remove("hidden");

    if (!hasAnyApps) {
      emptyStateTitle.textContent = "No applications yet";
      emptyStateDesc.textContent = "Start tracking your internship and job search by adding your first application.";
      btnEmptyAdd.classList.remove("hidden");
    } else {
      emptyStateTitle.textContent = "No matching applications";
      emptyStateDesc.textContent = "Try adjusting your search query, status pill, or work mode filter.";
      btnEmptyAdd.classList.add("hidden");
    }
    return;
  }

  emptyStateEl.classList.add("hidden");

  if (state.activeView === "table") {
    tableViewEl.classList.remove("hidden");
    kanbanViewEl.classList.add("hidden");
    renderTableView(filtered, crudHandlers);
  } else {
    tableViewEl.classList.add("hidden");
    kanbanViewEl.classList.remove("hidden");
    renderKanbanView(filtered, crudHandlers);
  }
}

// =========================================================
// Filter, Search & View Event Listeners
// =========================================================
searchInput.addEventListener("input", (e) => {
  state.searchQuery = e.target.value;
  renderDashboard();
});

workModeFilterSelect.addEventListener("change", (e) => {
  state.workModeFilter = e.target.value;
  renderDashboard();
});

statusPillsContainer.addEventListener("click", (e) => {
  const pill = e.target.closest(".pill");
  if (!pill) return;

  state.statusFilter = pill.dataset.status || "All";
  statusPillsContainer.querySelectorAll(".pill").forEach((btn) => {
    btn.classList.toggle("active", btn === pill);
  });
  renderDashboard();
});

function setViewMode(view) {
  state.activeView = view;
  const isTable = view === "table";
  btnViewTable.classList.toggle("active", isTable);
  btnViewTable.setAttribute("aria-pressed", String(isTable));
  btnViewKanban.classList.toggle("active", !isTable);
  btnViewKanban.setAttribute("aria-pressed", String(!isTable));
  renderDashboard();
}

btnViewTable.addEventListener("click", () => setViewMode("table"));
btnViewKanban.addEventListener("click", () => setViewMode("kanban"));

btnExportCsv.addEventListener("click", () => {
  const filtered = getFilteredApplications();
  if (filtered.length === 0) {
    showToast("No applications to export for the current filter.", "error");
    return;
  }
  exportApplicationsToCsv(filtered);
  showToast(`Exported ${filtered.length} application${filtered.length === 1 ? "" : "s"} to CSV.`, "success");
});

// =========================================================
// Add / Edit Application Modal
// =========================================================
function clearAppFormErrors() {
  appCompanyError.classList.add("hidden");
  appRoleError.classList.add("hidden");
  appUrlError.classList.add("hidden");
  appCompanyInput.classList.remove("input-invalid");
  appRoleInput.classList.remove("input-invalid");
  appUrlInput.classList.remove("input-invalid");
}

function openAppModal(app = null) {
  clearAppFormErrors();
  applicationForm.reset();

  if (app) {
    modalTitle.textContent = "Edit Application";
    modalSaveBtn.textContent = "Save Changes";
    appIdInput.value = app.id;
    appCompanyInput.value = app.company || "";
    appRoleInput.value = app.role || "";
    appLocationInput.value = app.location || "";
    appWorkModeInput.value = app.workMode || "Remote";
    appStatusInput.value = app.status || "Applied";
    appDateInput.value = app.appliedDate || "";
    appUrlInput.value = app.jobUrl || "";
    appNotesInput.value = app.notes || "";
  } else {
    modalTitle.textContent = "Add Application";
    modalSaveBtn.textContent = "Save Application";
    appIdInput.value = "";
    appWorkModeInput.value = "Remote";
    appStatusInput.value = "Applied";
    appDateInput.value = new Date().toISOString().slice(0, 10);
  }

  appModal.classList.remove("hidden");
  appCompanyInput.focus();
}

function closeAppModal() {
  appModal.classList.add("hidden");
}

btnAddApp.addEventListener("click", () => openAppModal(null));
btnEmptyAdd.addEventListener("click", () => openAppModal(null));
modalCloseBtn.addEventListener("click", closeAppModal);
modalCancelBtn.addEventListener("click", closeAppModal);
appModal.addEventListener("click", (e) => {
  if (e.target === appModal) closeAppModal();
});

applicationForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAppFormErrors();

  const company = appCompanyInput.value.trim();
  const role = appRoleInput.value.trim();
  const rawUrl = appUrlInput.value.trim();

  let hasError = false;
  if (!company) {
    appCompanyError.textContent = "Company name is required.";
    appCompanyError.classList.remove("hidden");
    appCompanyInput.classList.add("input-invalid");
    hasError = true;
  }
  if (!role) {
    appRoleError.textContent = "Role title is required.";
    appRoleError.classList.remove("hidden");
    appRoleInput.classList.add("input-invalid");
    hasError = true;
  }
  if (rawUrl && !sanitizeHttpUrl(rawUrl)) {
    appUrlError.textContent = "Please enter a valid http:// or https:// URL.";
    appUrlError.classList.remove("hidden");
    appUrlInput.classList.add("input-invalid");
    hasError = true;
  }

  if (hasError) return;

  const payload = {
    company,
    role,
    location: appLocationInput.value.trim(),
    workMode: appWorkModeInput.value,
    status: appStatusInput.value,
    appliedDate: appDateInput.value,
    jobUrl: rawUrl,
    notes: appNotesInput.value.trim()
  };

  const existingId = appIdInput.value;
  modalSaveBtn.disabled = true;
  modalSaveBtn.textContent = "Saving...";

  try {
    if (existingId) {
      await updateApplication(existingId, payload);
      showToast("Application updated.", "success");
    } else {
      await createApplication(payload);
      showToast("Application added.", "success");
    }
    closeAppModal();
  } catch {
    showToast("Failed to save application. Check your Firestore rules or connection.", "error");
  } finally {
    modalSaveBtn.disabled = false;
    modalSaveBtn.textContent = existingId ? "Save Changes" : "Save Application";
  }
});

// =========================================================
// Delete Confirmation Modal
// =========================================================
function openDeleteModal(app) {
  state.pendingDeleteId = app.id;
  deleteConfirmText.textContent = `Are you sure you want to delete "${app.company} — ${app.role}"? This action cannot be undone.`;
  deleteModal.classList.remove("hidden");
  deleteConfirmBtn.focus();
}

function closeDeleteModal() {
  state.pendingDeleteId = null;
  deleteModal.classList.add("hidden");
}

deleteCloseBtn.addEventListener("click", closeDeleteModal);
deleteCancelBtn.addEventListener("click", closeDeleteModal);
deleteModal.addEventListener("click", (e) => {
  if (e.target === deleteModal) closeDeleteModal();
});

deleteConfirmBtn.addEventListener("click", async () => {
  if (!state.pendingDeleteId) return;
  const targetId = state.pendingDeleteId;

  deleteConfirmBtn.disabled = true;
  deleteConfirmBtn.textContent = "Deleting...";

  try {
    await deleteApplication(targetId);
    showToast("Application deleted.", "success");
    closeDeleteModal();
  } catch {
    showToast("Failed to delete application.", "error");
  } finally {
    deleteConfirmBtn.disabled = false;
    deleteConfirmBtn.textContent = "Delete";
  }
});

// Close modals on Escape key
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!appModal.classList.contains("hidden")) closeAppModal();
    if (!deleteModal.classList.contains("hidden")) closeDeleteModal();
  }
});

// =========================================================
// Firebase Auth State Bootstrap
// =========================================================
subscribeToAuthState((user) => {
  authLoadingEl.classList.add("hidden");

  if (state.unsubscribeApps) {
    state.unsubscribeApps();
    state.unsubscribeApps = null;
  }

  state.currentUser = user;

  if (!user) {
    state.applications = [];
    appViewEl.classList.add("hidden");
    authViewEl.classList.remove("hidden");
    return;
  }

  userEmailBadge.textContent = user.email || "Signed in";
  authViewEl.classList.add("hidden");
  appViewEl.classList.remove("hidden");

  state.unsubscribeApps = subscribeToUserApplications(
    user.uid,
    (applications) => {
      state.applications = applications;
      renderDashboard();
    },
    () => {
      showToast("Unable to load applications. Check Firestore rules and config.", "error");
    }
  );
});
