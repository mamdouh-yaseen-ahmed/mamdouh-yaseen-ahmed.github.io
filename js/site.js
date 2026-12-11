/* Quiet behaviour only: reveal on scroll, sticky header rule, print expansion. */
(function () {
  var root = document.documentElement;
  root.classList.add('has-js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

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
