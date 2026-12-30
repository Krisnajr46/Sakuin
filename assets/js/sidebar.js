/* Modul Collapsible Sidebar (desktop klik logo + mobile slide-in drawer) */
(function (global) {
  "use strict";

  const STORAGE_KEY = "sakuin_sidebar_collapsed_v1";

  function readCollapsed() {
    try {
      return global.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (error) {
      return false;
    }
  }

  function saveCollapsed(collapsed) {
    try {
      global.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
    } catch (error) {
      /* Abaikan jika penyimpanan lokal dibatasi */
    }
  }

  function init() {
    const shell = document.querySelector(".app-shell");
    const sidebar = document.getElementById("app-sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const brandToggleBtn = document.getElementById("sidebar-brand-toggle");
    const mobileMenuBtn = document.getElementById("mobile-menu-btn");
    const drawerCloseBtn = document.getElementById("sidebar-drawer-close-btn");

    if (!shell || !sidebar) return null;

    let isCollapsed = readCollapsed();
    let isDrawerOpen = false;

    const mq = global.matchMedia ? global.matchMedia("(min-width: 1024px)") : null;

    function applyCollapsed(value) {
      isCollapsed = Boolean(value);
      shell.classList.toggle("is-sidebar-collapsed", isCollapsed);
      if (brandToggleBtn) {
        brandToggleBtn.setAttribute("aria-expanded", String(!isCollapsed));
        brandToggleBtn.setAttribute(
          "aria-label",
          isCollapsed ? "Perluas menu samping" : "Ciutkan menu samping"
        );
      }
    }

    function openDrawer() {
      isDrawerOpen = true;
      sidebar.classList.add("is-drawer-open");
      if (backdrop) backdrop.classList.add("is-open");
      if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", "true");
      if (drawerCloseBtn) drawerCloseBtn.focus();
    }

    function closeDrawer(restoreFocus) {
      if (!isDrawerOpen) return;
      isDrawerOpen = false;
      sidebar.classList.remove("is-drawer-open");
      if (backdrop) backdrop.classList.remove("is-open");
      if (mobileMenuBtn) {
        mobileMenuBtn.setAttribute("aria-expanded", "false");
        if (restoreFocus) mobileMenuBtn.focus();
      }
    }

    applyCollapsed(isCollapsed);

    if (brandToggleBtn) {
      brandToggleBtn.addEventListener("click", () => {
        if (mq && !mq.matches) {
          closeDrawer(false);
          return;
        }
        const next = !isCollapsed;
        applyCollapsed(next);
        saveCollapsed(next);
      });
    }

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener("click", openDrawer);
    }

    if (drawerCloseBtn) {
      drawerCloseBtn.addEventListener("click", () => closeDrawer(true));
    }

    if (backdrop) {
      backdrop.addEventListener("click", () => closeDrawer(false));
    }

    sidebar.addEventListener("click", (event) => {
      if (!isDrawerOpen) return;
      if (event.target.closest(".nav-item")) {
        closeDrawer(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isDrawerOpen) {
        closeDrawer(true);
      }
    });

    if (mq && typeof mq.addEventListener === "function") {
      mq.addEventListener("change", (e) => {
        if (e.matches && isDrawerOpen) closeDrawer(false);
      });
    }

    return {
      toggleCollapse: () => {
        const next = !isCollapsed;
        applyCollapsed(next);
        saveCollapsed(next);
      },
      openDrawer,
      closeDrawer
    };
  }

  global.SakuinSidebar = { init };
})(typeof window !== "undefined" ? window : globalThis);
