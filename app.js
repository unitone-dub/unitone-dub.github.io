(function () {
  'use strict';
  var root = document.documentElement;
  var d = document;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduce = !!(reduceMQ && reduceMQ.matches);
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ---------------- الثيم ---------------- */
  if (store.get('unitone-theme') === 'light') root.setAttribute('data-theme', 'light');
  var btn = $('#themeBtn');
  function syncTheme() {
    var light = root.getAttribute('data-theme') === 'light';
    btn.setAttribute('aria-pressed', String(!light));
    $('.theme-txt', btn).textContent = light ? 'نهاري' : 'ليلي';
    btn.setAttribute('aria-label', light ? 'التبديل للوضع الداكن' : 'التبديل للوضع الفاتح');
  }
  if (btn) {
    syncTheme();
    btn.addEventListener('click', function () {
      var light = root.getAttribute('data-theme') === 'light';
      if (light) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', 'light');
      store.set('unitone-theme', light ? 'dark' : 'light');
      syncTheme();
    });
  }

  /* ---------------- قائمة الأقسام على الموبايل ---------------- */
  var navBtn = $('#navBtn');
  var sheet = $('#sheet');
  if (navBtn && sheet) {
    var setSheet = function (open) {
      sheet.classList.toggle('open', open);
      navBtn.setAttribute('aria-expanded', String(open));
    };
    navBtn.addEventListener('click', function () { setSheet(!sheet.classList.contains('open')); });
    sheet.addEventListener('click', function (e) { if (e.target.closest('a')) setSheet(false); });
    d.addEventListener('click', function (e) {
      if (!sheet.classList.contains('open')) return;
      if (e.target.closest('#sheet') || e.target.closest('#navBtn')) return;
      setSheet(false);
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setSheet(false); });
  }

  /* ---------------- أيام من أول يوم ---------------- */
  var START_UTC = Date.UTC(2024, 0, 29);
  var cairoFmt = null;
  try {
    cairoFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  } catch (e) {}
  function cairoParts() {
    if (!cairoFmt) {
      var x = new Date();
      return { year: x.getFullYear(), month: x.getMonth() + 1, day: x.getDate(), hour: x.getHours(), minute: x.getMinutes(), second: x.getSeconds() };
    }
    var out = {}, parts = cairoFmt.formatToParts(new Date());
    for (var i = 0; i < parts.length; i++) out[parts[i].type] = parts[i].value;
    return out;
  }
  function daysSince() {
    var p = cairoParts();
    return Math.max(0, Math.round((Date.UTC(+p.year, +p.month - 1, +p.day) - START_UTC) / 86400000));
  }
  var dc = $('#daysCount');
  var pn = $('#pctNum');
  var animLeft = 0;
  function paintDays() { if (dc && !animLeft) dc.textContent = String(daysSince()); }
  paintDays();
  (function midnight() {
    var p = cairoParts();
    var secs = ((+p.hour) % 24) * 3600 + (+p.minute) * 60 + (+p.second);
    setTimeout(function () { paintDays(); midnight(); }, (86400 - secs) * 1000 + 1500);
  })();
  d.addEventListener('visibilitychange', function () { if (!d.hidden) paintDays(); });
  function countUp(el, target, dur) {
    if (!el) return;
    animLeft++;
    var t0 = null;
    function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) { requestAnimationFrame(step); return; }
      el.textContent = String(target);
      animLeft--;
      if (!animLeft && el === dc) paintDays();
    }
    requestAnimationFrame(step);
  }
  var started = false;
  function runNumbers() {
    if (started) return; started = true;
    countUp(dc, daysSince(), 2200);
    countUp(pn, 100, 2200);
  }
  var statsEl = $('.stats');
  if (statsEl && 'IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { runNumbers(); sio.disconnect(); break; }
    }, { threshold: 0.25 });
    sio.observe(statsEl);
  } else runNumbers();

  /* ---------------- مشاركة ---------------- */
  var share = $('#shareBtn');
  if (share) share.addEventListener('click', function () {
    var url = location.origin + '/';
    var label = share.getAttribute('data-label') || share.textContent;
    share.setAttribute('data-label', label);
    var done = function () {
      share.textContent = 'اتنسخ اللينك ✦ ابعته لأصحابك';
      setTimeout(function () { share.textContent = label; }, 2200);
    };
    if (navigator.share) { navigator.share({ title: 'يونيتون', url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done);
    else done();
  });

  /* ---------------- الإعلانات: تحميل وتشغيل بالضغط ---------------- */
  $$('.ad').forEach(function (ad) {
    var face = $('.ad-face', ad);
    if (!face) return;
    face.addEventListener('click', function () {
      // إعلان واحد بس بيشتغل: وقّف أي فيديو تاني
      [].forEach.call(d.querySelectorAll('.ad video'), function (o) { o.pause(); });
      var poster = $('.ad-poster', face);
      var v = d.createElement('video');
      v.src = ad.getAttribute('data-src');
      if (poster) v.poster = poster.getAttribute('src');
      v.controls = true; v.playsInline = true; v.preload = 'metadata';
      v.setAttribute('playsinline', '');
      v.addEventListener('loadedmetadata', function () {
        if ($('.ad-dur', ad)) return;
        var tag = d.createElement('span');
        tag.className = 'ad-dur';
        var m = Math.floor(v.duration / 60), s = Math.round(v.duration % 60);
        tag.textContent = (m ? m + ':' : '0:') + (s < 10 ? '0' + s : s);
        ad.appendChild(tag);
      });
      ad.appendChild(v);
      face.remove();
      v.play().catch(function () {});
    });
  });


  /* ---------------- يوني بابل: الأسئلة + الأعمال ---------------- */
  (function babel() {
    var btn = $('#lilyBtn'), panel = $('#lilyPanel'), qs = $('#lilyQs'),
        ans = $('#lilyA'), link = $('#lilyLink'),
        worksBtn = $('#lilyWorks'), worksBox = $('#lilyWorksBox'),
        chips = $('#lilyChips'), list = $('#lilyList'), epList = $('#epList');
    if (!btn || !panel) return;
    var filter = 'all';

    function applyWorks() {
      if (!list) return;
      [].forEach.call(list.children, function (li) {
        li.hidden = !(filter === 'all' || li.getAttribute('data-f') === filter);
      });
    }
    function setWorks(open) {
      if (!worksBox) return;
      worksBox.hidden = !open;
      if (worksBtn) worksBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        if (ans) ans.textContent = '';
        if (link) link.hidden = true;
        filter = 'all';
        if (chips) [].forEach.call(chips.children, function (x) { x.classList.toggle('on', x.getAttribute('data-f') === 'all'); });
        applyWorks();
        setTimeout(function () {
          var f = chips && chips.querySelector('button');
          if (f) f.focus();
        }, 50);
      }
    }
    function setPanel(open) {
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) setWorks(false);
    }
    function isPanelOpen() { return !panel.hidden; }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setPanel(!isPanelOpen());
    });
    if (worksBtn) worksBtn.addEventListener('click', function () { setWorks(worksBox.hidden); });
    if (chips) chips.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      filter = b.getAttribute('data-f');
      [].forEach.call(chips.children, function (x) { x.classList.toggle('on', x === b); });
      applyWorks();
    });
    if (qs) qs.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b === worksBtn) return;
      if (b.getAttribute('data-works')) { setWorks(true); return; }
      if (ans) ans.textContent = b.getAttribute('data-a') || '';
      var href = b.getAttribute('data-href');
      if (link) {
        if (href) {
          link.href = href;
          link.textContent = b.getAttribute('data-cta') || 'افتح';
          link.hidden = false;
        } else {
          link.hidden = true;
        }
      }
      setWorks(false);
    });
    var heroW = $('#heroWorks');
    if (heroW) heroW.addEventListener('click', function () {
      setPanel(true);
      setWorks(true);
      setTimeout(function () { btn.focus(); }, 60);
    });
    // يختفي الزر لما شريط الألوان يعدي من تحته عشان اللوجو ما يغطيش الكلام
    var ticker = document.querySelector('.ticker'), lilyWrap = $('.lily');
    if (ticker && lilyWrap) {
      var raf = false;
      var upd = function () {
        raf = false;
        var r = ticker.getBoundingClientRect(), vh = window.innerHeight || 800;
        var over = r.bottom > vh - 86 && r.top < vh - 4;
        lilyWrap.classList.toggle('hide', over && panel.hidden);
      };
      window.addEventListener('scroll', function () {
        if (!raf) { raf = true; requestAnimationFrame(upd); }
      }, { passive: true });
      window.addEventListener('resize', upd);
      upd();
    }
    d.addEventListener('click', function (e) {
      if (!isPanelOpen()) return;
      if (panel.contains(e.target) || btn.contains(e.target) || (heroW && heroW.contains(e.target))) return;
      setPanel(false);
    });
    d.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && isPanelOpen()) {
        setPanel(false);
        btn.focus();
      }
    });
  })();

  /* ---------------- ظهور العناصر مع السكرول ---------------- */
  var rvSel = '.sec .wrap > *, .eps li, .role-card, .ig-actions > *';
  if ('IntersectionObserver' in window && !reduce) {
    var rv = $$(rvSel);
    rv.forEach(function (el, i) {
      el.classList.add('rv');
      el.style.setProperty('--d', Math.min(i % 6 * 45, 180) + 'ms');
    });
    var rio = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (!es[i].isIntersecting) continue;
        es[i].target.classList.add('in');
        rio.unobserve(es[i].target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    rv.forEach(function (el) { rio.observe(el); });
  }

  /* ---------------- شريط التقدم + زرار لفوق (قراءة واحدة للسكرول) ---------------- */
  var pbar = $('#progBar'), topBtn = $('#totop');
  var docH = 0, ticking = false;
  function measure() { docH = root.scrollHeight - root.clientHeight; }
  measure();
  window.addEventListener('resize', measure);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure);
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.pageYOffset || root.scrollTop;
      if (pbar) pbar.style.transform = 'scaleX(' + (docH > 0 ? Math.min(1, y / docH).toFixed(3) : 0) + ')';
      if (topBtn) topBtn.classList.toggle('on', y > 640);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (topBtn) topBtn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------------- الرابط النشط في القائمة ---------------- */
  var navLinks = $$('.nav a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var map = {}, cur = null;
    navLinks.forEach(function (a) { var t = d.querySelector(a.getAttribute('href')); if (t) map[t.id] = a; });
    var nio = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (!es[i].isIntersecting) continue;
        var a = map[es[i].target.id];
        if (!a || a === cur) continue;
        if (cur) { cur.classList.remove('on'); cur.removeAttribute('aria-current'); }
        a.classList.add('on'); a.setAttribute('aria-current','true'); cur = a;
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var el = d.getElementById(id); if (el) nio.observe(el); });
  }

  /* ---------------- وقف الحركة اللي بره الشاشة (موبايل أسرع) ---------------- */
  var heroArt = $('.hero-art'), ticker = $('.ticker');
  if ('IntersectionObserver' in window && heroArt) {
    var pio = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        heroArt.classList.toggle('paused', !es[i].isIntersecting);
        if (ticker) ticker.classList.toggle('paused', !es[i].isIntersecting);
      }
    }, { threshold: 0 });
    pio.observe($('.hero') || heroArt);
  }

  /* ================= البرق ================= */
  (function storm() {
    var box = $('#storm');
    if (!box) return;
    var svg = $('.bolts', box);
    var layers = $$('.flashlay', box);
    var heroSec = $('.hero') || box;
    var logoEl = $('.logo-wrap') || $('.hero-logo');
    var visible = true, hidden = false, timer = null, lastStrong = 0, peakLog = [];
    var NS = 'http://www.w3.org/2000/svg';
    var W = 390, H = 700;

    function measure() {
      W = box.clientWidth || 390;
      H = box.clientHeight || 700;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('preserveAspectRatio', 'none');
    }
    measure();
    addEventListener('resize', measure);

    // مركز اللوجو بالبكسل جوه مساحة العاصفة
    function center() {
      var b = box.getBoundingClientRect();
      var r = (logoEl || box).getBoundingClientRect();
      var cx = r.left - b.left + r.width / 2;
      var cy = r.top - b.top + r.height / 2;
      if (!(cx > 0 && cy > 0)) { cx = W / 2; cy = H * 0.34; }
      return { x: cx, y: cy, rad: Math.max(28, Math.min(r.width, W * 0.9) / 2) };
    }

    function px(n) { return n.toFixed(1); }

    // خط متعرج: نقطة بداية + اتجاه + طول + عدد كسور
    function genPath(x, y, ang, len, steps, level) {
      var pts = [[x, y]], cx = x, cy = y, a = ang, i;
      for (i = 1; i <= steps; i++) {
        a += rand(-0.34, 0.34);
        var l = (len / steps) * rand(0.68, 1.32);
        cx += Math.cos(a) * l;
        cy += Math.sin(a) * l;
        pts.push([cx, cy]);
      }
      var d = 'M' + px(pts[0][0]) + ' ' + px(pts[0][1]);
      for (i = 1; i < pts.length; i++) d += ' L' + px(pts[i][0]) + ' ' + px(pts[i][1]);
      return { d: d, pts: pts, ang: a, level: level };
    }

    // كل ضربة ليها شكل مختلف: نازلة على اللوجو، أو عابرة، أو شرخة قصيرة
    function buildBolt() {
      var c = center(), out = [], ang, x0, y0, len, steps, kind = Math.random();
      if (kind < 0.58) {
        ang = rand(0, Math.PI * 2);
        var r0 = c.rad + rand(22, 84);
        x0 = c.x + Math.cos(ang) * r0;
        y0 = c.y + Math.sin(ang) * r0 * 0.85;
        ang = ang + Math.PI + rand(-0.4, 0.4);
        len = rand(c.rad * 1.3, c.rad * 2.3);
        steps = 4 + Math.floor(rand(0, 3));
      } else if (kind < 0.85) {
        var side = Math.random() < 0.5 ? -1 : 1;
        x0 = c.x + side * (c.rad + rand(46, 120));
        y0 = c.y + rand(-c.rad * 1.5, c.rad * 0.55);
        ang = (side > 0 ? Math.PI : 0) + rand(-0.5, 0.5);
        len = rand(c.rad * 1.2, c.rad * 2.2);
        steps = 5 + Math.floor(rand(0, 3));
      } else {
        ang = rand(0, Math.PI * 2);
        var r1 = c.rad * rand(0.55, 1.05);
        x0 = c.x + Math.cos(ang) * r1;
        y0 = c.y + Math.sin(ang) * r1 * 0.85;
        ang += rand(-1, 1);
        len = rand(c.rad * 0.5, c.rad * 0.95);
        steps = 3 + Math.floor(rand(0, 2));
      }
      var main = genPath(x0, y0, ang, len, steps, 0);
      out.push(main);
      var nb = 2 + Math.floor(rand(0, 2)), b, k, p, bang, br, k2, q2;
      for (b = 0; b < nb; b++) {
        k = 1 + Math.floor(rand(0, Math.max(1, main.pts.length - 2)));
        p = main.pts[Math.min(k, main.pts.length - 1)];
        bang = main.ang + (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 1.05);
        br = genPath(p[0], p[1], bang, len * rand(0.45, 0.75), 3 + Math.floor(rand(0, 2)), 1);
        out.push(br);
        if (Math.random() < 0.45) {
          k2 = 1 + Math.floor(rand(0, Math.max(1, br.pts.length - 2)));
          q2 = br.pts[Math.min(k2, br.pts.length - 1)];
          out.push(genPath(q2[0], q2[1], br.ang + (Math.random() < 0.5 ? -1 : 1) * rand(0.45, 0.95), len * rand(0.1, 0.22), 2, 2));
        }
      }
      return out;
    }

    // وميضين بالكتير في الضربة: طلعة قوية وطلعة أهدى
    var boltFrames = [
      { opacity: 0 },
      { opacity: 1, offset: 0.05 },
      { opacity: 0.1, offset: 0.13 },
      { opacity: 0.9, offset: 0.19 },
      { opacity: 0, offset: 0.36 }
    ];

    function drawBolt() {
      var shapes = buildBolt(), dur = rand(340, 560);
      shapes.forEach(function (s) {
        var cls = s.level === 0 ? ['halo', 'glow', 'core'] : (s.level === 1 ? ['glow', 'core'] : ['core']);
        cls.forEach(function (cn) {
          var p = d.createElementNS(NS, 'path');
          p.setAttribute('d', s.d);
          p.setAttribute('class', cn + (s.level ? ' b' + s.level : ''));
          svg.appendChild(p);
          if (p.animate) p.animate(boltFrames, { duration: dur, easing: 'steps(1,end)' });
          setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 780);
        });
        if (s.level === 0) {
          var e = s.pts[s.pts.length - 1];
          var ci = d.createElementNS(NS, 'circle');
          ci.setAttribute('cx', px(e[0]));
          ci.setAttribute('cy', px(e[1]));
          ci.setAttribute('r', rand(1.6, 3.2).toFixed(1));
          ci.setAttribute('class', 'spark');
          svg.appendChild(ci);
          if (ci.animate) ci.animate(boltFrames, { duration: dur, easing: 'steps(1,end)' });
          setTimeout(function () { if (ci.parentNode) ci.parentNode.removeChild(ci); }, 780);
        }
      });
    }

    // حد W3C: ٣ ومضات كحد أقصى في أي ثانية
    function takePeaks(n) {
      var now = (window.performance && performance.now) ? performance.now() : Date.now();
      peakLog = peakLog.filter(function (t) { return now - t < 1000; });
      var room = Math.max(0, 3 - peakLog.length);
      var k = Math.min(n, room);
      for (var i = 0; i < k; i++) peakLog.push(now);
      return k;
    }
    function flash(n) {
      if (reduce) return;
      // كل ومضة فيها طلعتين نور، فبنسجل الطلعات نفسها عشان السقف يفضل ٣ في الثانية
      n = Math.floor(takePeaks(n * 2) / 2);
      for (var i = 0; i < n; i++) {
        (function (i) {
          setTimeout(function () {
            var el = layers[Math.floor(rand(0, layers.length))];
            if (!el || !el.animate) return;
            el.animate([
              { opacity: 0 }, { opacity: 0.6, offset: 0.07 },
              { opacity: 0.05, offset: 0.18 }, { opacity: 0.3, offset: 0.26 },
              { opacity: 0, offset: 0.46 }
            ], { duration: rand(420, 580), easing: 'steps(1,end)' });
          }, i * 130);
        })(i);
      }
    }
    function shake() {
      if (reduce) return;
      if (box.animate) box.animate([
        { transform: 'translate3d(0,0,0)' },
        { transform: 'translate3d(-1.2px,0.8px,0)', offset: 0.15 },
        { transform: 'translate3d(1.2px,-1px,0)', offset: 0.32 },
        { transform: 'translate3d(-0.8px,1px,0)', offset: 0.48 },
        { transform: 'translate3d(0.8px,-0.6px,0)', offset: 0.66 },
        { transform: 'translate3d(0,0,0)' }
      ], { duration: 620, easing: 'ease-out' });
    }
    function pageFlash() {
      if (reduce) return;
      if (!takePeaks(1)) return;
      d.body.classList.add('flash-page');
      setTimeout(function () { d.body.classList.remove('flash-page'); }, 560);
    }
    function strike(power) {
      drawBolt();
      if (power > 1) setTimeout(drawBolt, rand(80, 160));
      flash(power >= 2 ? 2 : 1);
      shake();
      if (power >= 3 && Date.now() - lastStrong > 22000) { lastStrong = Date.now(); pageFlash(); }
    }
    function schedule() {
      clearTimeout(timer);
      var base = reduce ? 10500 : 6800;
      timer = setTimeout(fire, rand(base * 0.75, base * 1.85));
    }
    function fire() {
      if (!hidden && visible) {
        var r = Math.random();
        var power = r < 0.22 ? 3 : (r < 0.62 ? 2 : 1);
        strike(power);
        if (Math.random() < 0.3) setTimeout(function () { if (!hidden && visible) { drawBolt(); flash(1); } }, rand(190, 380));
      }
      schedule();
    }
    if ('IntersectionObserver' in window) {
      var vio = new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
      }, { threshold: 0 });
      vio.observe(heroSec);
    }
    d.addEventListener('visibilitychange', function () { hidden = d.hidden; });
    // أول ضربة بعد شوية هدوء، مش أول ما الصفحة تفتح
    timer = setTimeout(fire, rand(2200, 4200));
  })();
})();

