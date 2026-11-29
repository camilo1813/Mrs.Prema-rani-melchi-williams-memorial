(function () {
  document.documentElement.classList.add('js');
  // ---- scroll reveals ----
  var targets = document.querySelectorAll('.rv,.rvp,.mask:not(.load),.digits,.collage');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(function (t) { io.observe(t); });
  } else { targets.forEach(function (t) { t.classList.add('in'); }); }
  // ---- progress hairline ----
  var bar = document.getElementById('bar'), tick = false;
  function prog() { var h = document.documentElement; var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')'; tick = false; }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(prog); } }, { passive: true });

  // ---- film ----
  var v = document.getElementById('film-v'), btn = document.getElementById('play');
  try { var c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''))) v.src = 'assets/video/PREMA_RANI_MEMORIAL_720x1280.mp4'; } catch (e) {}
  btn.addEventListener('click', function () {
    v.controls = true; v.muted = false; var p = v.play(); btn.hidden = true;
    if (p && p.catch) p.catch(function () { btn.hidden = false; });
  });
  v.addEventListener('ended', function () { btn.hidden = false; btn.querySelector('.playlabel').textContent = 'Watch again'; });

  // ---- editable config (funeral notice, credits) ----
  fetch('memorial-config.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (cfg) {
    var f = cfg.funeral || {}, box = document.getElementById('funeral');
    if (f.state === 'hidden') box.hidden = true;
    else {
      document.getElementById('fdate').textContent = f.date + ((f.state === 'confirmed' || f.state === 'updated') ? ' · ' + f.time : '');
      document.getElementById('fvenue').textContent = f.venue;
      document.getElementById('fnote').textContent = (f.notes || {})[f.state] || '';
      box.classList.add(f.state);
    }
    if (cfg.video && cfg.video.duration_label) document.getElementById('meta').textContent = cfg.video.duration_label;
    var ul = document.getElementById('creditlist');
    (cfg.credits || []).forEach(function (c, i) {
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = c.year; li.appendChild(b); li.appendChild(document.createTextNode(c.event));
      s.textContent = 'Photo courtesy: ' + c.courtesy; li.appendChild(s); ul.appendChild(li);
    });
  }).catch(function () {});
})();
