/* Komponen reusable Floating Action Button (FAB) dengan Expandable Menu */
(function (global) {
  "use strict";

  function create(options) {
    const config = options || {};
    const items = Array.isArray(config.items) ? config.items : [];
    const mountTarget = config.mount || document.body;
    const idPrefix = config.id || "sakuin-fab";
    const menuId = `${idPrefix}-menu`;

    const backdrop = document.createElement("div");
    backdrop.className = "fab-backdrop";
    backdrop.setAttribute("aria-hidden", "true");

    const container = document.createElement("div");
    container.id = idPrefix;
    container.className = "fab-container";

    const menuList = document.createElement("ul");
    menuList.id = menuId;
    menuList.className = "fab-menu";
    menuList.setAttribute("role", "menu");
    menuList.setAttribute("aria-label", config.menuLabel || "Menu aksi cepat");
    menuList.setAttribute("aria-hidden", "true");

    const itemButtons = [];
    const total = items.length;

    items.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "fab-item";
      li.setAttribute("role", "none");

      // Item paling bawah (dekat tombol +) muncul duluan saat dibuka
      const openOrder = total - 1 - index;
      const closeOrder = index;
      li.style.setProperty("--fab-open-delay", `${openOrder * 45}ms`);
      li.style.setProperty("--fab-close-delay", `${closeOrder * 30}ms`);

      const labelBtn = document.createElement("span");
      labelBtn.className = "fab-label";
      labelBtn.textContent = item.label || "";
      labelBtn.setAttribute("aria-hidden", "true");

      const iconBtn = document.createElement("button");
      iconBtn.type = "button";
      iconBtn.id = item.id || `${idPrefix}-item-${index}`;
      iconBtn.className = `fab-item-btn${item.variant === "primary" ? " is-primary" : ""}`;
      iconBtn.setAttribute("role", "menuitem");
      iconBtn.setAttribute("aria-label", item.label || "");
      iconBtn.setAttribute("tabindex", "-1");
      iconBtn.innerHTML = item.iconSvg || "";

      const handlePick = () => {
        close();
        if (typeof item.onSelect === "function") {
          item.onSelect(iconBtn);
        }
      };

      iconBtn.addEventListener("click", handlePick);
      labelBtn.addEventListener("click", handlePick);

      li.append(labelBtn, iconBtn);
      menuList.appendChild(li);
      itemButtons.push(iconBtn);
    });

    const mainBtn = document.createElement("button");
    mainBtn.type = "button";
    mainBtn.id = `${idPrefix}-toggle`;
    mainBtn.className = "fab-main";
    mainBtn.setAttribute("aria-label", config.openLabel || "Buka menu tambah cepat");
    mainBtn.setAttribute("aria-expanded", "false");
    mainBtn.setAttribute("aria-controls", menuId);
    mainBtn.innerHTML =
      '<span class="fab-main-icon" aria-hidden="true">' +
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none">' +
      '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
      "</svg></span>";

    let opened = false;

    function open() {
      if (opened) return;
      opened = true;
      container.classList.add("is-open");
      backdrop.classList.add("is-open");
      mainBtn.setAttribute("aria-expanded", "true");
      mainBtn.setAttribute("aria-label", config.closeLabel || "Tutup menu tambah cepat");
      menuList.setAttribute("aria-hidden", "false");
      for (const btn of itemButtons) {
        btn.setAttribute("tabindex", "0");
      }
    }

    function close() {
      if (!opened) return;
      opened = false;
      container.classList.remove("is-open");
      backdrop.classList.remove("is-open");
      mainBtn.setAttribute("aria-expanded", "false");
      mainBtn.setAttribute("aria-label", config.openLabel || "Buka menu tambah cepat");
      menuList.setAttribute("aria-hidden", "true");
      for (const btn of itemButtons) {
        btn.setAttribute("tabindex", "-1");
      }
    }

    function toggle() {
      if (opened) close();
      else open();
    }

    function onDocumentClick(event) {
      if (!opened) return;
      if (!container.contains(event.target)) {
        close();
      }
    }

    function onKeyDown(event) {
      if (event.key === "Escape" && opened) {
        close();
        mainBtn.focus();
      }
    }

    mainBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggle();
    });
    backdrop.addEventListener("click", close);
    document.addEventListener("click", onDocumentClick);
    document.addEventListener("keydown", onKeyDown);

    container.append(menuList, mainBtn);
    mountTarget.append(backdrop, container);

    return {
      open,
      close,
      toggle,
      isOpen: () => opened,
      destroy: () => {
        document.removeEventListener("click", onDocumentClick);
        document.removeEventListener("keydown", onKeyDown);
        backdrop.remove();
        container.remove();
      }
    };
  }

  global.SakuinFab = { create };
})(typeof window !== "undefined" ? window : globalThis);
