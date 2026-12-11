/* Quiet behaviour only: reveal on scroll, sticky header rule, print expansion. */
(function () {
  var root = document.documentElement;
  root.classList.add('has-js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  /* short stagger: each reveal waits a little longer than the one before it */
  items.forEach(function (el) {
    var i = 0, prev = el.previousElementSibling;
    while (prev) { if (prev.classList.contains('reveal')) { i++; } prev = prev.previousElementSibling; }
    if (i) { el.style.setProperty('--d', Math.min(i * 70, 350) + 'ms'); }
  });

  function showAll() {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (!('IntersectionObserver' in window) || reduce.matches) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

    items.forEach(function (el) { io.observe(el); });

    reduce.addEventListener('change', function (e) {
      if (e.matches) { io.disconnect(); showAll(); }
    });
  }

  /* theme switcher: cream by default, the visitor's choice persists */
  var sel = document.querySelector('[data-theme-select]');
  var metaColor = document.querySelector('meta[name="theme-color"]');
  var COLORS = { cream: '#F7F0DF', midnight: '#0A1524', neon: '#05060A', glass: '#EDEBF5' };
  var allowed = (root.getAttribute('data-themes') || 'cream').split(' ');

  function applyTheme(name, save) {
    if (allowed.indexOf(name) < 0) { name = 'cream'; }
    root.setAttribute('data-theme', name);
    if (metaColor && COLORS[name]) { metaColor.setAttribute('content', COLORS[name]); }
    if (sel && sel.value !== name) { sel.value = name; }
    if (save) { try { localStorage.setItem('my-theme', name); } catch (e) {} }
  }

  if (sel) {
    Array.prototype.forEach.call(sel.options, function (o) {
      if (allowed.indexOf(o.value) < 0) { o.hidden = true; o.disabled = true; }
    });
    applyTheme(root.getAttribute('data-theme') || 'cream', false);
    sel.addEventListener('change', function () { applyTheme(sel.value, true); });
  }

  /* portrait parallax: a small offset tied to scroll, quiet and reversible */
  var art = document.querySelector('.hero-art');
  if (art && !reduce.matches) {
    var target = 0, current = 0, ticking = false;
    var read = function () {
      var r = art.getBoundingClientRect();
      var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
      p = Math.min(1, Math.max(0, p));
      target = (p - 0.5) * -22;
      if (!ticking) { ticking = true; window.requestAnimationFrame(step); }
    };
    var step = function () {
      current += (target - current) * 0.09;
      art.style.transform = 'translate3d(0,' + current.toFixed(2) + 'px,0)';
      if (Math.abs(target - current) > 0.05) { window.requestAnimationFrame(step); }
      else { ticking = false; }
    };
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read, { passive: true });
    read();
  }

  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () {
      bar.classList.toggle('is-stuck', window.scrollY > 6);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  var opened = [];
  window.addEventListener('beforeprint', function () {
    opened = [];
    Array.prototype.forEach.call(document.querySelectorAll('details:not([open])'), function (d) {
      opened.push(d);
      d.open = true;
    });
  });
  window.addEventListener('afterprint', function () {
    opened.forEach(function (d) { d.open = false; });
    opened = [];
  });
})();
