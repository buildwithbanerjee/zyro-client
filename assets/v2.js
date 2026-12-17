/* Zyro Client 2.0-beta: walkthrough player, intro pop-up and download auto-detect. */
(function () {
  var LEAD = 0.55; // seconds before the end at which the Download button eases in
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function player(root) {
    var video = root.querySelector('video');
    function done() { root.classList.add('is-done'); }
    function watch() {
      if (video.duration && video.duration - video.currentTime <= LEAD) { done(); return; }
      if (!video.paused && !video.ended) requestAnimationFrame(watch);
    }
    function start() {
      root.classList.remove('is-done', 'needs-start');
      if (reduce) {            // no motion: show the last frame and the button
        var toEnd = function () { video.currentTime = Math.max(0, video.duration - 0.05); done(); };
        if (video.readyState >= 1) toEnd(); else video.addEventListener('loadedmetadata', toEnd, { once: true });
        video.load();
        return;
      }
      var p = video.play();
      if (p && p.catch) p.catch(function () { root.classList.add('needs-start'); });
    }
    video.addEventListener('playing', watch);
    video.addEventListener('ended', done);
    root.querySelector('.zyro-demo__replay').addEventListener('click', function () { video.currentTime = 0; reduce = false; start(); });
    root.querySelector('.zyro-demo__start').addEventListener('click', function () { reduce = false; start(); });
    return { start: start, stop: function () { video.pause(); } };
  }

  function ready() {
    // Players that sit in the page start when they scroll into view.
    document.querySelectorAll('.zyro-demo:not([data-manual])').forEach(function (root) {
      var p = player(root);
      if (!('IntersectionObserver' in window)) { p.start(); return; }
      new IntersectionObserver(function (entries, io) {
        if (entries[0].isIntersecting) { io.disconnect(); p.start(); }
      }, { threshold: 0.5 }).observe(root);
    });

    // Home page: the walkthrough opens once per visit, with a close button.
    var intro = document.getElementById('zyro-intro');
    if (intro && intro.showModal) {
      var seen = false;
      try { seen = sessionStorage.getItem('zyro-intro-seen') === '1'; } catch (e) {}
      var ip = player(intro.querySelector('.zyro-demo'));
      var close = function () { if (intro.open) intro.close(); };
      intro.addEventListener('close', function () {
        ip.stop();
        try { sessionStorage.setItem('zyro-intro-seen', '1'); } catch (e) {}
      });
      intro.querySelector('.zyro-intro__close').addEventListener('click', close);
      intro.addEventListener('click', function (e) { if (e.target === intro) close(); });
      var open = function () { intro.showModal(); ip.start(); };
      document.querySelectorAll('[data-open-intro]').forEach(function (b) {
        b.addEventListener('click', function (e) { e.preventDefault(); open(); });
      });
      if (!seen) open();
    }

    // Download page: point the big button at the visitor's system.
    var main = document.querySelector('[data-dl-main]');
    if (main) {
      var ua = navigator.userAgent;
      var os = /Android|iPhone|iPad|iPod/i.test(ua) ? 'other'
        : /Windows NT/i.test(ua) ? 'windows'
        : /Macintosh|Mac OS X/i.test(ua) ? 'macos'
        : /Linux|X11/i.test(ua) ? 'linux' : 'other';
      var card = document.querySelector('[data-platform="' + os + '"]');
      var sub = document.querySelector('[data-dl-sub]');
      if (card) {
        card.classList.add('is-yours');
        main.href = card.href;
        main.setAttribute('download', '');
        main.textContent = 'Download for ' + card.dataset.name + ' \u2193';
        if (sub) sub.textContent = card.dataset.detail;
      } else if (sub) {
        sub.textContent = 'Zyro Client runs on Windows, macOS and Linux computers.';
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
