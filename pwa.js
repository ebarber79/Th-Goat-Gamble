/* Registers the single site-root service worker and wires the install button. */
(function () {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () {});
    });
  }

  var deferred = null;
  var button = document.getElementById("install-app");
  var help = document.getElementById("install-help");
  var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  if (button && standalone) button.hidden = true;

  window.addEventListener("beforeinstallprompt", function (event) {
    if (!button || standalone) return;
    event.preventDefault();
    deferred = event;
    button.hidden = false;
  });

  window.addEventListener("appinstalled", function () {
    deferred = null;
    if (button) button.hidden = true;
    if (help) help.hidden = true;
  });

  if (!button) return;

  button.addEventListener("click", function () {
    if (!deferred) {
      if (help) help.hidden = false;
      return;
    }
    var promptEvent = deferred;
    deferred = null;
    promptEvent.prompt();
    promptEvent.userChoice.then(function () {
      button.hidden = true;
    }).catch(function () {});
  });
})();
