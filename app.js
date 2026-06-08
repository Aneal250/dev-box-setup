(function () {
  const STORAGE_KEY = "machine-setup-mvp";
  const catalog = window.SETUP_CATALOG;
  if (!catalog || !catalog.categories) {
    console.error("SETUP_CATALOG missing — load data.js first.");
    return;
  }

  const VALID_MACHINE_TYPES = ["mac", "linux", "windows"];
  const DEFAULT_ROLE = "software-engineer";
  const LEGACY_DEFAULT_NAMES = ["New Mac setup", "New Linux setup", "New Windows setup"];

  const roles = catalog.roles || [];
  const validRoleIds = roles.map((r) => r.id);

  function getRoleLabel(roleId) {
    const role = roles.find((r) => r.id === roleId);
    return role ? role.label : roleId;
  }

  function getMachineLabel(machineType) {
    if (machineType === "mac") return "Mac";
    if (machineType === "linux") return "Linux";
    if (machineType === "windows") return "Windows";
    return machineType;
  }

  function getDefaultSetupName(role, machineType) {
    const roleLabel = getRoleLabel(
      validRoleIds.includes(role) ? role : DEFAULT_ROLE
    );
    return `${roleLabel} — ${getMachineLabel(machineType)} setup`;
  }

  function allDefaultSetupNames() {
    const names = [...LEGACY_DEFAULT_NAMES];
    const roleList = validRoleIds.length ? validRoleIds : [DEFAULT_ROLE];
    roleList.forEach((role) => {
      VALID_MACHINE_TYPES.forEach((machine) => {
        names.push(getDefaultSetupName(role, machine));
      });
    });
    return names;
  }

  function isDefaultSetupName(name) {
    return allDefaultSetupNames().includes(name);
  }

  function allItemIds() {
    const ids = [];
    catalog.categories.forEach((cat) => {
      (cat.items || []).forEach((item) => ids.push(item.id));
    });
    return ids;
  }

  function validateCatalog() {
    const seen = new Set();
    catalog.categories.forEach((cat) => {
      (cat.items || []).forEach((item) => {
        if (!item.id) console.warn("Catalog item missing id in", cat.id);
        else if (seen.has(item.id)) console.warn("Duplicate catalog item id:", item.id);
        else seen.add(item.id);
        if (item.roles) {
          item.roles.forEach((r) => {
            if (!validRoleIds.includes(r)) {
              console.warn(`Item ${item.id} references unknown role: ${r}`);
            }
          });
        }
      });
    });
  }
  validateCatalog();

  function pruneDone(done, catalogVersion) {
    const validIds = new Set(allItemIds());
    const pruned = {};
    Object.keys(done || {}).forEach((id) => {
      if (validIds.has(id)) pruned[id] = true;
    });
    return { done: pruned, catalogVersion };
  }

  function loadState() {
    const catalogVersion = catalog.version || 1;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const machineType = "mac";
        const role = DEFAULT_ROLE;
        return {
          setupName: getDefaultSetupName(role, machineType),
          machineType,
          role,
          catalogVersion,
          done: {},
        };
      }
      const data = JSON.parse(raw);
      const machineType = VALID_MACHINE_TYPES.includes(data.machineType)
        ? data.machineType
        : "mac";
      const role = validRoleIds.includes(data.role) ? data.role : DEFAULT_ROLE;
      const defaultName = getDefaultSetupName(role, machineType);
      let setupName =
        typeof data.setupName === "string" && data.setupName.trim()
          ? data.setupName
          : defaultName;
      if (LEGACY_DEFAULT_NAMES.includes(setupName)) {
        setupName = defaultName;
      }
      const storedVersion = data.catalogVersion || 1;
      const done =
        data.done && typeof data.done === "object" ? data.done : {};
      const pruned =
        storedVersion !== catalogVersion
          ? pruneDone(done, catalogVersion)
          : { done, catalogVersion: storedVersion };
      return {
        setupName,
        machineType,
        role,
        catalogVersion: pruned.catalogVersion,
        done: pruned.done,
      };
    } catch {
      const machineType = "mac";
      const role = DEFAULT_ROLE;
      return {
        setupName: getDefaultSetupName(role, machineType),
        machineType,
        role,
        catalogVersion,
        done: {},
      };
    }
  }

  function saveState(state) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        setupName: state.setupName,
        machineType: state.machineType,
        role: state.role,
        catalogVersion: state.catalogVersion,
        done: state.done,
      })
    );
  }

  let state = loadState();
  if (state.catalogVersion !== (catalog.version || 1)) {
    state.catalogVersion = catalog.version || 1;
    saveState(state);
  }

  const els = {
    setupName: document.getElementById("setupName"),
    renameHint: document.getElementById("renameHint"),
    setupRole: document.getElementById("setupRole"),
    machineType: document.getElementById("machineType"),
    filterHint: document.getElementById("filterHint"),
    progressText: document.getElementById("progressText"),
    progressLive: document.getElementById("progressLive"),
    progressFill: document.getElementById("progressFill"),
    progressBar: document.getElementById("progressBar"),
    categories: document.getElementById("categories"),
    resetBtn: document.getElementById("resetBtn"),
    exportBtn: document.getElementById("exportBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonBtn: document.getElementById("importJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
  };

  function itemMatchesRole(item, roleId) {
    if (!item.roles || item.roles.length === 0) return true;
    return item.roles.includes(roleId);
  }

  function itemMatchesPlatform(item, machineType) {
    if (!item.platforms || item.platforms.length === 0) return true;
    return item.platforms.includes(machineType);
  }

  function visibleItems(category) {
    return (category.items || []).filter(
      (item) =>
        itemMatchesRole(item, state.role) &&
        itemMatchesPlatform(item, state.machineType)
    );
  }

  function resolveUrl(item) {
    const url = item.url;
    if (!url) return "#";
    if (typeof url === "string") return url;
    return url[state.machineType] || url.mac || url.linux || url.windows || "#";
  }

  function totalCounts() {
    let total = 0;
    let done = 0;
    catalog.categories.forEach((cat) => {
      visibleItems(cat).forEach((item) => {
        total++;
        if (state.done[item.id]) done++;
      });
    });
    return { total, done };
  }

  function renderRenameHint() {
    if (!els.renameHint) return;
    const year = new Date().getFullYear();
    els.renameHint.textContent = `Rename above (e.g. “Work laptop ${year}”) — saved in this browser.`;
  }

  function renderFilterHint() {
    if (!els.filterHint) return;
    const { total } = totalCounts();
    const roleLabel = getRoleLabel(state.role).toLowerCase();
    const machineLabel = getMachineLabel(state.machineType);
    els.filterHint.textContent = `Showing ${total} tool${total === 1 ? "" : "s"} for ${roleLabel} on ${machineLabel}.`;
  }

  function renderProgress() {
    const { total, done } = totalCounts();
    const pct = total ? Math.round((done / total) * 100) : 0;
    const text = `${done} / ${total} (${pct}%)`;
    els.progressText.textContent = text;
    els.progressFill.style.width = `${pct}%`;
    if (els.progressBar) {
      els.progressBar.setAttribute("aria-valuenow", String(pct));
      els.progressBar.setAttribute("aria-valuetext", `${done} of ${total} complete`);
    }
    if (els.progressLive) {
      els.progressLive.textContent = `Progress updated: ${done} of ${total} complete, ${pct} percent.`;
    }
    document.title = `${state.setupName} — ${pct}%`;
    renderFilterHint();
  }

  function toggle(id, checked) {
    if (checked) state.done[id] = true;
    else delete state.done[id];
    saveState(state);
    renderProgress();
    const esc =
      typeof CSS !== "undefined" && CSS.escape
        ? CSS.escape(id)
        : id.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
    const row = document.querySelector(`[data-item-id="${esc}"]`);
    if (row) row.classList.toggle("done", checked);
    updateCategoryMeta();
  }

  function updateCategoryMeta() {
    catalog.categories.forEach((cat) => {
      const items = visibleItems(cat);
      if (items.length === 0) return;
      const d = items.filter((i) => state.done[i.id]).length;
      const meta = document.querySelector(`[data-category-meta="${cat.id}"]`);
      if (meta) meta.textContent = `${d} / ${items.length} done`;
    });
  }

  function populateRoleSelect() {
    if (!els.setupRole) return;
    els.setupRole.innerHTML = "";
    const list = roles.length
      ? roles
      : [{ id: DEFAULT_ROLE, label: "Software engineer" }];
    list.forEach((role) => {
      const opt = document.createElement("option");
      opt.value = role.id;
      opt.textContent = role.label;
      els.setupRole.appendChild(opt);
    });
    els.setupRole.value = state.role;
  }

  function render() {
    els.setupName.value = state.setupName;
    if (els.machineType) els.machineType.value = state.machineType;
    if (els.setupRole) els.setupRole.value = state.role;
    els.categories.innerHTML = "";

    catalog.categories.forEach((cat) => {
      const items = visibleItems(cat);
      if (items.length === 0) return;

      const section = document.createElement("section");
      section.className = "category";
      const doneInCat = items.filter((i) => state.done[i.id]).length;

      section.innerHTML = `
        <div class="category-head">
          <h2 class="category-title">${escapeHtml(cat.title)}</h2>
          ${
            cat.description
              ? `<p class="category-desc">${escapeHtml(cat.description)}</p>`
              : ""
          }
          <div class="category-meta" data-category-meta="${escapeHtml(cat.id)}">${doneInCat} / ${items.length} done</div>
        </div>
        <ul class="list" role="list"></ul>
      `;

      const ul = section.querySelector(".list");
      items.forEach((item) => {
        const checked = !!state.done[item.id];
        const itemUrl = resolveUrl(item);
        const li = document.createElement("li");
        li.className = "item" + (checked ? " done" : "");
        li.dataset.itemId = item.id;
        li.innerHTML = `
          <input type="checkbox" id="chk-${escapeHtml(item.id)}" ${checked ? "checked" : ""} aria-label="Installed: ${escapeHtml(item.name)}" />
          <div class="item-body">
            <label for="chk-${escapeHtml(item.id)}" class="item-name">${escapeHtml(item.name)}</label>
            ${item.note ? `<div class="item-note">${escapeHtml(item.note)}</div>` : ""}
          </div>
          <div class="item-actions">
            <a href="${escapeAttr(itemUrl)}" target="_blank" rel="noopener noreferrer">Get →</a>
          </div>
        `;
        const cb = li.querySelector('input[type="checkbox"]');
        cb.addEventListener("change", () => toggle(item.id, cb.checked));
        ul.appendChild(li);
      });

      els.categories.appendChild(section);
    });

    renderProgress();
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function escapeAttr(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;");
  }

  function sanitizeFilename(name) {
    return (
      String(name)
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 60) || "setup-checklist"
    );
  }

  function applyDefaultNameIfNeeded() {
    if (isDefaultSetupName(state.setupName)) {
      state.setupName = getDefaultSetupName(state.role, state.machineType);
      els.setupName.value = state.setupName;
    }
  }

  els.setupName.addEventListener("input", () => {
    const trimmed = els.setupName.value.trim();
    if (trimmed) {
      state.setupName = trimmed;
      saveState(state);
      renderProgress();
    }
  });

  els.setupName.addEventListener("blur", () => {
    const trimmed = els.setupName.value.trim();
    if (!trimmed) {
      state.setupName = getDefaultSetupName(state.role, state.machineType);
      els.setupName.value = state.setupName;
      saveState(state);
    } else if (state.setupName !== trimmed) {
      state.setupName = trimmed;
      saveState(state);
    }
  });

  if (els.setupRole) {
    els.setupRole.addEventListener("change", () => {
      const v = els.setupRole.value;
      state.role = validRoleIds.includes(v) ? v : DEFAULT_ROLE;
      applyDefaultNameIfNeeded();
      saveState(state);
      render();
    });
  }

  if (els.machineType) {
    els.machineType.addEventListener("change", () => {
      const v = els.machineType.value;
      state.machineType = VALID_MACHINE_TYPES.includes(v) ? v : "mac";
      applyDefaultNameIfNeeded();
      saveState(state);
      render();
    });
  }

  els.resetBtn.addEventListener("click", () => {
    if (!confirm("Clear all checkmarks for this setup?")) return;
    state.done = {};
    saveState(state);
    render();
  });

  function buildExportLines() {
    const { total, done } = totalCounts();
    const lines = [
      state.setupName,
      `Role: ${getRoleLabel(state.role)}`,
      `Machine: ${getMachineLabel(state.machineType)}`,
      `Progress: ${done}/${total}`,
      "",
    ];
    catalog.categories.forEach((cat) => {
      const items = visibleItems(cat);
      if (items.length === 0) return;
      lines.push(`## ${cat.title}`);
      items.forEach((i) => {
        const mark = state.done[i.id] ? "[x]" : "[ ]";
        const url = resolveUrl(i);
        let line = `${mark} ${i.name}`;
        if (i.note) line += ` — ${i.note}`;
        line += `\n    ${url}`;
        lines.push(line);
      });
      lines.push("");
    });
    return lines.join("\n");
  }

  els.exportBtn.addEventListener("click", () => {
    const blob = new Blob([buildExportLines()], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${sanitizeFilename(state.setupName)}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  if (els.exportJsonBtn) {
    els.exportJsonBtn.addEventListener("click", () => {
      const payload = {
        setupName: state.setupName,
        role: state.role,
        machineType: state.machineType,
        catalogVersion: state.catalogVersion,
        done: state.done,
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${sanitizeFilename(state.setupName)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  if (els.importJsonBtn && els.importJsonInput) {
    els.importJsonBtn.addEventListener("click", () => {
      els.importJsonInput.click();
    });

    els.importJsonInput.addEventListener("change", () => {
      const file = els.importJsonInput.files && els.importJsonInput.files[0];
      els.importJsonInput.value = "";
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!data || typeof data !== "object") throw new Error("Invalid file");

          if (typeof data.setupName === "string" && data.setupName.trim()) {
            state.setupName = data.setupName.trim();
          }
          if (validRoleIds.includes(data.role)) state.role = data.role;
          if (VALID_MACHINE_TYPES.includes(data.machineType)) {
            state.machineType = data.machineType;
          }
          if (data.done && typeof data.done === "object") {
            const { done } = pruneDone(data.done, catalog.version || 1);
            state.done = done;
          }
          state.catalogVersion = catalog.version || 1;
          saveState(state);
          render();
        } catch (err) {
          console.error(err);
          alert("Could not import that file. Choose a valid setup JSON export.");
        }
      };
      reader.readAsText(file);
    });
  }

  renderRenameHint();
  populateRoleSelect();
  render();
})();
