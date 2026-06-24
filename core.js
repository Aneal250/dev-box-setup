/**
 * Pure helpers shared by the browser app (app.js) and the Node tests.
 *
 * Nothing here may touch `document`, `window`, `localStorage`, or any
 * catalog/state globals — every function takes what it needs as arguments so
 * it can be unit-tested in isolation. The UMD wrapper exposes the API as
 * `window.SetupCore` in the browser and `module.exports` under Node.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.SetupCore = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  const VALID_MACHINE_TYPES = ["mac", "linux", "windows"];

  // An item with no `roles` is shown for every role.
  function itemMatchesRole(item, roleId) {
    if (!item.roles || item.roles.length === 0) return true;
    return item.roles.includes(roleId);
  }

  // An item with no `platforms` is shown on every machine type.
  function itemMatchesPlatform(item, machineType) {
    if (!item.platforms || item.platforms.length === 0) return true;
    return item.platforms.includes(machineType);
  }

  // Resolve an item's download URL: a string is used as-is; an object is keyed
  // by machine type with cross-platform fallbacks. Returns "#" when absent.
  function resolveUrl(item, machineType) {
    const url = item.url;
    if (!url) return "#";
    if (typeof url === "string") return url;
    return url[machineType] || url.mac || url.linux || url.windows || "#";
  }

  // Drop checked ids that no longer exist in the catalog. `validIds` is a Set.
  function pruneDone(done, validIds) {
    const pruned = {};
    Object.keys(done || {}).forEach((id) => {
      if (validIds.has(id)) pruned[id] = true;
    });
    return pruned;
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

  function escapeAttr(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;");
  }

  return {
    VALID_MACHINE_TYPES,
    itemMatchesRole,
    itemMatchesPlatform,
    resolveUrl,
    pruneDone,
    sanitizeFilename,
    escapeAttr,
  };
});
