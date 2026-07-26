// The Rose Hair — plain JS interactions (no framework)

document.addEventListener('DOMContentLoaded', function () {
  initMobileMenu();
  initTestimonialCarousel();
  initGalleryLightbox();
  initHeroWaterSlider();
});

// ---------- Mobile menu ----------
function initMobileMenu() {
  var toggle = document.getElementById('menu-toggle');
  var menu = document.querySelector('.mobile-nav');
  var iconMenu = document.querySelector('.menu-toggle .icon-menu');
  var iconClose = document.querySelector('.menu-toggle .icon-close');
  if (!toggle || !menu) return;

  toggle.addEventListener('change', function () {
    menu.classList.toggle('is-open', toggle.checked);
    if (iconMenu && iconClose) {
      iconMenu.style.display = toggle.checked ? 'none' : 'block';
      iconClose.style.display = toggle.checked ? 'block' : 'none';
    }
  });

  menu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      toggle.checked = false;
      menu.classList.remove('is-open');
      if (iconMenu && iconClose) {
        iconMenu.style.display = 'block';
        iconClose.style.display = 'none';
      }
    });
  });
}

// ---------- Testimonial carousel ----------
function initTestimonialCarousel() {
  var track = document.querySelector('.testimonial-track__inner');
  var wrap = document.querySelector('.testimonial-track');
  if (!track || !wrap) return;

  var slides = track.children.length;
  var index = 0;
  var dots = Array.prototype.slice.call(document.querySelectorAll('.testimonial-dots button'));

  function slidesPerView() {
    var w = window.innerWidth;
    if (w >= 1024) return 4;
    if (w >= 768) return 2;
    return 1;
  }

  function maxIndex() {
    return Math.max(0, slides - slidesPerView());
  }

  function update() {
    var pct = (100 / slides) * index;
    track.style.transform = 'translateX(-' + pct + '%)';
    var dotIndex = Math.round((index / Math.max(1, maxIndex())) * (dots.length - 1)) || 0;
    dots.forEach(function (d, i) {
      d.classList.toggle('is-active', i === dotIndex);
    });
  }

  var prevBtn = document.querySelector('.testimonial-arrow--prev');
  var nextBtn = document.querySelector('.testimonial-arrow--next');

  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      index = index <= 0 ? maxIndex() : index - 1;
      update();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      index = index >= maxIndex() ? 0 : index + 1;
      update();
    });
  }

  dots.forEach(function (dot, i) {
    dot.addEventListener('click', function () {
      index = Math.round((i / Math.max(1, dots.length - 1)) * maxIndex());
      update();
    });
  });

  // drag / swipe support — follows the pointer in real time, then glides to the nearest slide
  var isDown = false;
  var startX = 0;
  var trackWidth = 0;
  var dragPct = 0;

  function basePct() {
    return (100 / slides) * index;
  }

  track.addEventListener('pointerdown', function (e) {
    isDown = true;
    startX = e.clientX;
    trackWidth = track.getBoundingClientRect().width;
    dragPct = 0;
    track.classList.add('is-dragging');
    track.style.cursor = 'grabbing';
    if (track.setPointerCapture) track.setPointerCapture(e.pointerId);
  });

  track.addEventListener('pointermove', function (e) {
    if (!isDown) return;
    var deltaPx = e.clientX - startX;
    dragPct = (deltaPx / trackWidth) * 100;
    track.style.transform = 'translateX(-' + (basePct() - dragPct) + '%)';
  });

  function endDrag() {
    if (!isDown) return;
    isDown = false;
    track.classList.remove('is-dragging');
    track.style.cursor = 'grab';
    if (dragPct < -12) {
      index = index >= maxIndex() ? 0 : index + 1;
    } else if (dragPct > 12) {
      index = index <= 0 ? maxIndex() : index - 1;
    }
    dragPct = 0;
    update();
  }

  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  window.addEventListener('resize', function () {
    index = Math.min(index, maxIndex());
    update();
  });

  update();

  // auto-play video thumbnails on hover (mobile: on tap)
  document.querySelectorAll('.video-card video').forEach(function (video) {
    var card = video.closest('.video-card');
    if (!card) return;
    card.addEventListener('mouseenter', function () {
      video.play().catch(function () {});
    });
    card.addEventListener('mouseleave', function () {
      video.pause();
      video.currentTime = 0;
    });
  });
}

