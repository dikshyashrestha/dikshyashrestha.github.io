/* Dikshya Shrestha portfolio: shimmering character art, sparkle trail, pause control,
   project picker (work page) and the click-to-spawn creature layer with the shark reset. */
(function () {
  'use strict';
  var ART = window.ART;
  var page = document.getElementById('page');
  if (!page || !ART) return;
  var fx = document.getElementById('fx');
  var pauseBtn = document.getElementById('pause');
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var paused = false;

  /* ---------- 1. Shimmer: swap character-art frames ---------- */
  var arts = Array.prototype.slice.call(document.querySelectorAll('[data-art]'));
  var PING = [0, 1, 2, 1];
  var tick = 0;
  function frameFor(key, f) {
    switch (key) {
      case 'walk': return ART.CRAB.walk[f % 3];
      case 'wave': return ART.CRAB.wave[PING[f % 4]];
      case 'star': return ART.STAR[f % 3];
      case 'seahorse': return ART.SEAH[f % 3];
      case 'weed': return ART.WEED[f % 3];
      case 'jelly': return ART.FR[f % 4];
    }
    return null;
  }
  if (!reduce) {
    setInterval(function () {
      if (paused || document.hidden) return;
      tick = (tick + 1) % 12;
      for (var i = 0; i < arts.length; i++) {
        var txt = frameFor(arts[i].getAttribute('data-art'), tick);
        if (txt != null) arts[i].textContent = txt;
      }
    }, 260);
  }

  /* ---------- 2. Sparkle trail ---------- */
  var lastDust = 0, dustN = 0;
  var GLYPHS = ['✦', '✧', '·', '*', '+', '✶'];
  var DCOL = ['#4a40d8', '#ff6fae', '#ffb52e', '#4fb3ff', '#8f7bff'];
  page.addEventListener('pointermove', function (e) {
    if (paused || reduce) return;
    var now = Date.now();
    if (now - lastDust < 35) return;
    lastDust = now;
    dustN++;
    var r = page.getBoundingClientRect();
    var s = document.createElement('span');
    s.className = 'dust';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = GLYPHS[dustN % 6];
    s.style.left = Math.round(e.clientX - r.left) + 'px';
    s.style.top = Math.round(e.clientY - r.top) + 'px';
    s.style.color = DCOL[(dustN * 3) % 5];
    s.style.fontSize = (10 + (dustN % 3) * 5) + 'px';
    s.style.setProperty('--dx', Math.round(Math.random() * 44 - 22) + 'px');
    page.appendChild(s);
    setTimeout(function () { s.remove(); }, 900);
  });

  /* ---------- 3. Pause control ---------- */
  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      paused = !paused;
      page.classList.toggle('paused', paused);
      pauseBtn.textContent = paused ? '▶ play animation' : '❚❚ pause animation';
      if (!paused) kick();
    });
  }

  /* ---------- 4. Project picker (work page) ---------- */
  var P = window.PROJECTS;
  var pj = Array.prototype.slice.call(document.querySelectorAll('.pj'));
  function tex(marks, seed) {
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var lines = [];
    for (var i = 0; i < 18; i++) {
      var l = '';
      for (var j = 0; j < 70; j++) l += rnd() < 0.08 ? marks[Math.floor(rnd() * marks.length)] : ' ';
      lines.push(l);
    }
    return lines.join('\n');
  }
  function pick(i) {
    var c = P[i];
    pj.forEach(function (b, k) {
      var on = k === i;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.style.borderBottomColor = on ? '#4a40d8' : 'transparent';
      var st = b.querySelector('.pjstar');
      if (st) st.style.color = on ? '#4a40d8' : '#aaa5ef';
    });
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    set('pv-kind', c.kind.toLowerCase());
    set('pv-big', c.big);
    set('pv-name', c.name);
    set('pv-text', c.text);
    set('pv-stack', c.stack);
    var bg = document.getElementById('pv-bg');
    if (bg) bg.style.background = 'linear-gradient(165deg, ' + c.a + ', ' + c.b + ')';
    var tx = document.getElementById('pv-tex');
    if (tx) { tx.textContent = tex(Array.from(c.marks), 7 + i * 101); tx.style.color = c.ink; }
    var links = document.getElementById('pv-links'), dl = document.getElementById('pv-demo'), cl = document.getElementById('pv-code');
    if (links) links.style.display = (c.demo || c.code) ? 'flex' : 'none';
    if (dl) { dl.style.display = c.demo ? '' : 'none'; if (c.demo) dl.href = c.demo; }
    if (cl) { cl.style.display = c.code ? '' : 'none'; if (c.code) cl.href = c.code; }
  }
  if (P && pj.length) pj.forEach(function (b) {
    b.addEventListener('click', function () { pick(+b.getAttribute('data-i')); });
  });
  if (P && pj.length) pick(0);

  /* ---------- 5. Click-to-spawn creatures and the shark reset ---------- */
  var SP = ART.SP;
  var SPEC = {
    fish: { fs: 8, speed: 70, turn: 1.2, wob: 6, bub: 2600 },
    octo: { fs: 7, speed: 34, turn: 0.8, wob: 10, bub: 1100 },
    puff: { fs: 7, speed: 38, turn: 1.5, wob: 8, bub: 3000 },
    turtle: { fs: 7, speed: 24, turn: 0.5, wob: 4, bub: 3600 },
    sword: { fs: 7, speed: 115, turn: 1.0, wob: 3, bub: 2400 },
    shark: { fs: 8, speed: 70, hunt: 240, turn: 2.5, wob: 3, bub: 99999 }
  };
  var ORDER = ['fish', 'octo', 'puff', 'turtle', 'sword', 'shark'];
  var SKIP = 'a,button,input,textarea,select,label,summary,nav,footer,canvas,[role=button],[contenteditable],[data-nospawn]';
  var crit = [], bits = [], cyc = 0, mode = 'idle', raf = 0, lastT = 0;

  function dims(art, fs) {
    var rows = SP[art][0].split('\n');
    var cols = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
    return { w: cols * fs * 0.6, h: rows.length * fs };
  }

  page.addEventListener('click', function (e) {
    if (paused || mode !== 'idle' || !fx) return;
    if (e.target && e.target.closest && e.target.closest(SKIP)) return;
    var r = page.getBoundingClientRect();
    var kind = ORDER[cyc];
    cyc++;
    spawn(kind, e.clientX - r.left, e.clientY - r.top);
    if (kind === 'shark') mode = 'hunt';
    kick();
  });

  function spawn(kind, x, y) {
    var s = SPEC[kind], now = performance.now();
    var fs = Math.round(s.fs * (0.9 + Math.random() * 0.2) * 10) / 10;
    var d = dims(kind, fs);
    var dir = Math.random() < 0.5 ? -1 : 1;
    if (kind === 'shark') {
      var prey = crit.filter(function (c) { return !c.dying; });
      if (prey.length) dir = prey[0].x > x ? 1 : -1;
    }
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;left:0;top:0;will-change:transform;transform-origin:' + (d.w / 2) + 'px ' + (d.h / 2) + 'px';
    var pre = document.createElement('pre');
    pre.className = 'cr asm';
    pre.style.fontSize = fs + 'px';
    pre.style.lineHeight = fs + 'px';
    pre.textContent = SP[kind][0];
    wrap.appendChild(pre);
    fx.appendChild(wrap);
    var c = {
      kind: kind, fs: fs, w: d.w, h: d.h, x: x, y: y, el: wrap, pre: pre, idx: -1, art: kind,
      vx: dir * s.speed * 0.4, vy: 0, ang: dir > 0 ? 0 : Math.PI, face: dir,
      born: now, dying: 0, seed: Math.random() * 10,
      nextTurn: now + 1200 + Math.random() * 3000, nextBub: now + 800 + Math.random() * 2000,
      dash: 0, puffUntil: 0, nextPuff: now + 3500 + Math.random() * 4000, eatUntil: 0, exitDir: 0, r0: 0, gone: false
    };
    crit.push(c);
    setTimeout(function () { if (!c.dying) pre.classList.remove('asm'); }, 900);
    var marks = '@#%&*+=x:.~';
    for (var i = 0; i < 14; i++) {
      var a = Math.random() * Math.PI * 2, rad = 50 + Math.random() * 50;
      addBit(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.7, marks[i % marks.length],
        -Math.cos(a) * rad * 1.8, -Math.sin(a) * rad * 1.26, 0, 0.55, 8, '#4a40d8');
    }
  }

  function addBit(x, y, g, vx, vy, grav, life, size, color) {
    if (bits.length > 140) { var old = bits.shift(); old.el.remove(); }
    var el = document.createElement('span');
    el.className = 'bit';
    el.textContent = g;
    el.style.fontSize = size + 'px';
    el.style.color = color;
    fx.appendChild(el);
    bits.push({ el: el, x: x, y: y, vx: vx, vy: vy, grav: grav, life: life, max: life });
  }

  function kick() {
    if (raf || paused || !crit.length && !bits.length) return;
    lastT = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function loop(t) {
    raf = 0;
    var dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000));
    lastT = t;
    if (paused) return;
    step(dt, t);
    draw(t);
    if (crit.length || bits.length) raf = requestAnimationFrame(loop);
  }

  function bounds() {
    var r = page.getBoundingClientRect();
    var y0 = Math.max(0, -r.top), y1 = Math.min(r.height, window.innerHeight - r.top);
    if (y1 - y0 < 160) { y0 = 0; y1 = r.height; }
    return { x0: 0, x1: r.width, y0: y0, y1: y1, W: r.width };
  }

  function step(dt, t) {
    var B = bounds();
    var shark = null, i;
    for (i = 0; i < crit.length; i++) if (crit[i].kind === 'shark') shark = crit[i];
    for (i = 0; i < crit.length; i++) {
      var c = crit[i];
      if (c.dying) continue;
      if (c.kind === 'shark') sharkStep(c, dt, t, B); else swimStep(c, dt, t, B, shark);
    }
    crit = crit.filter(function (c) {
      var dead = c.gone || (c.dying && t - c.dying > 700);
      if (dead) c.el.remove();
      return !dead;
    });
    bits = bits.filter(function (b) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.grav * dt; b.life -= dt;
      if (b.life <= 0) { b.el.remove(); return false; }
      return true;
    });
  }

  function swimStep(c, dt, t, B, shark) {
    var s = SPEC[c.kind];
    var sp = reduce ? 0 : s.speed;
    if (t > c.nextTurn) { c.ang += (Math.random() - 0.5) * 2.2 * s.turn; c.nextTurn = t + 1500 + Math.random() * 3500; }
    var tx = Math.cos(c.ang), ty = Math.sin(c.ang) * 0.45;
    if (c.kind === 'octo') sp *= 0.45 + 0.8 * Math.max(0, Math.sin(t / 650 + c.seed));
    if (c.kind === 'sword') {
      if (!c.dash && Math.random() < dt * 0.15) c.dash = t + 650;
      if (c.dash > t) sp *= 3.2; else c.dash = 0;
    }
    if (c.kind === 'puff' && t > c.nextPuff) { c.puffUntil = t + 1700; c.nextPuff = t + 6000 + Math.random() * 6000; }
    if (shark && mode === 'hunt') {
      var dx = c.x - shark.x, dy = c.y - shark.y, dd = Math.hypot(dx, dy) || 1;
      if (dd < 420) {
        tx = dx / dd; ty = dy / dd;
        sp = reduce ? 0 : s.speed * 1.4 + 30;
        if (c.kind === 'puff') c.puffUntil = t + 900;
      }
    }
    var m = 70, pushed = false;
    if (c.x < B.x0 + m) { tx += 1.6; pushed = true; }
    if (c.x > B.x1 - m) { tx -= 1.6; pushed = true; }
    if (c.y < B.y0 + m) { ty += 1.6; pushed = true; }
    if (c.y > B.y1 - m) { ty -= 1.6; pushed = true; }
    if (pushed) c.ang = Math.atan2(ty, tx);
    var len = Math.hypot(tx, ty) || 1, k = 1 - Math.exp(-dt * 1.8);
    c.vx += (tx / len * sp - c.vx) * k;
    c.vy += (ty / len * sp * 0.7 - c.vy) * k;
    c.x = Math.min(B.x1 - 16, Math.max(B.x0 + 16, c.x + c.vx * dt));
    c.y = Math.min(B.y1 - 16, Math.max(B.y0 + 16, c.y + c.vy * dt));
    if (Math.abs(c.vx) > 5) c.face = c.vx > 0 ? 1 : -1;
    if (!reduce && t > c.nextBub) {
      c.nextBub = t + s.bub + Math.random() * 2000;
      addBit(c.x + c.face * c.w * 0.42, c.y - c.h * 0.15, Math.random() < 0.5 ? 'o' : '°', (Math.random() - 0.5) * 10, -28, -6, 2.2, 10, '#8f88ec');
    }
  }

  function sharkStep(c, dt, t, B) {
    var s = SPEC.shark;
    var prey = crit.filter(function (o) { return o.kind !== 'shark' && !o.dying; });
    if (reduce) {
      if (!c.r0) { c.r0 = t; prey.forEach(function (p) { kill(p, t); }); }
      if (t - c.r0 > 1300) finishShark(c);
      return;
    }
    var dvx = 0, dvy = 0, k = 1 - Math.exp(-dt * 3);
    if (mode === 'hunt') {
      if (!prey.length) {
        if (!crit.some(function (o) { return o.dying; })) { mode = 'exit'; c.exitDir = c.x < (B.x0 + B.x1) / 2 ? -1 : 1; }
        dvx = c.vx * 0.6; dvy = c.vy * 0.6;
      } else {
        var tg = prey[0], best = Infinity;
        prey.forEach(function (p) { var dd = Math.hypot(p.x - c.x, p.y - c.y); if (dd < best) { best = dd; tg = p; } });
        var dx = tg.x - c.x, dy = tg.y - c.y, dd = Math.hypot(dx, dy) || 1;
        var sp = t < c.eatUntil ? s.speed : s.hunt;
        dvx = dx / dd * sp; dvy = dy / dd * sp;
        if (dd < c.w * 0.3 + tg.w * 0.2) eat(tg, c, t);
      }
    } else if (mode === 'exit') {
      dvx = c.exitDir * s.hunt; dvy = ((B.y0 + B.y1) / 2 - c.y) * 0.4;
      k = 1 - Math.exp(-dt * 1.5);
    }
    c.vx += (dvx - c.vx) * k;
    c.vy += (dvy - c.vy) * k;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (mode === 'hunt') c.y = Math.min(B.y1 - 20, Math.max(B.y0 + 20, c.y));
    if (Math.abs(c.vx) > 8) c.face = c.vx > 0 ? 1 : -1;
    if (mode === 'exit' && (c.x < -c.w || c.x > B.W + c.w)) finishShark(c);
  }

  function kill(p, t) {
    p.dying = t;
    p.pre.classList.remove('asm');
    p.pre.classList.add('dis');
  }

  function eat(p, shark, t) {
    kill(p, t);
    shark.eatUntil = t + 480;
    var txt = SP[artOf(p, t)][0].replace(/\s/g, '');
    for (var i = 0; i < 22; i++) {
      var a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110;
      var g = i % 4 === 0 ? (Math.random() < 0.5 ? 'o' : '°') : txt[Math.floor(Math.random() * txt.length)];
      addBit(p.x, p.y, g, Math.cos(a) * v, Math.sin(a) * v * 0.7 - 20, -25, 0.7 + Math.random() * 0.6, i % 4 === 0 ? 11 : 8, i % 3 === 0 ? '#8f88ec' : '#4a40d8');
    }
  }

  function finishShark(c) { c.gone = true; mode = 'idle'; cyc = 0; }

  function artOf(c, now) {
    if (c.kind === 'puff' && c.puffUntil > now) return 'puffBig';
    if (c.kind === 'shark' && c.eatUntil > now) return 'sharkBite';
    return c.kind;
  }

  function draw(now) {
    for (var i = 0; i < crit.length; i++) {
      var c = crit[i];
      var art = artOf(c, now), fr = SP[art];
      var rate = c.kind === 'sword' && c.dash > now ? 80 : 170;
      var idx = reduce ? 0 : Math.floor(now / rate + c.seed * 3) % fr.length;
      if (idx !== c.idx || art !== c.art) { c.pre.textContent = fr[idx]; c.idx = idx; c.art = art; }
      var bob = reduce ? 0 : Math.sin(now / 800 + c.seed) * SPEC[c.kind].wob;
      c.el.style.transform = 'translate(' + (c.x - c.w / 2).toFixed(1) + 'px,' + (c.y - c.h / 2 + bob).toFixed(1) + 'px) scaleX(' + c.face + ')';
    }
    for (var j = 0; j < bits.length; j++) {
      var b = bits[j];
      b.el.style.transform = 'translate(' + b.x.toFixed(1) + 'px,' + b.y.toFixed(1) + 'px)';
      b.el.style.opacity = Math.max(0, b.life / b.max).toFixed(2);
    }
  }
})();
