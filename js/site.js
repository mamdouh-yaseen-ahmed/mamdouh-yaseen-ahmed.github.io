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

  /* type per theme: fetch the theme's families before switching, so no fallback flashes */
  var THEME_FONTS = {
    midnight: { latin: 'Sora', ar: 'Almarai', weights: ['400', '600'] },
    neon: { latin: 'Space Grotesk', ar: 'IBM Plex Sans Arabic', weights: ['400', '500'] },
    glass: { latin: 'Figtree', ar: 'Tajawal', weights: ['300', '500'] }
  };

  function applyTheme(name, save) {
    var f = THEME_FONTS[name];
    if (!f || !document.fonts || !document.fonts.load || root.getAttribute('data-theme') === name) {
      paintTheme(name, save);
      return;
    }
    var jobs = f.weights.map(function (w) {
      return document.fonts.load(w + ' 16px "' + f.latin + '"');
    });
    jobs.push(document.fonts.load('400 16px "' + f.ar + '"', '\u0631\u0626\u064a\u0633'));
    var done = false;
    var go = function () { if (!done) { done = true; paintTheme(name, save); } };
    setTimeout(go, 1000);
    Promise.all(jobs).then(go, go);
  }

  /* portrait per theme: swap only after the file is ready, so no blank frame */
  var PORTRAITS = {
    cream: { src: 'assets/portraits/cream-760.webp',
             srcset: 'assets/portraits/cream-480.webp 480w, assets/portraits/cream-760.webp 760w',
             alt: 'Mamdouh Yaseen Ahmed, smiling, photographed outdoors at night.' },
    midnight: { src: 'assets/portrait.webp',
                srcset: '',
                alt: 'Mamdouh Yaseen Ahmed photographed outdoors, arms folded.' },
    neon: { src: 'assets/portraits/neon-760.webp',
            srcset: 'assets/portraits/neon-480.webp 480w, assets/portraits/neon-760.webp 760w',
            alt: 'Mamdouh Yaseen Ahmed seated on the steps of a conference stage.' },
    glass: { src: 'assets/portraits/glass-760.webp',
             srcset: 'assets/portraits/glass-480.webp 480w, assets/portraits/glass-760.webp 760w',
             alt: 'Mamdouh Yaseen Ahmed smiling in a warm indoor portrait.' }
  };
  var portrait = document.getElementById('hero-portrait');

  function setPortrait(name) {
    var p = PORTRAITS[name] || PORTRAITS.cream;
    if (!portrait) { return; }
    if (portrait.getAttribute('src') === p.src) { return; }
    var pre = new Image();
    pre.onload = pre.onerror = function () {
      portrait.setAttribute('srcset', p.srcset);
      portrait.setAttribute('src', p.src);
      portrait.setAttribute('alt', p.alt);
    };
    pre.src = p.src;
  }

  function paintTheme(name, save) {
    if (allowed.indexOf(name) < 0) { name = 'cream'; }
    setPortrait(name);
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

  /* project diagrams: draw the strokes once on first entry, then fade the nodes */
  var diagrams = Array.prototype.slice.call(document.querySelectorAll('svg.diagram'));
  var GEO = 'line,path,polyline,polygon,rect,circle,ellipse';

  function arm(svg) {
    var shapes = Array.prototype.slice.call(svg.querySelectorAll(GEO));
    var strokes = [], fills = [];
    shapes.forEach(function (el) {
      if (typeof el.getTotalLength !== 'function') { return; }
      var cs = window.getComputedStyle(el);
      var sw = parseFloat(cs.strokeWidth) || 0;
      if (cs.stroke !== 'none' && sw > 0 && cs.fill === 'none') {
        var L = 0;
        try { L = el.getTotalLength(); } catch (e) { L = 0; }
        if (L > 0.5) {
          el.style.strokeDasharray = L.toFixed(1) + ' ' + (L + 2).toFixed(1);
          el.style.strokeDashoffset = L.toFixed(1);
          strokes.push(el);
        }
      } else if (cs.fill !== 'none' && cs.fill !== 'rgba(0, 0, 0, 0)') {
        el.style.opacity = '0';
        fills.push(el);
      }
    });
    svg.__draw = function () {
      strokes.forEach(function (el, i) {
        el.style.transition = 'stroke-dashoffset 780ms cubic-bezier(0.4,0.1,0.2,1) ' + Math.min(i * 32, 700) + 'ms';
        el.style.strokeDashoffset = '0';
      });
      fills.forEach(function (el, i) {
        el.style.transition = 'opacity 620ms ease ' + (420 + Math.min(i * 55, 620)) + 'ms';
        el.style.opacity = '1';
      });
    };
  }

  if (diagrams.length && 'IntersectionObserver' in window && !reduce.matches) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          if (!e.target.__armed) { arm(e.target); e.target.__armed = true; }
          e.target.__draw();
          dio.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });
    diagrams.forEach(function (svg) { dio.observe(svg); });
  }

  var bar = document.querySelector('.topbar');
  if (bar) {
    var onScroll = function () {
      bar.classList.toggle('is-stuck', window.scrollY > 6);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* section in view: mark the matching nav link, quiet and reversible */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  if (navLinks.length) {
    var targets = navLinks.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    });
    var lastActive = null;
    var sync = function () {
      var bar = document.querySelector('.topbar');
      var line = (bar ? bar.getBoundingClientRect().height : 0) + Math.round(window.innerHeight * 0.22);
      var current = null;
      for (var i = 0; i < targets.length; i++) {
        var el = targets[i];
        if (!el) { continue; }
        var r = el.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) { current = navLinks[i]; }
      }
      var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) { current = navLinks[navLinks.length - 1]; }
      if (current === lastActive) { return; }
      lastActive = current;
      navLinks.forEach(function (a) {
        if (a === current) { a.setAttribute('aria-current', 'true'); }
        else { a.removeAttribute('aria-current'); }
      });
    };
    var queued = false;
    var onScrollSpy = function () {
      if (queued) { return; }
      queued = true;
      window.requestAnimationFrame(function () { queued = false; sync(); });
    };
    window.addEventListener('scroll', onScrollSpy, { passive: true });
    window.addEventListener('resize', onScrollSpy, { passive: true });
    window.addEventListener('hashchange', onScrollSpy);
    sync();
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
