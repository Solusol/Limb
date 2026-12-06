"use strict";

// Раздел дежурств удалён. Сохраняем совместимость старых ссылок и загрузчика.
(() => {
  function redirectRetiredRoute() {
    if (/^#bible\/duty(?:\/|$)/.test(location.hash)) {
      location.replace("#bible");
    }
  }
  window.addEventListener("hashchange", redirectRetiredRoute);
  redirectRetiredRoute();
})();
