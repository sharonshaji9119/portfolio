(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mode = 'offense';
  var lines = { offense: 'I learn how systems break.', defense: 'I learn how breaches get noticed.' };

  /* Split name into letters */
  document.querySelectorAll('[data-split]').forEach(function (el, w) {
    var t = el.textContent; el.textContent = '';
    t.split('').forEach(function (c, i) {
      var s = document.createElement('span');
      s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true');
      s.style.animationDelay = (0.08 * (i + w * 6)) + 's';
      el.appendChild(s);
    });
  });

  /* Typing line */
  var lineEl = document.getElementById('modeLine'), srEl = document.getElementById('modeSr'), typer;
  function typeLine(text) {
    clearInterval(typer); srEl.textContent = text;
    if (reduce) { lineEl.textContent = text; return; }
    var i = 0; lineEl.textContent = '';
    typer = setInterval(function () {
      lineEl.textContent = text.slice(0, ++i);
      if (i >= text.length) clearInterval(typer);
    }, 38);
  }

  /* Viewpoint switch */
  var buttons = document.querySelectorAll('.switch button');
  function setMode(m, first) {
    mode = m; root.setAttribute('data-mode', m);
    typeLine(lines[m]);
    buttons.forEach(function (b) {
      b.setAttribute('aria-checked', String(b.dataset.set === m));
      b.tabIndex = b.dataset.set === m ? 0 : -1;
    });
    try { localStorage.setItem('mode', m); } catch (e) {}
    if (!first && net) net.setMode(m);
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.dataset.set); });
    b.addEventListener('keydown', function (e) {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
      e.preventDefault();
      var n = b.dataset.set === 'offense' ? 'defense' : 'offense';
      setMode(n); document.querySelector('[data-set="' + n + '"]').focus();
    });
  });

  /* Network canvas: attackers scan, defenders catch */
  var net = null;
  (function () {
    var cv = document.getElementById('net'); if (!cv) return;
    var ctx = cv.getContext('2d'), hero = document.getElementById('top');
    var W, H, dpr, nodes = [], pings = [], mouse = { x: -999, y: -999 }, running = false, last = 0, next = 0;
    var col = {};
    function colors() {
      var s = getComputedStyle(root);
      col.off = s.getPropertyValue('--off').trim(); col.def = s.getPropertyValue('--def').trim();
      col.ink = s.getPropertyValue('--ink').trim();
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, Math.max(22, W * H / 14000)));
      nodes = [];
      for (var i = 0; i < n; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: 2 + Math.random() * 2, hit: 0 });
    }
    function ping(n) {
      pings.push({ n: n, t: 0 });
      n.hit = 1;
    }
    function nearest(x, y) {
      var b = null, bd = 1e9;
      nodes.forEach(function (n) { var d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; b = n; } });
      return b;
    }
    function rgba(hex, a) {
      var v = parseInt(hex.slice(1), 16);
      return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')';
    }
    function frame(ts) {
      if (!running) return;
      var dt = Math.min(48, ts - last); last = ts;
      ctx.clearRect(0, 0, W, H);
      var acc = mode === 'offense' ? col.off : col.def;
      nodes.forEach(function (n) {
        n.x += n.vx * dt / 16; n.y += n.vy * dt / 16;
        if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1;
        var dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 130 && d > 1) { n.x += dx / d * .6; n.y += dy / d * .6; }
        n.hit = Math.max(0, n.hit - dt / 2500);
      });
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) { ctx.strokeStyle = rgba(col.ink, .13 * (1 - d / 130)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        var md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (md < 170) { ctx.strokeStyle = rgba(acc, .6 * (1 - md / 170)); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      }
      nodes.forEach(function (n) {
        ctx.fillStyle = n.hit > 0 ? rgba(col.off, .4 + n.hit * .6) : rgba(col.ink, .42);
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r + n.hit * 2, 0, 6.283); ctx.fill();
      });
      pings = pings.filter(function (p) { return p.t < 1800; });
      pings.forEach(function (p) {
        p.t += dt; var n = p.n, k = p.t / 1800;
        ctx.lineWidth = 2;
        ctx.strokeStyle = rgba(col.off, (1 - k) * .8);
        ctx.beginPath(); ctx.arc(n.x, n.y, 6 + k * 60, 0, 6.283); ctx.stroke();
        if (mode === 'defense' && p.t > 350) {
          var c = Math.min(1, (p.t - 350) / 300);
          ctx.strokeStyle = rgba(col.def, (1 - k * .6));
          ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(n.x, n.y, 14 * c, 0, 6.283); ctx.stroke();
          ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(n.x - 4, n.y); ctx.lineTo(n.x - 1, n.y + 3); ctx.lineTo(n.x + 5, n.y - 4); ctx.stroke();
        }
      });
      if (ts > next) { ping(nodes[Math.floor(Math.random() * nodes.length)]); next = ts + (mode === 'offense' ? 1400 : 2000); }
      requestAnimationFrame(frame);
    }
    function start() { if (!running && !reduce) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
    function stop() { running = false; }
    function still() { ctx.clearRect(0, 0, W, H); nodes.forEach(function (n) { ctx.fillStyle = rgba(col.ink, .35); ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.283); ctx.fill(); }); }
    colors(); size();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); if (reduce) still(); }, 150); });
    hero.addEventListener('mousemove', function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('mouseleave', function () { mouse.x = mouse.y = -999; });
    hero.addEventListener('click', function (e) { if (e.target.closest('button,a')) return; var r = cv.getBoundingClientRect(); ping(nearest(e.clientX - r.left, e.clientY - r.top)); });
    new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(hero);
    if (reduce) still();
    net = { setMode: function (m) { colors(); } };
  })();

  var saved = null; try { saved = localStorage.getItem('mode'); } catch (e) {}
  setMode(saved === 'defense' ? 'defense' : 'offense', true);

  /* Scroll reveal */
  var rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    rev.forEach(function (r) { io.observe(r); });
  } else rev.forEach(function (r) { r.classList.add('in'); });

  /* Progress bar and active nav link */
  var bar = document.querySelector('.progress'), links = document.querySelectorAll('.bar nav a');
  var secs = Array.prototype.map.call(links, function (a) { return document.querySelector(a.getAttribute('href')); });
  function onScroll() {
    var h = document.documentElement;
    bar.style.transform = 'scaleX(' + (h.scrollTop / (h.scrollHeight - h.clientHeight || 1)) + ')';
    var cur = -1; secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
    links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Cursor ring */
  if (!reduce && matchMedia('(pointer: fine)').matches) {
    var c = document.createElement('div'); c.className = 'cursor'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
    var tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener('mousemove', function (e) { tx = e.clientX; ty = e.clientY; c.classList.add('on'); });
    document.addEventListener('mouseleave', function () { c.classList.remove('on'); });
    document.querySelectorAll('a,button,.pairs__row,.projects li').forEach(function (el) {
      el.addEventListener('mouseenter', function () { c.classList.add('big'); });
      el.addEventListener('mouseleave', function () { c.classList.remove('big'); });
    });
    (function loop() { cx += (tx - cx) * .2; cy += (ty - cy) * .2; c.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; requestAnimationFrame(loop); })();
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
