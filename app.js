(function () {
  const STORAGE_KEY = "machine-setup-mvp";
  const catalog = window.SETUP_CATALOG;
  if (!catalog || !catalog.categories) {
    console.error("SETUP_CATALOG missing — load data.js first.");
    return;
  }

  function allItemIds() {
    const ids = [];
    catalog.categories.forEach((cat) => {
      (cat.items || []).forEach((item) => ids.push(item.id));
    });
    return ids;
  }

  const VALID_MACHINE_TYPES = ["mac", "linux", "windows"];

  function getDefaultSetupName(machineType) {
    const t = VALID_MACHINE_TYPES.includes(machineType) ? machineType : "mac";
    return t === "mac" ? "New Mac setup" : t === "linux" ? "New Linux setup" : "New Windows setup";
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const machineType = "mac";
        return { setupName: getDefaultSetupName(machineType), machineType, done: {} };
      }
      const data = JSON.parse(raw);
      const machineType =
        VALID_MACHINE_TYPES.includes(data.machineType) ? data.machineType : "mac";
      const defaultName = getDefaultSetupName(machineType);
      const setupName =
        typeof data.setupName === "string" && data.setupName.trim()
          ? data.setupName
          : defaultName;
      return {
        setupName,
        machineType,
        done: data.done && typeof data.done === "object" ? data.done : {},
      };
    } catch {
      const machineType = "mac";
      return { setupName: getDefaultSetupName(machineType), machineType, done: {} };
    }
  }

  function saveState(state) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        setupName: state.setupName,
        machineType: state.machineType,
        done: state.done,
      })
    );
  }

  let state = loadState();

  const els = {
    setupName: document.getElementById("setupName"),
    machineType: document.getElementById("machineType"),
    progressText: document.getElementById("progressText"),
    progressFill: document.getElementById("progressFill"),
    progressBar: document.getElementById("progressBar"),
    categories: document.getElementById("categories"),
    resetBtn: document.getElementById("resetBtn"),
    exportBtn: document.getElementById("exportBtn"),
  };

  function totalCounts() {
    let total = 0;
    let done = 0;
    catalog.categories.forEach((cat) => {
      (cat.items || []).forEach((item) => {
        total++;
        if (state.done[item.id]) done++;
      });
    });
    return { total, done };
  }

  function renderProgress() {
    const { total, done } = totalCounts();
    const pct = total ? Math.round((done / total) * 100) : 0;
    els.progressText.textContent = `${done} / ${total} (${pct}%)`;
    els.progressFill.style.width = `${pct}%`;
    if (els.progressBar) {
      els.progressBar.setAttribute("aria-valuenow", String(pct));
      els.progressBar.setAttribute("aria-valuetext", `${done} of ${total} complete`);
    }
    document.title = `${state.setupName} — ${pct}%`;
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
      const items = cat.items || [];
      const n = items.length;
      const d = items.filter((i) => state.done[i.id]).length;
      const meta = document.querySelector(`[data-category-meta="${cat.id}"]`);
      if (meta) meta.textContent = `${d} / ${n} done`;
    });
  }

  function render() {
    els.setupName.value = state.setupName;
    if (els.machineType) els.machineType.value = state.machineType;
    els.categories.innerHTML = "";

    catalog.categories.forEach((cat) => {
      const section = document.createElement("section");
      section.className = "category";
      const items = cat.items || [];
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
            <a href="${escapeAttr(item.url)}" target="_blank" rel="noopener noreferrer">Get →</a>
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
      .replace(/</g, "&lt;");
  }

  els.setupName.addEventListener("input", () => {
    state.setupName = els.setupName.value.trim() || "Untitled setup";
    saveState(state);
    renderProgress();
  });

  els.setupName.addEventListener("blur", () => {
    if (!els.setupName.value.trim()) {
      state.setupName = getDefaultSetupName(state.machineType);
      els.setupName.value = state.setupName;
      saveState(state);
    }
  });

  if (els.machineType) {
    els.machineType.addEventListener("change", () => {
      const v = els.machineType.value;
      state.machineType = VALID_MACHINE_TYPES.includes(v) ? v : "mac";
      const defaultNames = ["New Mac setup", "New Linux setup", "New Windows setup"];
      if (defaultNames.includes(state.setupName)) {
        state.setupName = getDefaultSetupName(state.machineType);
        els.setupName.value = state.setupName;
      }
      saveState(state);
    });
  }

  els.resetBtn.addEventListener("click", () => {
    if (!confirm("Clear all checkmarks for this setup?")) return;
    state.done = {};
    saveState(state);
    render();
  });

  els.exportBtn.addEventListener("click", () => {
    const { total, done } = totalCounts();
    const lines = [
      state.setupName,
      `Machine: ${state.machineType}`,
      `Progress: ${done}/${total}`,
      "",
      ...catalog.categories.map((cat) => {
        const head = `\n## ${cat.title}`;
        const body = (cat.items || [])
          .map((i) => {
            const mark = state.done[i.id] ? "[x]" : "[ ]";
            return `${mark} ${i.name}`;
          })
          .join("\n");
        return head + "\n" + body;
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "setup-checklist.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  render();
})();
