/* Face verification demo: runs Dikshya's semi-hard triplet model (LFW, run 4) in the browser.
   Pipeline matches the project: square crop -> 112x112 RGB -> (pixel - 127.5) / 128,
   embedding of image + horizontal flip summed and L2-normalised (built into the ONNX graph),
   cosine similarity, threshold 0.435 from the run's held-out folds. Photos never leave the page. */
(function () {
  'use strict';
  var MODEL_URL = 'models/face_triplet_semihard_fp16.onnx';
  var ORT_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/';
  var THRESHOLD = 0.435;
  var SIZE = 112;
  // Where the face should sit in the square, matching LFW's deep-funneled 250x250 framing.
  var GUIDE = { cx: 0.5, cy: 0.5, rx: 0.2, ry: 0.27 };

  var statusEl = document.getElementById('demo-status');
  var btn = document.getElementById('compare');
  var resultEl = document.getElementById('result');
  var session = null, loading = null;

  function setStatus(t) { if (statusEl) statusEl.textContent = t; }

  function loadModel() {
    if (session) return Promise.resolve(session);
    if (loading) return loading;
    if (!window.ort) return Promise.reject(new Error('The model runtime did not load. Check your connection and reload.'));
    window.ort.env.wasm.wasmPaths = ORT_CDN;
    window.ort.env.wasm.numThreads = 1;
    setStatus('Loading the model (about 23 MB, first time only)…');
    loading = window.ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] })
      .then(function (s) { session = s; setStatus('Model ready.'); return s; })
      .catch(function (e) { loading = null; throw e; });
    return loading;
  }

  /* ---------- one photo slot: upload, pan, zoom ---------- */
  function Slot(root) {
    var self = this;
    this.canvas = root.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.input = root.querySelector('input[type=file]');
    this.zoom = root.querySelector('input[type=range]');
    this.hint = root.querySelector('.slot-hint');
    this.img = null; this.scale = 1; this.ox = 0; this.oy = 0;
    this.input.addEventListener('change', function () {
      var f = self.input.files && self.input.files[0];
      if (f) self.load(f);
    });
    this.zoom.addEventListener('input', function () { self.setZoom(+self.zoom.value); });
    var drag = null;
    this.canvas.addEventListener('pointerdown', function (e) {
      if (!self.img) return;
      drag = { x: e.clientX, y: e.clientY, ox: self.ox, oy: self.oy };
      self.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = self.canvas.width / self.canvas.clientWidth;
      self.ox = drag.ox + (e.clientX - drag.x) * k;
      self.oy = drag.oy + (e.clientY - drag.y) * k;
      self.clamp(); self.draw(); changed();
    });
    var end = function () { drag = null; };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
    this.canvas.addEventListener('wheel', function (e) {
      if (!self.img) return;
      e.preventDefault();
      var z = Math.min(+self.zoom.max, Math.max(+self.zoom.min, +self.zoom.value * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
      self.zoom.value = z; self.setZoom(z);
    }, { passive: false });
    this.draw();
  }
  Slot.prototype.load = function (file) {
    var self = this, url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      self.img = im; self.zoom.value = 1; self.setZoom(1, true);
      if (self.hint) self.hint.textContent = 'Drag to move, zoom with the slider, and fit the face inside the oval.';
      changed();
    };
    im.onerror = function () { if (self.hint) self.hint.textContent = 'That file could not be opened as an image.'; };
    im.src = url;
  };
  Slot.prototype.base = function () { var W = this.canvas.width; return W / Math.min(this.img.width, this.img.height); };
  Slot.prototype.setZoom = function (z, center) {
    if (!this.img) return;
    var W = this.canvas.width, old = this.scale, s = this.base() * z;
    if (center) { this.ox = (W - this.img.width * s) / 2; this.oy = (W - this.img.height * s) / 2; }
    else { var c = W / 2; this.ox = c - (c - this.ox) * s / old; this.oy = c - (c - this.oy) * s / old; }
    this.scale = s; this.clamp(); this.draw(); changed();
  };
  Slot.prototype.clamp = function () {
    var W = this.canvas.width, w = this.img.width * this.scale, h = this.img.height * this.scale;
    this.ox = Math.min(0, Math.max(W - w, this.ox));
    this.oy = Math.min(0, Math.max(W - h, this.oy));
  };
  Slot.prototype.draw = function () {
    var c = this.ctx, W = this.canvas.width;
    c.fillStyle = '#f1efff'; c.fillRect(0, 0, W, W);
    if (this.img) {
      c.imageSmoothingQuality = 'high';
      c.drawImage(this.img, this.ox, this.oy, this.img.width * this.scale, this.img.height * this.scale);
    }
    c.save();
    c.setLineDash([7, 6]); c.lineWidth = 2; c.strokeStyle = this.img ? 'rgba(255,255,255,.95)' : '#8f88ec';
    c.beginPath(); c.ellipse(W * GUIDE.cx, W * GUIDE.cy, W * GUIDE.rx, W * GUIDE.ry, 0, 0, Math.PI * 2); c.stroke();
    if (this.img) { c.strokeStyle = 'rgba(74,64,216,.9)'; c.lineDashOffset = 6; c.stroke(); }
    c.restore();
  };
  // Crop exactly what the square shows (without the guide), resized to 112x112, as a CHW float tensor.
  Slot.prototype.tensor = function () {
    var off = document.createElement('canvas'); off.width = off.height = SIZE;
    var c = off.getContext('2d'), k = SIZE / this.canvas.width;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(this.img, this.ox * k, this.oy * k, this.img.width * this.scale * k, this.img.height * this.scale * k);
    var px = c.getImageData(0, 0, SIZE, SIZE).data, n = SIZE * SIZE, out = new Float32Array(3 * n);
    for (var i = 0; i < n; i++) {
      out[i] = (px[i * 4] - 127.5) / 128;
      out[n + i] = (px[i * 4 + 1] - 127.5) / 128;
      out[2 * n + i] = (px[i * 4 + 2] - 127.5) / 128;
    }
    return out;
  };

  var slots = Array.prototype.slice.call(document.querySelectorAll('.slot')).map(function (el) { return new Slot(el); });

  function changed() {
    var ready = slots.every(function (s) { return !!s.img; });
    btn.disabled = !ready;
    if (resultEl) resultEl.setAttribute('data-stale', 'true');
    if (ready) loadModel().catch(function (e) { setStatus(e.message || String(e)); });
  }

  function show(score) {
    var same = score >= THRESHOLD;
    document.getElementById('score').textContent = score.toFixed(3);
    document.getElementById('verdict').textContent = same ? 'Likely the same person' : 'Likely different people';
    var pct = Math.max(0, Math.min(100, (score + 1) / 2 * 100));
    var bar = document.getElementById('bar');
    bar.style.width = pct.toFixed(1) + '%';
    bar.style.background = same ? '#4a40d8' : '#ff7eb6';
    var margin = Math.abs(score - THRESHOLD);
    document.getElementById('confidence').textContent = margin < 0.08
      ? 'This is close to the threshold, so treat it as a toss-up.'
      : (same ? 'Clearly above the threshold.' : 'Clearly below the threshold.');
    resultEl.setAttribute('data-stale', 'false');
    resultEl.hidden = false;
  }

  btn.addEventListener('click', function () {
    btn.disabled = true;
    setStatus('Comparing…');
    loadModel().then(function (s) {
      var data = new Float32Array(2 * 3 * SIZE * SIZE);
      data.set(slots[0].tensor(), 0);
      data.set(slots[1].tensor(), 3 * SIZE * SIZE);
      var feeds = {}; feeds[s.inputNames[0]] = new window.ort.Tensor('float32', data, [2, 3, SIZE, SIZE]);
      return s.run(feeds).then(function (r) {
        var e = r[s.outputNames[0]].data, d = e.length / 2, dot = 0;
        for (var i = 0; i < d; i++) dot += e[i] * e[d + i];
        show(dot);
        setStatus('Done. Nothing was uploaded: the model ran on your device.');
      });
    }).catch(function (e) {
      setStatus('Something went wrong: ' + (e && e.message ? e.message : e));
    }).then(function () { btn.disabled = !slots.every(function (s) { return !!s.img; }); });
  });

  window.__faceDemo = { slots: slots, loadModel: loadModel, THRESHOLD: THRESHOLD };
})();