// ---------- Gallery lightbox ----------
function initGalleryLightbox() {
  var items = Array.prototype.slice.call(document.querySelectorAll('.gallery-item img'));
  var lightbox = document.querySelector('.lightbox');
  if (!items.length || !lightbox) return;

  var img = lightbox.querySelector('img');
  var closeBtn = lightbox.querySelector('.lightbox__close');
  var prevBtn = lightbox.querySelector('.lightbox__nav--prev');
  var nextBtn = lightbox.querySelector('.lightbox__nav--next');
  var current = 0;

  function open(i) {
    current = i;
    img.src = items[current].src;
    img.alt = items[current].alt;
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function show(delta) {
    current = (current + delta + items.length) % items.length;
    img.src = items[current].src;
    img.alt = items[current].alt;
  }

  items.forEach(function (el, i) {
    el.addEventListener('click', function () {
      open(i);
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', close);
  if (prevBtn) prevBtn.addEventListener('click', function () { show(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { show(1); });

  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) close();
  });

  document.addEventListener('keydown', function (e) {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(-1);
    if (e.key === 'ArrowRight') show(1);
  });
}

// ---------- Hero water-ripple gallery slider ----------
// Height-field wave simulation (2-buffer, Neumann boundary) refracts the
// banner image through a rippling water surface. Every 3s a splash fires at
// the canvas center and the next gallery photo crossfades in through the
// ripple, instead of a plain cut/slide.
function initHeroWaterSlider() {
  var canvas = document.getElementById('heroWaterCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  var SOURCES = [
    'images/gallery_6.webp',
    'images/gallery2_2.webp',
    'images/gallery_9.webp',
    'images/gallery2_14.webp'
  ];

  var TARGET_CELL = 8;
  var COLS = 0, ROWS = 0, GW = 0, GH = 0;
  var bufA, bufB, edgeDamp;
  var damping = 0.985;
  var REFRACTION = 0.18;
  var SHADE = 0.016;
  var cw = 0, ch = 0;
  var cellW = 0, cellH = 0;

  function gidx(i, j) { return j * GW + i; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function rebuildGrid(newCols, newRows) {
    COLS = newCols; ROWS = newRows;
    GW = COLS + 2; GH = ROWS + 2;
    bufA = new Float32Array(GW * GH);
    bufB = new Float32Array(GW * GH);
    edgeDamp = new Float32Array(GW * GH);
    var margin = Math.max(5, Math.round(Math.min(COLS, ROWS) * 0.1));
    for (var ej = 1; ej <= ROWS; ej++) {
      for (var ei = 1; ei <= COLS; ei++) {
        var distToEdge = Math.min(ei - 1, COLS - ei, ej - 1, ROWS - ej);
        edgeDamp[gidx(ei, ej)] = distToEdge >= margin ? 1 : 0.72 + 0.28 * (distToEdge / margin);
      }
    }
  }

  function coverRect(natW, natH) {
    var canvasRatio = cw / ch;
    var imgRatio = natW / natH;
    var sx, sy, sw, sh;
    if (imgRatio > canvasRatio) {
      sh = natH; sw = sh * canvasRatio; sx = (natW - sw) / 2; sy = 0;
    } else {
      sw = natW; sh = sw / canvasRatio; sx = 0; sy = (natH - sh) / 2;
    }
    return { sx: sx, sy: sy, sw: sw, sh: sh, cellW: sw / COLS, cellH: sh / ROWS };
  }

  var slides = SOURCES.map(function (src) {
    var img = new Image();
    img.src = src;
    return { img: img, sx: 0, sy: 0, sw: 0, sh: 0, cellW: 0, cellH: 0 };
  });

  function resize() {
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    if (!cw || !ch) return;
    canvas.width = cw; canvas.height = ch;
    var newCols = Math.max(20, Math.round(cw / TARGET_CELL));
    var newRows = Math.max(20, Math.round(ch / TARGET_CELL));
    if (newCols !== COLS || newRows !== ROWS) rebuildGrid(newCols, newRows);
    cellW = cw / COLS; cellH = ch / ROWS;
    slides.forEach(function (s) {
      if (s.img.naturalWidth) {
        var r = coverRect(s.img.naturalWidth, s.img.naturalHeight);
        s.sx = r.sx; s.sy = r.sy; s.sw = r.sw; s.sh = r.sh; s.cellW = r.cellW; s.cellH = r.cellH;
      }
    });
  }
  window.addEventListener('resize', resize);

  function drop(cx, cy, strength, radiusPx) {
    radiusPx = radiusPx || 12;
    var ci = cx / cellW + 1, cj = cy / cellH + 1;
    var spanI = Math.ceil(radiusPx / cellW) + 1;
    var spanJ = Math.ceil(radiusPx / cellH) + 1;
    for (var dj = -spanJ; dj <= spanJ; dj++) {
      for (var di = -spanI; di <= spanI; di++) {
        var pxDist = Math.sqrt(Math.pow(di * cellW, 2) + Math.pow(dj * cellH, 2));
        if (pxDist > radiusPx) continue;
        var i = Math.round(ci + di), j = Math.round(cj + dj);
        if (i < 1 || i > COLS || j < 1 || j > ROWS) continue;
        var falloff = 0.5 + 0.5 * Math.cos(Math.PI * pxDist / radiusPx);
        bufA[gidx(i, j)] += strength * falloff;
      }
    }
  }

  function splash(cx, cy, strength, radiusPx) {
    drop(cx, cy, -strength, radiusPx);
    setTimeout(function () { drop(cx, cy, strength * 0.6, radiusPx * 0.7); }, 90);
  }

  function updatePhysics() {
    for (var i = 1; i <= COLS; i++) {
      bufA[gidx(i, 0)] = bufA[gidx(i, 1)];
      bufA[gidx(i, ROWS + 1)] = bufA[gidx(i, ROWS)];
    }
    for (var j = 1; j <= ROWS; j++) {
      bufA[gidx(0, j)] = bufA[gidx(1, j)];
      bufA[gidx(COLS + 1, j)] = bufA[gidx(COLS, j)];
    }
    for (var j = 1; j <= ROWS; j++) {
      for (var i = 1; i <= COLS; i++) {
        var id = gidx(i, j);
        bufB[id] = (bufA[gidx(i - 1, j)] + bufA[gidx(i + 1, j)] + bufA[gidx(i, j - 1)] + bufA[gidx(i, j + 1)]) / 2 - bufB[id];
        bufB[id] *= damping * edgeDamp[id];
      }
    }
    var tmp = bufA; bufA = bufB; bufB = tmp;
  }

  function drawLayer(slide, alpha) {
    if (!slide.sw) return;
    if (alpha !== null) ctx.globalAlpha = alpha;
    ctx.drawImage(slide.img, slide.sx, slide.sy, slide.sw, slide.sh, 0, 0, cw, ch);
    for (var j = 0; j < ROWS; j++) {
      for (var i = 0; i < COLS; i++) {
        var gi = i + 1, gj = j + 1;
        var dx = clamp((bufA[gidx(gi + 1, gj)] - bufA[gidx(gi - 1, gj)]) * REFRACTION, -20, 20);
        var dy = clamp((bufA[gidx(gi, gj + 1)] - bufA[gidx(gi, gj - 1)]) * REFRACTION, -20, 20);
        if (Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35) continue;
        ctx.drawImage(
          slide.img,
          slide.sx + i * slide.cellW, slide.sy + j * slide.cellH, slide.cellW + 2, slide.cellH + 2,
          i * cellW + dx, j * cellH + dy, cellW + 2, cellH + 2
        );
        var shade = (dx + dy) * SHADE;
        if (shade > 0.015) {
          ctx.fillStyle = 'rgba(255,255,255,' + Math.min(shade, 0.22).toFixed(3) + ')';
          ctx.fillRect(i * cellW, j * cellH, cellW + 1, cellH + 1);
        } else if (shade < -0.015) {
          ctx.fillStyle = 'rgba(4,18,38,' + Math.min(-shade, 0.26).toFixed(3) + ')';
          ctx.fillRect(i * cellW, j * cellH, cellW + 1, cellH + 1);
        }
      }
    }
    if (alpha !== null) ctx.globalAlpha = 1;
  }

  var currentIndex = 0;
  var fromIndex = 0, toIndex = 0;
  var transitioning = false;
  var transitionStart = 0;
  var TRANSITION_MS = 1100;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function render(now) {
    if (cw > 0) {
      updatePhysics();
      ctx.clearRect(0, 0, cw, ch);
      if (transitioning) {
        var t = clamp((now - transitionStart) / TRANSITION_MS, 0, 1);
        drawLayer(slides[fromIndex], null);
        drawLayer(slides[toIndex], easeInOutCubic(t));
        if (t >= 1) {
          transitioning = false;
          currentIndex = toIndex;
        }
      } else {
        drawLayer(slides[currentIndex], null);
      }
    }
    scheduleFrame();
  }

  var running = true, rafId = null, isVisible = true, isFocused = document.visibilityState !== 'hidden';
  function scheduleFrame() { if (running) rafId = requestAnimationFrame(render); }
  function setRunning(next) {
    if (next === running) return;
    running = next;
    if (running) scheduleFrame();
    else if (rafId) cancelAnimationFrame(rafId);
  }
  function refreshRunning() { setRunning(isVisible && isFocused); }

  var io = new IntersectionObserver(function (entries) {
    isVisible = entries[0].isIntersecting;
    refreshRunning();
  }, { threshold: 0.05 });
  io.observe(canvas);

  document.addEventListener('visibilitychange', function () {
    isFocused = document.visibilityState !== 'hidden';
    refreshRunning();
  });

  var slideTimer = null;
  function triggerNext() {
    var next = (currentIndex + 1) % slides.length;
    fromIndex = currentIndex;
    toIndex = next;
    transitionStart = performance.now();
    transitioning = true;
    splash(cw / 2, ch / 2, 105, Math.max(cw, ch) * 0.028);
    scheduleSlide();
  }
  function scheduleSlide() {
    slideTimer = setTimeout(triggerNext, 3000);
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    resize();
    scheduleFrame();
    scheduleSlide();
  }

  var loadedCount = 0;
  function onSlideReady() {
    loadedCount++;
    if (loadedCount >= slides.length) start();
  }
  slides.forEach(function (s) {
    s.img.addEventListener('load', onSlideReady);
    s.img.addEventListener('error', onSlideReady);
  });
  if (slides.every(function (s) { return s.img.complete; })) start();
}
