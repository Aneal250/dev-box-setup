(function () {
  const STORAGE_KEY = "machine-setup-mvp";
  const SCHEMA_VERSION = 2;
  const catalog = window.SETUP_CATALOG;
  const Core = window.SetupCore;
  if (!catalog || !catalog.categories) {
    console.error("SETUP_CATALOG missing — load data.js first.");
    return;
  }
  if (!Core) {
    console.error("SetupCore missing — load core.js first.");
    return;
  }

  const VALID_MACHINE_TYPES = Core.VALID_MACHINE_TYPES;
  const DEFAULT_ROLE = "software-engineer";
  const LEGACY_DEFAULT_NAMES = ["New Mac setup", "New Linux setup", "New Windows setup"];

  // Which categories are collapsed. A pure UI preference, kept out of the setup
  // store so it never leaks into export/import. Holds category ids.
  const COLLAPSE_KEY = "machine-setup-collapsed";
  function loadCollapsed() {
    try {
      const arr = JSON.parse(localStorage.getItem(COLLAPSE_KEY) || "[]");
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  }
  function saveCollapsed() {
    try {
      localStorage.setItem(COLLAPSE_KEY, JSON.stringify([...collapsed]));
    } catch (e) {
      /* storage full or unavailable — collapse state is non-critical */
    }
  }
  const collapsed = loadCollapsed();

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

  // The set of auto-generated names is fixed for the life of the page (it only
  // depends on the catalog's roles), so compute it once. #3
  const DEFAULT_SETUP_NAMES = new Set(allDefaultSetupNames());
  function isDefaultSetupName(name) {
    return DEFAULT_SETUP_NAMES.has(name);
  }

  function allItemIds() {
    const ids = [];
    catalog.categories.forEach((cat) => {
      (cat.items || []).forEach((item) => ids.push(item.id));
    });
    return ids;
  }
  const VALID_ITEM_IDS = new Set(allItemIds());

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
        // #7 — catch typo'd platform values that would silently hide an item.
        if (item.platforms) {
          item.platforms.forEach((p) => {
            if (!VALID_MACHINE_TYPES.includes(p)) {
              console.warn(`Item ${item.id} references unknown platform: ${p}`);
            }
          });
        }
        if (item.url && typeof item.url === "object") {
          Object.keys(item.url).forEach((k) => {
            if (!VALID_MACHINE_TYPES.includes(k)) {
              console.warn(`Item ${item.id} url has unknown platform key: ${k}`);
            }
          });
        }
      });
    });
  }
  validateCatalog();

  function genId() {
    return (
      "s-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 8)
    );
  }

  function newSetup(role, machineType) {
    const r = validRoleIds.includes(role) ? role : DEFAULT_ROLE;
    const m = VALID_MACHINE_TYPES.includes(machineType) ? machineType : "mac";
    return {
      id: genId(),
      setupName: getDefaultSetupName(r, m),
      role: r,
      machineType: m,
      done: {},
    };
  }

  // Coerce any stored setup object into a valid, current-version setup.
  function normalizeSetup(data, storedVersion) {
    const machineType = VALID_MACHINE_TYPES.includes(data.machineType)
      ? data.machineType
      : "mac";
    const role = validRoleIds.includes(data.role) ? data.role : DEFAULT_ROLE;
    const defaultName = getDefaultSetupName(role, machineType);
    let setupName =
      typeof data.setupName === "string" && data.setupName.trim()
        ? data.setupName.trim()
        : defaultName;
    if (LEGACY_DEFAULT_NAMES.includes(setupName)) setupName = defaultName;
    let done = data.done && typeof data.done === "object" ? data.done : {};
    if (storedVersion !== (catalog.version || 1)) {
      done = Core.pruneDone(done, VALID_ITEM_IDS);
    }
    return {
      id: typeof data.id === "string" && data.id ? data.id : genId(),
      setupName,
      role,
      machineType,
      done,
    };
  }

  function freshStore() {
    const s = newSetup(DEFAULT_ROLE, "mac");
    return {
      schema: SCHEMA_VERSION,
      catalogVersion: catalog.version || 1,
      activeId: s.id,
      setups: [s],
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshStore();
      const data = JSON.parse(raw);
      const storedVersion = (data && data.catalogVersion) || 1;

      // New multi-setup shape.
      if (data && Array.isArray(data.setups)) {
        let setups = data.setups
          .filter((s) => s && typeof s === "object")
          .map((s) => normalizeSetup(s, storedVersion));
        if (setups.length === 0) setups = [newSetup(DEFAULT_ROLE, "mac")];
        let activeId = data.activeId;
        if (!setups.some((s) => s.id === activeId)) activeId = setups[0].id;
        return {
          schema: SCHEMA_VERSION,
          catalogVersion: catalog.version || 1,
          activeId,
          setups,
        };
      }

      // Legacy single-setup shape — wrap it into one setup.
      const setup = normalizeSetup(data || {}, storedVersion);
      return {
        schema: SCHEMA_VERSION,
        catalogVersion: catalog.version || 1,
        activeId: setup.id,
        setups: [setup],
      };
    } catch {
      return freshStore();
    }
  }

  function saveStore() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schema: SCHEMA_VERSION,
        catalogVersion: store.catalogVersion,
        activeId: store.activeId,
        setups: store.setups.map((s) => ({
          id: s.id,
          setupName: s.setupName,
          role: s.role,
          machineType: s.machineType,
          done: s.done,
        })),
      })
    );
  }
  // Existing call sites pass `state`; the whole store is persisted regardless.
  const saveState = saveStore;

  let store = loadStore();
  let state = store.setups.find((s) => s.id === store.activeId);
  // Persist once on load so any migration (legacy → multi, version prune) sticks.
  saveStore();

  const els = {
    setupSwitcher: document.getElementById("setupSwitcher"),
    newSetupBtn: document.getElementById("newSetupBtn"),
    deleteSetupBtn: document.getElementById("deleteSetupBtn"),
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

  function visibleItems(category) {
    return (category.items || []).filter(
      (item) =>
        Core.itemMatchesRole(item, state.role) &&
        Core.itemMatchesPlatform(item, state.machineType)
    );
  }

  // Single source of truth for per-category counts. #5
  function categoryStats(category) {
    const items = visibleItems(category);
    let done = 0;
    items.forEach((i) => {
      if (state.done[i.id]) done++;
    });
    return { items, done, total: items.length };
  }

  function resolveUrl(item) {
    return Core.resolveUrl(item, state.machineType);
  }

  function totalCounts() {
    let total = 0;
    let done = 0;
    catalog.categories.forEach((cat) => {
      const s = categoryStats(cat);
      total += s.total;
      done += s.done;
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
    saveStore();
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
      const { total, done } = categoryStats(cat);
      if (total === 0) return;
      const meta = document.querySelector(`[data-category-meta="${cat.id}"]`);
      if (meta) meta.textContent = `${done} / ${total} done`;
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

  function populateSetupSwitcher() {
    if (!els.setupSwitcher) return;
    els.setupSwitcher.innerHTML = "";
    store.setups.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.setupName;
      els.setupSwitcher.appendChild(opt);
    });
    els.setupSwitcher.value = store.activeId;
    if (els.deleteSetupBtn) els.deleteSetupBtn.disabled = store.setups.length <= 1;
  }

  // Keep the active option's label in sync while the name is being edited.
  function syncSwitcherLabel() {
    if (!els.setupSwitcher) return;
    const opt = Array.from(els.setupSwitcher.options).find(
      (o) => o.value === store.activeId
    );
    if (opt) opt.textContent = state.setupName;
  }

  function render() {
    els.setupName.value = state.setupName;
    if (els.machineType) els.machineType.value = state.machineType;
    if (els.setupRole) els.setupRole.value = state.role;

    // Build off-DOM and insert once to avoid layout thrash. #6
    const frag = document.createDocumentFragment();

    catalog.categories.forEach((cat) => {
      const { items, done: doneInCat } = categoryStats(cat);
      if (items.length === 0) return;

      const section = document.createElement("details");
      section.className = "category";
      section.dataset.categoryId = cat.id;
      section.open = !collapsed.has(cat.id);

      section.innerHTML = `
        <summary class="category-head">
          <span class="category-chevron" aria-hidden="true"></span>
          <span class="category-headings">
            <h2 class="category-title">${escapeHtml(cat.title)}</h2>
            ${
              cat.description
                ? `<span class="category-desc">${escapeHtml(cat.description)}</span>`
                : ""
            }
          </span>
          <span class="category-meta" data-category-meta="${escapeHtml(cat.id)}">${doneInCat} / ${items.length} done</span>
        </summary>
        <ul class="list" role="list"></ul>
      `;

      section.addEventListener("toggle", () => {
        if (section.open) collapsed.delete(cat.id);
        else collapsed.add(cat.id);
        saveCollapsed();
      });

      const ul = section.querySelector(".list");
      items.forEach((item) => {
        const checked = !!state.done[item.id];
        const itemUrl = resolveUrl(item);
        const li = document.createElement("li");
        li.className = "item" + (checked ? " done" : "");
        li.dataset.itemId = item.id;
        // #1 — only render a real link; skip the dead "Get →" when no URL.
        const action =
          itemUrl !== "#"
            ? `<a href="${Core.escapeAttr(itemUrl)}" target="_blank" rel="noopener noreferrer">Get →</a>`
            : "";
        li.innerHTML = `
          <input type="checkbox" id="chk-${escapeHtml(item.id)}" ${checked ? "checked" : ""} aria-label="Installed: ${escapeHtml(item.name)}" />
          <div class="item-body">
            <label for="chk-${escapeHtml(item.id)}" class="item-name">${escapeHtml(item.name)}</label>
            ${item.note ? `<div class="item-note">${escapeHtml(item.note)}</div>` : ""}
          </div>
          <div class="item-actions">${action}</div>
        `;
        const cb = li.querySelector('input[type="checkbox"]');
        cb.addEventListener("change", () => toggle(item.id, cb.checked));
        ul.appendChild(li);
      });

      frag.appendChild(section);
    });

    els.categories.innerHTML = "";
    els.categories.appendChild(frag);

    renderProgress();
  }

  function escapeHtml(s) {
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function applyDefaultNameIfNeeded() {
    if (isDefaultSetupName(state.setupName)) {
      state.setupName = getDefaultSetupName(state.role, state.machineType);
      els.setupName.value = state.setupName;
    }
  }

  function debounce(fn, ms) {
    let t;
    return function () {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  }
  const debouncedSave = debounce(saveStore, 250); // #4

  els.setupName.addEventListener("input", () => {
    const trimmed = els.setupName.value.trim();
    if (!trimmed) return;
    state.setupName = trimmed;
    syncSwitcherLabel();
    document.title = `${state.setupName} — ${els.progressText.textContent}`;
    debouncedSave();
  });

  els.setupName.addEventListener("blur", () => {
    const trimmed = els.setupName.value.trim();
    if (!trimmed) {
      state.setupName = getDefaultSetupName(state.role, state.machineType);
      els.setupName.value = state.setupName;
    } else {
      state.setupName = trimmed;
    }
    syncSwitcherLabel();
    saveStore();
    renderProgress();
  });

  if (els.setupSwitcher) {
    els.setupSwitcher.addEventListener("change", () => {
      const next = store.setups.find((s) => s.id === els.setupSwitcher.value);
      if (!next) return;
      store.activeId = next.id;
      state = next;
      saveStore();
      render();
    });
  }

  if (els.newSetupBtn) {
    els.newSetupBtn.addEventListener("click", () => {
      const s = newSetup(state.role, state.machineType);
      store.setups.push(s);
      store.activeId = s.id;
      state = s;
      saveStore();
      populateSetupSwitcher();
      render();
      els.setupName.focus();
      els.setupName.select();
    });
  }

  if (els.deleteSetupBtn) {
    els.deleteSetupBtn.addEventListener("click", () => {
      if (store.setups.length <= 1) return;
      if (!confirm(`Delete setup “${state.setupName}”? This can't be undone.`)) {
        return;
      }
      store.setups = store.setups.filter((s) => s.id !== store.activeId);
      store.activeId = store.setups[0].id;
      state = store.setups[0];
      saveStore();
      populateSetupSwitcher();
      render();
    });
  }

  if (els.setupRole) {
    els.setupRole.addEventListener("change", () => {
      const v = els.setupRole.value;
      state.role = validRoleIds.includes(v) ? v : DEFAULT_ROLE;
      applyDefaultNameIfNeeded();
      syncSwitcherLabel();
      saveStore();
      render();
    });
  }

  if (els.machineType) {
    els.machineType.addEventListener("change", () => {
      const v = els.machineType.value;
      state.machineType = VALID_MACHINE_TYPES.includes(v) ? v : "mac";
      applyDefaultNameIfNeeded();
      syncSwitcherLabel();
      saveStore();
      render();
    });
  }

  els.resetBtn.addEventListener("click", () => {
    if (!confirm("Clear all checkmarks for this setup?")) return;
    state.done = {};
    saveStore();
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
        if (url !== "#") line += `\n    ${url}`;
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
    a.download = `${Core.sanitizeFilename(state.setupName)}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  if (els.exportJsonBtn) {
    els.exportJsonBtn.addEventListener("click", () => {
      const payload = {
        setupName: state.setupName,
        role: state.role,
        machineType: state.machineType,
        catalogVersion: store.catalogVersion,
        done: state.done,
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${Core.sanitizeFilename(state.setupName)}.json`;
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

          // Import into a NEW setup rather than overwriting the active one.
          const imported = normalizeSetup(data, data.catalogVersion || 1);
          store.setups.push(imported);
          store.activeId = imported.id;
          state = imported;
          saveStore();
          populateSetupSwitcher();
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
  populateSetupSwitcher();
  render();

  // #9 — offline / installable support. Requires serving over http(s).
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((err) => console.warn("Service worker registration failed:", err));
    });
  }
})();
