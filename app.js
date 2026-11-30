(function () {
  var frame = document.getElementById('frame'), cover = document.getElementById('cover'), player = document.getElementById('player'),
      endc = document.getElementById('end'), box = document.getElementById('scenes'), bar = document.getElementById('bar');
  // ---------- anonymous analytics (Umami: no cookies, no full IP stored) ----------
  var T0 = Date.now(), watched = 0, sentPct = {}, began = false, model = '';
  function track(name, data) { try { if (window.umami && window.umami.track) window.umami.track(name, data); } catch (e) {} }
  function secs(ms) { return Math.round(ms / 1000); }
  (function deviceInfo() {
    var ua = navigator.userAgent || '';
    if (/iPhone/.test(ua)) model = 'iPhone (iOS ' + ((ua.match(/OS (\d+[_\d]*)/) || [, '?'])[1]).replace(/_/g, '.') + ')';
    else if (/iPad/.test(ua)) model = 'iPad';
    var done = function () { var t = 0, iv = setInterval(function () { if (window.umami && window.umami.identify) { clearInterval(iv); try { window.umami.identify({ device_model: model || 'unknown' }); } catch (e) {} } else if (++t > 40) clearInterval(iv); }, 250); };
    try {
      if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
        navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']).then(function (v) {
          if (v.model) model = v.model + ' (' + (v.platform || '') + ' ' + (v.platformVersion || '') + ')'; else if (!model) model = (v.platform || 'desktop');
          done();
        }).catch(done);
      } else done();
    } catch (e) { done(); }
  })();
  var music = document.getElementById('music'), muted = false;
  function mplay() { try { var p = music.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
  var DATA = null, idx = -1, elapsed = 0, last = 0, paused = false, running = false, starts = [], total = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // kinetic words: [[gold phrase]] marks emphasis
  function words(text, d0) {
    var out = [], i = 0, gold = false;
    String(text).split(/\s+/).forEach(function (w) {
      if (!w) return;
      var g = gold;
      if (w.indexOf('[[') > -1) { g = true; gold = true; }
      if (w.indexOf(']]') > -1) { gold = false; }
      var clean = w.replace(/\[\[|\]\]/g, ''), br = clean === '|';
      if (br) { out.push('<br>'); return; }
      out.push('<span class="w' + (g ? ' g' : '') + '" style="--i:' + (i++) + ';--d0:' + (d0 || 0) + 's">' + esc(clean) + '</span>');
    });
    return { html: out.join(' ').replace(/ <br> /g, '<br>'), n: i };
  }
  function digits(t, d0) { return '<div class="digits">' + t.split('').map(function (c, i) { return '<span style="--i:' + i + ';--d0:' + (d0 || 0) + 's">' + esc(c) + '</span>'; }).join('') + '</div>'; }
  function a(html, d, cls) { return '<div class="' + (cls || 'a') + '" style="--d:' + d + 's">' + html + '</div>'; }
  function card(p, extra, kd) {
    var st = 'aspect-ratio:' + p.ar + ';--kd:' + (kd || 9) + 's;' + (p.focal ? '--fx:' + p.focal[0] + '%;--fy:' + p.focal[1] + '%' : '');
    return '<div class="card' + (p.focal ? ' subj' : '') + (extra ? ' ' + extra : '') + '" style="' + st + '"><img src="' + p.src + '" alt="' + esc(p.year + ': ' + (p.event || '')) + '"></div>';
  }
  function cap(p, d, opt) {
    opt = opt || {};
    return '<div class="cap a" style="--d:' + d + 's">' + (opt.noyear ? '' : '<div class="cy">' + esc(p.year) + '</div>') +
      (p.event ? '<div class="ce">' + esc(p.event) + '</div>' : '') + (p.sub ? '<div class="cs">' + esc(p.sub) + '</div>' : '') +
      '<div class="cc">' + esc(p.courtesy) + '</div></div>';
  }
  function maxW(p, maxH) { // photo width (em) that keeps height <= maxH em
    return Math.min(84, maxH * p.ar);
  }

  var R = {
    title: function (s) {
      var h = '<div class="center">' + '<p class="eyebrow track" style="--d:.4s">' + esc(s.eyebrow) + '</p>' + '<div class="rule" style="--d:1.2s"></div>';
      (s.lines || []).forEach(function (l, i) { h += '<h2 class="title1">' + words(l, .6 + i * .3).html + '</h2>'; });
      if (s.chip) h += a('<span class="chip">' + esc(s.chip) + '</span>', 1.6);
      if (s.sub) h += '<p class="para" style="margin-top:2.4em">' + words(s.sub, 2.2).html + '</p>';
      return h + '</div>';
    },
    portrait: function (s) {
      return '<div class="center">' + a('<div class="card pcard" style="--kd:10s;--fx:50%;--fy:40%"><img src="' + s.src + '" alt="Mrs. Prema Rani Melchi Williams"></div>', .2, 'ap') +
        '<h1 class="title1" style="font-size:10.4em;margin-top:.5em">' + words(s.name.replace('Prema Rani ', 'Prema Rani | '), 1.1).html + '</h1>' +
        a('<p class="para" style="color:var(--muted);font-size:4.8em;margin-top:.6em">' + esc(s.dates) + '</p>', 2.2) +
        a('<p class="cc" style="font-size:3.2em;font-style:italic;color:var(--muted);margin-top:2.6em">' + esc(s.credit) + '</p>', 2.8) + '</div>';
    },
    kinetic: function (s) {
      var h = '<div>' + (s.label ? '<p class="eyebrow track lab" style="--d:.2s">' + esc(s.label) + '</p>' : '');
      var k = words(s.text, s.label ? .7 : .3);
      h += '<p class="k1' + (s.small ? ' small' : '') + '">' + k.html + '</p>';
      if (s.sub) h += '<p class="k2">' + words(s.sub, (s.label ? .7 : .3) + k.n * .085 + .5).html + '</p>';
      if (s.chip) h += a('<span class="chip">' + esc(s.chip) + '</span>', 1.2 + k.n * .085);
      return h + '</div>';
    },
    year: function (s) {
      return '<div><p class="eyebrow track lab" style="--d:.2s">' + esc(s.label) + '</p><div class="yr' + (s.year.length > 4 ? ' mid' : '') + '">' + digits(s.year, .5) + '</div>' +
        '<div class="rule" style="--d:1.2s"></div><p class="para">' + words(s.text, 1.5).html + '</p></div>';
    },
    stackwords: function (s) {
      var h = '<div><p class="eyebrow track lab" style="--d:.2s">' + esc(s.label) + '</p>';
      s.words.forEach(function (w, i) { h += a('<p class="k1" style="font-size:10.5em;line-height:1.3"><span class="g">—</span> ' + esc(w) + '</p>', .6 + i * 1.1, 'ap'); });
      return h + '</div>';
    },
    cards: function (s) {
      var h = '<div><p class="eyebrow track" style="--d:.2s">' + esc(s.head) + '</p><div class="cards ' + (s.cols === 2 ? 'c2' : 'c1') + '">';
      s.items.forEach(function (it, i) {
        h += a('<div class="nc"><div class="n"><b>' + esc(it.n) + '</b></div><div class="t">' + esc(it.t) + '</div>' + (it.s ? '<div class="s">' + esc(it.s) + '</div>' : '') + '</div>', .5 + i * .45, 'ap');
      });
      return h + '</div></div>';
    },
    photo: function (s) {
      var p = s.photo, h = '<div>', d = .3, maxH = 92;
      if (s.label) { h += '<p class="eyebrow track lab" style="--d:.2s;margin-bottom:3em">' + esc(s.label) + '</p>'; maxH -= 8; }
      if (s.big) { h += '<div class="big">' + digits(s.big, .2) + '</div>'; d = .7; maxH -= 18; }
      if (s.head) { var k = words(s.head, d); h += '<p class="head' + (s.headsmall ? ' small' : '') + '">' + k.html + '</p>'; d += k.n * .07; maxH -= s.headsmall ? 22 : 26; }
      if (p.ar < 1) maxH += 6;
      var w = maxW(p, maxH);
      h += a('<div style="width:' + w + 'em;margin:0 auto">' + card(p, '', s.dur + 1) + '</div>', d, 'ap');
      h += cap(p, d + .9, { noyear: !!s.big && s.big === p.year });
      if (s.tail) h += '<p class="tail">' + words(s.tail, s.dur * .55).html + '</p>';
      return h + '</div>';
    },
    quote: function (s) {
      return '<div>' + a('<div class="qm">“</div>', .2) + a('<div class="bubble"><p>' + words(s.text, .8).html + '</p></div>', .3, 'ap') +
        a('<p class="by">— ' + esc(s.by) + '</p>', 2.6) + '</div>';
    },
    collage: function (s) {
      var h = '<div><p class="eyebrow track" style="--d:.2s">' + esc(s.label) + '</p><p class="para" style="margin-top:2em;font-size:5.4em">' + words(s.text, .5).html + '</p><div class="yrow">';
      s.years.forEach(function (y, i) { h += '<span class="on" style="--d:' + (1.6 + i * .6) + 's">' + y + '</span>'; });
      h += '</div><div class="coll">';
      s.items.forEach(function (p, i) {
        h += '<div class="ap" style="--d:' + (2.2 + i * .5) + 's;position:relative;min-height:0">' + card(p, '', 10).replace('aspect-ratio:' + p.ar + ';', 'height:100%;') + '<span class="tag">' + esc(p.year) + '</span></div>';
      });
      h += '</div><div class="credl a" style="--d:3.6s">' + s.items.map(function (p) { return '<p>' + esc(p.year) + ' — ' + esc(p.courtesy) + '</p>'; }).join('') + '</div>';
      return h + '</div>';
    },
    deck: function (s) {
      var h = '<div class="deck">';
      s.items.forEach(function (p) {
        var w = maxW(p, p.ar < 1 ? 78 : 66);
        h += '<div class="dk"><div style="width:' + w + 'em;margin:0 auto">' + card(p, '', 4.5) + '</div>' + cap(p, .6) + '</div>';
      });
      return h + '</div>';
    },
    farewell: function (s) {
      var h = '<div class="center">' + a('<div class="card pcard mem" style="--kd:12s;--fx:50%;--fy:25%"><img src="' + s.src + '" alt="Mrs. Prema Rani Melchi Williams"></div>', .2, 'ap') +
        (s.credit ? a('<p class="cc" style="font-size:3.2em;font-style:italic;color:var(--muted);margin:1.4em 0 0">' + esc(s.credit) + '</p>', 1) : '') + '<div style="height:3em"></div>';
      s.lines.forEach(function (l, i) { h += '<p class="k2" style="margin:.35em 0 0">' + words(l, 1.4 + i * 1.3).html + '</p>'; });
      return h + '</div>';
    },
    verse: function (s) {
      return '<div class="center"><h2 class="title1" style="font-size:10em">' + words(s.name.replace('Prema Rani ', 'Prema Rani | '), .3).html + '</h2>' +
        a('<p class="para" style="color:var(--muted);font-size:5em;margin-top:.8em">' + esc(s.dates) + '</p>', 1.2) + '<div class="rule" style="--d:1.6s"></div>' +
        '<p class="verse">' + words(s.verse, 2.2).html + '</p>' + a('<p class="ref">' + esc(s.ref) + '</p>', 4.6) + '</div>';
    },
    honour: function (s) {
      return '<div class="center honour"><p class="pre track" style="--d:.3s">' + esc(s.pre) + '</p><div class="rule" style="--d:1.2s"></div>' +
        a('<p class="mid">' + esc(s.text) + '</p>', 1.6) + '<p class="nm">' + words(s.name.replace('Prema Rani ', 'Prema Rani | '), 2.2).html + '</p>' + a('<p class="dt">' + esc(s.dates) + '</p>', 3.6) + '</div>';
    }
  };

  function show(i) {
    var s = DATA.scenes[i]; idx = i; elapsed = 0;
    var old = box.querySelector('.sc:not(.out)');
    if (old) { old.classList.add('out'); setTimeout(function () { old.remove(); }, 950); }
    var el = document.createElement('section'); el.className = 'sc tr-' + (s.tr || 'fade') + ' k-' + s.kind;
    el.innerHTML = '<div class="inner">' + (R[s.kind] || R.kinetic)(s) + '</div>'; box.appendChild(el); fit(el);
  }
  function fit(el) {
    var inn = el.firstChild, cs = getComputedStyle(el);
    var avail = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var h = inn.scrollHeight;
    if (h > avail) { var r = Math.max(.6, avail / h); inn.style.transform = 'scale(' + r.toFixed(3) + ')'; }
  }
  window.addEventListener('resize', function () { var el = box.querySelector('.sc:not(.out)'); if (el) { el.firstChild.style.transform = ''; fit(el); } });
  function loop(t) {
    if (!running) return;
    var dt = last ? Math.min(.1, (t - last) / 1000) : 0; last = t;
    if (!paused) {
      elapsed += dt; watched += dt;
      var pct = (starts[idx] + elapsed) / total;
      [25, 50, 75].forEach(function (q) { if (pct * 100 >= q && !sentPct[q]) { sentPct[q] = 1; track('watched-' + q + '%', { secs: Math.round(watched) }); } });
      bar.style.transform = 'scaleX(' + Math.min(1, (starts[idx] + elapsed) / total).toFixed(4) + ')';
      if (elapsed >= DATA.scenes[idx].dur) { if (idx + 1 < DATA.scenes.length) show(idx + 1); else return finish(); }
    }
    requestAnimationFrame(loop);
  }
  function start() {
    track(began ? 'replay' : 'begin', { model: model || 'unknown' }); began = true; watched = 0; sentPct = {};
    cover.hidden = true; endc.hidden = true; player.hidden = false; box.innerHTML = '';
    paused = false; frame.classList.remove('paused'); running = true; last = 0; show(0); requestAnimationFrame(loop);
    music.currentTime = 0; music.muted = muted; mplay();
    var el = document.documentElement;
    try { if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).catch(function () {}); } catch (e) {}
  }
  function finish() { if (!sentPct[100]) { sentPct[100] = 1; track('watched-100%', { secs: Math.round(watched) }); } running = false; player.hidden = true; endc.hidden = false; frame.scrollLeft = 0; frame.scrollTop = 0; }
  function close() { track('close', { scene: idx + 1, secs: Math.round(watched) }); music.pause(); running = false; player.hidden = true; endc.hidden = true; cover.hidden = false;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} }
  function jump(d) { var n = idx + d; if (n < 0) n = 0; if (n >= DATA.scenes.length) return finish(); show(n); try { music.currentTime = starts[n]; } catch (e) {} }
  var PA='<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>', PL='<path d="M8 5.5v13l11-6.5z"/>';
  function togglePause() { paused = !paused; track(paused ? 'pause' : 'resume', { scene: idx + 1 }); frame.classList.toggle('paused', paused); if (paused) music.pause(); else if (!music.ended) mplay(); document.querySelector('#bpause svg').innerHTML = paused ? PL : PA; }

  fetch('memories.json?v=20261130f', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    DATA = d; var acc = 0; d.scenes.forEach(function (s) { starts.push(acc); acc += s.dur; }); total = acc;
    document.getElementById('grat').textContent = d.gratitude;
    document.getElementById('credits').innerHTML = d.credits.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('');
    // preload photos
    window.__imgs = []; d.scenes.forEach(function (s) { [s.photo, s.src ? { src: s.src } : null].concat(s.items || []).forEach(function (p) { if (p && p.src) { var im = new Image(); im.decoding = 'async'; im.src = p.src; if (im.decode) im.decode().catch(function () {}); window.__imgs.push(im); } }); });
  });
  fetch('memorial-config.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (c) {
    var f = c.funeral || {}, conf = f.state === 'confirmed' || f.state === 'updated';
    if (f.state === 'hidden') { document.getElementById('funeral').hidden = true; document.getElementById('cvnote').hidden = true; return; }
    if (f.state === 'concluded') { document.getElementById('cvnote').textContent = (f.notes || {}).concluded || ''; }
    else document.getElementById('cvnote').textContent = 'Funeral Service · ' + f.date + ' · ' + f.venue + ' · ' + (conf ? f.time : 'Expected ' + f.time + ' (to be confirmed)');
    document.getElementById('fline').textContent = f.date + (conf ? ' · ' + f.time : '') + ' · ' + f.venue;
    document.getElementById('fnote').textContent = (f.notes || {})[f.state] || '';
  }).catch(function () {});

  document.getElementById('begin').addEventListener('click', function () { if (!DATA) return; var go = function () { start(); }; if (document.fonts && document.fonts.ready) { start(); } else go(); });
  document.getElementById('replay').addEventListener('click', start);
  document.getElementById('tnext').addEventListener('click', function () { if (!paused) jump(1); else togglePause(); });
  document.getElementById('tprev').addEventListener('click', function () { if (!paused) jump(-1); else togglePause(); });
  document.getElementById('bpause').addEventListener('click', togglePause);
  document.getElementById('bclose').addEventListener('click', close);
  document.getElementById('bmute').addEventListener('click', function () { muted = !muted; music.muted = muted; track(muted ? 'mute' : 'unmute'); this.style.opacity = muted ? .45 : 1; });
  document.addEventListener('keydown', function (e) {
    if (player.hidden) return;
    if (e.key === 'ArrowRight') jump(1); else if (e.key === 'ArrowLeft') jump(-1); else if (e.key === ' ') { e.preventDefault(); togglePause(); } else if (e.key === 'Escape') close();
  });
  window.__mem = { show: function (i) { show(i); }, n: function () { return DATA ? DATA.scenes.length : 0; } };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) track('leave', { on_page: secs(Date.now() - T0), watched: Math.round(watched) });
    if (document.hidden && running && !paused) togglePause();
  });
  var film = document.getElementById('filmlink'); if (film) film.addEventListener('click', function () { track('film-open'); });
  var sh = document.getElementById('share');
  if (sh) sh.addEventListener('click', function () {
    var url = location.origin + location.pathname + '?ref=share', title = 'In Loving Memory · Mrs. Prema Rani Melchi Williams';
    if (navigator.share) { navigator.share({ title: title, text: title, url: url }).then(function () { track('share', { method: 'native' }); }).catch(function () {}); }
    else { track('share', { method: 'whatsapp' }); window.open('https://wa.me/?text=' + encodeURIComponent(title + ' ' + url), '_blank'); }
  });
})();
