/* Download page: point the big button at the visitor's system and open its install commands. */
(function () {
  'use strict';
  function ready() {
    var main = document.querySelector('[data-dl-main]');
    if (!main) return;
    var ua = navigator.userAgent;
    var os = /Android|iPhone|iPad|iPod/i.test(ua) ? 'other'
      : /Windows NT/i.test(ua) ? 'windows'
      : /Macintosh|Mac OS X/i.test(ua) ? 'macos'
      : /Linux|X11/i.test(ua) ? 'linux' : 'other';
    var card = document.querySelector('[data-platform="' + os + '"]');
    var sub = document.querySelector('[data-dl-sub]');
    var cmds = document.querySelector('[data-commands="' + os + '"]');
    if (cmds) cmds.open = true;
    if (!card) return;
    card.classList.add('is-yours');
    main.href = card.href;
    main.textContent = 'Download for ' + card.dataset.name + ' \u2193';
    if (sub) sub.textContent = card.dataset.detail;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
