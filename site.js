{
  const nav = document.querySelector('.nav');
  const tog = document.querySelector('.menu');
  if (tog && nav) tog.addEventListener('click', () => {
    const o = nav.classList.toggle('open');
    tog.setAttribute('aria-expanded', o ? 'true' : 'false');
  });

  // Motion-capture figure: a walking skeleton with reflective markers,
  // camera rays, trajectory loops and force plates that light on contact.
  const NS = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const s of document.querySelectorAll('svg[data-mocap]')) {
    let W = 0, H = 0, t0 = performance.now(), trailA = [], trailB = [];
    const rad = d => d * Math.PI / 180;
    const pose = ph => {
      const sc = Math.min(W, H * 0.95) / 270;
      const hx = W * 0.5, hy = H * 0.46 - Math.abs(Math.sin(ph)) * 4 * sc;
      const th = 46 * sc, sh = 46 * sc, tr = 64 * sc, ua = 34 * sc, fa = 32 * sc;
      const leg = q => {
        const hipA = rad(24 * Math.sin(q));
        const kn = rad(6 + 58 * Math.max(0, Math.cos(q)) ** 1.5);
        const k = [hx + Math.sin(hipA) * th, hy + Math.cos(hipA) * th];
        const a = [k[0] + Math.sin(hipA - kn) * sh, k[1] + Math.cos(hipA - kn) * sh];
        return [k, a, [a[0] + 14 * sc, a[1] + 2 * sc]];
      };
      const L = leg(ph), R = leg(ph + Math.PI);
      const neck = [hx + 4 * sc, hy - tr], head = [neck[0] + 3 * sc, neck[1] - 20 * sc];
      const sh0 = [neck[0], neck[1] + 8 * sc];
      const arm = q => {
        const A = rad(-24 * Math.sin(q));
        const e = [sh0[0] + Math.sin(A) * ua, sh0[1] + Math.cos(A) * ua];
        const F = A + rad(32);
        return [e, [e[0] + Math.sin(F) * fa, e[1] + Math.cos(F) * fa]];
      };
      const AL = arm(ph + Math.PI), AR = arm(ph);
      return { hip: [hx, hy], neck, head, sh0, L, R, AL, AR, sc };
    };
    const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const draw = (now) => {
      W = s.clientWidth; H = s.clientHeight; if (!W || !H) return;
      const ph = still ? 0.9 : ((now - t0) / 1100) * Math.PI * 2;
      const p = pose(ph), sc = p.sc, floor = Math.max(p.L[1][1], p.R[1][1]) + 6 * sc;
      s.innerHTML = '';
      s.setAttribute('viewBox', `0 0 ${W} ${H}`);
      // floor grid
      const g = el('g', { stroke: '#49d6e6', 'stroke-opacity': .16 });
      for (let i = -8; i <= 8; i++) g.append(el('line', { x1: W / 2 + i * 40 * sc, y1: floor, x2: W / 2 + i * 110 * sc, y2: H }));
      for (let j = 0; j < 5; j++) { const y = floor + (H - floor) * (j / 4) ** 1.6; g.append(el('line', { x1: 0, y1: y, x2: W, y2: y })); }
      s.append(g);
      // force plates
      const contact = [p.L[1][1] > floor - 9 * sc, p.R[1][1] > floor - 9 * sc];
      [[-70, 0], [8, 1]].forEach(([dx, i]) => s.append(el('rect', { x: W / 2 + dx * sc, y: floor - 2, width: 62 * sc, height: 10 * sc, rx: 2, fill: contact[i] ? '#e3a83c' : '#1b3566', 'fill-opacity': contact[i] ? .55 : .9, stroke: '#c7d0db55' })));
      // cameras + rays
      const cams = [[.06, .1], [.94, .1], [.5, .04], [.02, .55], [.98, .55]];
      const marks = [p.head, p.neck, p.hip, ...p.L.slice(0, 2), ...p.R.slice(0, 2), ...p.AL, ...p.AR];
      cams.forEach(([cx, cy], ci) => {
        const x = cx * W, y = cy * H;
        marks.forEach((m, mi) => { if ((mi + ci) % 3 === 0) s.append(el('line', { x1: x, y1: y, x2: m[0], y2: m[1], stroke: '#49d6e6', 'stroke-opacity': .13 })); });
        s.append(el('rect', { x: x - 11, y: y - 7, width: 22, height: 14, rx: 3, fill: '#c7d0db', stroke: '#0b1a3a', 'stroke-width': 2 }));
        s.append(el('circle', { cx: x, cy: y, r: 4, fill: '#e3a83c' }));
      });
      // trails
      if (!still) { trailA.push(p.L[1]); trailB.push(p.AR[1]); if (trailA.length > 70) { trailA.shift(); trailB.shift(); } }
      [[trailA, '#e3a83c'], [trailB, '#49d6e6']].forEach(([tr, col]) => tr.length > 2 && s.append(el('polyline', { points: tr.map((q, i) => `${q[0] - (tr.length - i) * 1.6 * sc},${q[1]}`).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '2 4', 'stroke-opacity': .8 })));
      // bones
      const bone = (a, b, back) => s.append(el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: back ? '#5b7bb0' : '#cfe9ff', 'stroke-width': (back ? 5 : 6) * sc, 'stroke-linecap': 'round', 'stroke-opacity': back ? .7 : .95 }));
      bone(p.hip, p.R[0], 1); bone(p.R[0], p.R[1], 1); bone(p.R[1], p.R[2], 1);
      bone(p.sh0, p.AL[0], 1); bone(p.AL[0], p.AL[1], 1);
      bone(p.hip, p.neck); bone(p.hip, p.L[0]); bone(p.L[0], p.L[1]); bone(p.L[1], p.L[2]);
      bone(p.sh0, p.AR[0]); bone(p.AR[0], p.AR[1]);
      s.append(el('circle', { cx: p.head[0], cy: p.head[1], r: 13 * sc, fill: 'none', stroke: '#cfe9ff', 'stroke-width': 4 * sc }));
      // markers
      marks.concat([p.L[2], p.R[2]]).forEach(m => {
        s.append(el('circle', { cx: m[0], cy: m[1], r: 9 * sc, fill: '#e3a83c', 'fill-opacity': .22 }));
        s.append(el('circle', { cx: m[0], cy: m[1], r: 4.2 * sc, fill: '#ffd27a', stroke: '#fff', 'stroke-width': 1 }));
      });
    };
    const loop = now => { draw(now); if (!still) requestAnimationFrame(loop); };
    const ro = new ResizeObserver(() => draw(performance.now()));
    ro.observe(s);
    requestAnimationFrame(loop);
  }
}
{
  const SETS = window.ERBAL_SETS || {};
  const lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = '<button class="x" aria-label="Close">✕</button><figure><div class="stage"><button class="pv" aria-label="Previous photo">‹</button><img alt=""><video playsinline controls muted hidden></video><iframe hidden title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><button class="nx" aria-label="Next photo">›</button><span class="count"></span><button class="play" aria-label="Pause slideshow">❚❚</button></div><div class="thumbs"></div><figcaption><h3></h3><p class="slidecap"></p><div class="desc"></div><ul class="pubs lbpubs"></ul><div class="links"><a class="btn l1"></a><a class="btn ghost l2"></a></div></figcaption></figure>';
  document.body.append(lb);
  const q = c => lb.querySelector(c);
  const img = q('.stage img'), h = q('figcaption h3'), sc = q('.slidecap'), desc = q('.desc'), link = q('.l1'), link2 = q('.l2'), vid = q('.stage video'), yt = q('.stage iframe'), count = q('.count'), thumbs = q('.thumbs'), play = q('.play');
  let list = [], i = 0, last = null, timer = null, paused = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = () => {
    const [f, cap] = list[i];
    const isY = f.startsWith('yt:'), isV = /\.mp4$/.test(f);
    img.hidden = isV || isY; vid.hidden = !isV; yt.hidden = !isY;
    if (isY) { const id = f.split(':')[1]; if (!yt.src.includes(id)) yt.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&rel=0&playsinline=1'; stop(); } else if (yt.src) yt.src = '';
    if (isV) { vid.src = 'img/photos/' + f; vid.currentTime = 0; vid.play().catch(() => {}); } else { vid.pause(); img.src = 'img/photos/' + f; img.alt = cap; }
    sc.textContent = cap;
    count.textContent = list.length > 1 ? (i + 1) + ' / ' + list.length : '';
    thumbs.querySelectorAll('button').forEach((t, n) => t.setAttribute('aria-current', n === i ? 'true' : 'false'));
    const cur = thumbs.children[i]; if (cur) thumbs.scrollTo({ left: cur.offsetLeft - thumbs.clientWidth / 2 + cur.clientWidth / 2, behavior: 'smooth' });
  };
  const stop = () => { clearInterval(timer); timer = null; paused = true; play.textContent = '▶'; play.setAttribute('aria-label', 'Play slideshow'); };
  const start = () => { paused = false; if (list.length < 2) return; clearInterval(timer); timer = setInterval(() => { if (!vid.hidden && !vid.ended && !vid.paused) return; i = (i + 1) % list.length; show(); }, 4500); play.textContent = '❚❚'; play.setAttribute('aria-label', 'Pause slideshow'); };
  const go = d => { i = (i + d + list.length) % list.length; show(); if (!paused) start(); };
  const close = () => { clearInterval(timer); timer = null; vid.pause(); yt.src = ''; lb.classList.remove('on'); document.querySelectorAll('.gal video, .topic video').forEach(v => v.play().catch(() => {})); last && last.focus(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('.gal button:not(.area), button.tbtn');
    if (!b) return;
    last = b;
    const own = [b.dataset.full.replace('img/photos/', ''), b.dataset.cap];
    paused = false;
    document.querySelectorAll('.gal video, .topic video').forEach(v => v.pause());
    list = (SETS[b.dataset.set] || []).slice();
    i = list.findIndex(x => x[0] === own[0]);
    if (i < 0) { list.unshift(own); i = 0; }
    h.textContent = b.dataset.title || b.dataset.cap;
    desc.innerHTML = ''; (b.dataset.desc || '').split('\n').forEach(t => { const p = document.createElement('p'); p.textContent = t; desc.append(p); });
    const pl = q('.lbpubs'); pl.innerHTML = ''; (b.dataset.pubs || '').split('|').filter(Boolean).forEach(s => { const [id, lab] = s.split('~'); const li = document.createElement('li'); const a = document.createElement('a'); a.href = 'references.html#' + id; a.textContent = lab; li.append(a); pl.append(li); }); pl.hidden = !pl.children.length;
    if (b.dataset.link) { link.href = b.dataset.link; link.textContent = (b.dataset.ltext || 'Learn more') + ' →'; link.hidden = false; } else link.hidden = true;
    if (b.dataset.link2) { link2.href = b.dataset.link2; link2.textContent = (b.dataset.ltext2 || 'More') + ' →'; link2.hidden = false; } else link2.hidden = true;
    thumbs.innerHTML = '';
    thumbs.hidden = list.length < 2; play.hidden = list.length < 2;
    q('.pv').hidden = q('.nx').hidden = list.length < 2;
    list.forEach(([f, cap], n) => {
      const t = document.createElement('button'); t.type = 'button'; t.setAttribute('aria-label', cap);
      const ti = document.createElement('img'); ti.src = 'img/photos/' + (f.startsWith('yt:') ? f.split(':')[2] : f.replace(/\.mp4$/, '.webp')); ti.alt = ''; ti.loading = 'lazy';
      t.append(ti); t.onclick = () => { i = n; show(); if (!paused) start(); }; thumbs.append(t);
    });
    paused = false; show(); lb.classList.add('on'); q('.x').focus();
    if (!reduce) start(); else stop();
  });
  q('.x').onclick = close;
  q('.pv').onclick = () => go(-1);
  q('.nx').onclick = () => go(1);
  play.onclick = () => timer ? stop() : start();
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  let sx = null;
  q('.stage').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  q('.stage').addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); sx = null; });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });
}

{
  const t = document.querySelector('.totop');
  if (t) {
    const f = () => t.classList.toggle('show', scrollY > 600);
    addEventListener('scroll', f, { passive: true }); f();
    t.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  }
}
// Markerless-tracking swing: video-style silhouette, skeleton overlay with segment axes, bat path trail. No labels.
{
  const NS = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const J = ['head','neck','shF','shB','elF','elB','hands','hipF','hipB','knF','knB','anF','anB','tip'];
  const K = [
    [[140,62],[140,82],[152,90],[128,88],[150,118],[118,110],[132,98],[148,150],[132,148],[162,198],[120,200],[168,262],[112,262],[100,40]],
    [[134,64],[134,84],[146,92],[122,90],[140,118],[110,108],[120,96],[144,152],[128,150],[166,196],[116,200],[172,262],[110,262],[90,38]],
    [[138,64],[138,84],[150,92],[126,90],[146,120],[116,112],[124,104],[152,150],[134,150],[184,204],[122,202],[196,262],[110,262],[84,46]],
    [[146,66],[145,86],[157,95],[133,92],[160,118],[138,116],[164,122],[156,152],[138,152],[192,204],[126,204],[200,262],[114,260],[150,40]],
    [[150,66],[148,86],[160,96],[136,92],[174,118],[154,116],[184,126],[158,152],[140,152],[196,204],[130,204],[200,262],[116,258],[258,122]],
    [[152,66],[150,86],[162,96],[142,92],[186,110],[176,116],[200,118],[158,152],[142,152],[196,204],[132,204],[200,262],[120,257],[236,48]],
    [[150,64],[148,84],[156,94],[140,90],[176,98],[160,90],[170,82],[158,152],[142,152],[196,204],[134,202],[200,262],[124,256],[110,54]]
  ];
  const T = [900, 500, 380, 150, 90, 160, 420, 1100]; // hold, then transitions K0→K1 … K6, hold
  const total = T.reduce((a, b) => a + b, 0) + 500;
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const BA = [[-119, 66], [-117, 66], [-128, 66], [-190, 52], [-363, 74], [-423, 78], [-515, 66]];
  const mix = (A, B, u, dip) => {
    const p = A.map((a, j) => [a[0] + (B[j][0] - a[0]) * u, a[1] + (B[j][1] - a[1]) * u]);
    return p;
  };
  const withBat = (p, ang, len) => { const h = p[6], r = ang * Math.PI / 180; p[13] = [h[0] + Math.cos(r) * len, h[1] + Math.sin(r) * len]; return p; };
  const at = ms => {
    let t = ms % total;
    if (t < T[0]) return { p: withBat(K[0].map(a => [...a]), ...BA[0]), trail: false };
    t -= T[0];
    for (let i = 0; i < 6; i++) {
      if (t < T[i + 1]) {
        const u = ease(t / T[i + 1]);
        const p = mix(K[i], K[i + 1], u);
        let len = BA[i][1] + (BA[i + 1][1] - BA[i][1]) * u;
        if (i === 3) len *= 1 - 0.55 * Math.sin(Math.PI * u); // barrel points toward camera in the slot
        return { p: withBat(p, BA[i][0] + (BA[i + 1][0] - BA[i][0]) * u, len), trail: i >= 2 };
      }
      t -= T[i + 1];
    }
    if (t < T[7]) return { p: withBat(K[6].map(a => [...a]), ...BA[6]), trail: true, hold: true };
    t -= T[7];
    const u = ease(t / 500);
    return { p: withBat(mix(K[6], K[0], u), -515 + 36 * u, 66), fade: true };
  };
  for (const s of document.querySelectorAll('svg[data-swing]')) {
    s.setAttribute('viewBox', '-60 22 440 252');
    s.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    let path = [];
    const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const draw = now => {
      const f = at(still ? T[0] + 900 : now);
      const P = Object.fromEntries(J.map((n, i) => [n, f.p[i]]));
      if (f.trail && !f.hold) path.push(P.tip); if (f.fade || (!f.trail && !f.hold)) path = [];
      if (path.length > 60) path.shift();
      s.innerHTML = '';
      // video-frame backdrop: cage netting + ground
      const g = el('g', { stroke: '#9fb3d1', 'stroke-opacity': .07 });
      for (let x = -60; x < 400; x += 14) g.append(el('line', { x1: x, y1: 0, x2: x + 30, y2: 266 }));
      for (let y = 10; y < 266; y += 14) g.append(el('line', { x1: -60, y1: y, x2: 400, y2: y + 6 }));
      s.append(el('rect', { x: -60, y: 0, width: 460, height: 300, fill: '#0d2244' }), g);
      s.append(el('rect', { x: -60, y: 264, width: 460, height: 40, fill: '#1a3157' }));
      s.append(el('path', { d: 'M150 270 l18 -4 h22 l18 4 l-29 6z', fill: '#d9e2ef', 'fill-opacity': .5 }));
      // silhouette (the "video" body)
      const limb = (a, b, w) => s.append(el('line', { x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], stroke: '#3a5b8f', 'stroke-width': w, 'stroke-linecap': 'round' }));
      limb('hipB', 'knB', 15); limb('knB', 'anB', 12); limb('shB', 'elB', 10); limb('elB', 'hands', 9);
      s.append(el('path', { d: `M${P.shB} L${P.shF} L${P.hipF} L${P.hipB}Z`, fill: '#3a5b8f', stroke: '#3a5b8f', 'stroke-width': 14, 'stroke-linejoin': 'round' }));
      limb('hipF', 'knF', 16); limb('knF', 'anF', 13); limb('shF', 'elF', 11); limb('elF', 'hands', 10);
      s.append(el('circle', { cx: P.head[0], cy: P.head[1], r: 13, fill: '#3a5b8f' }));
      // bat path trail
      if (path.length > 2) {
        for (let i = 1; i < path.length; i++) s.append(el('line', { x1: path[i - 1][0], y1: path[i - 1][1], x2: path[i][0], y2: path[i][1], stroke: `hsl(${40 + i * 3} 95% 60%)`, 'stroke-width': 3, 'stroke-opacity': i / path.length, 'stroke-linecap': 'round' }));
      }
      // bat
      s.append(el('line', { x1: P.hands[0], y1: P.hands[1], x2: P.tip[0], y2: P.tip[1], stroke: '#e8d2a6', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      // tracked skeleton overlay
      const bone = (a, b) => s.append(el('line', { x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], stroke: '#7ff0ff', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      [['head','neck'],['neck','shF'],['neck','shB'],['shF','elF'],['elF','hands'],['shB','elB'],['elB','hands'],['shF','hipF'],['shB','hipB'],['hipF','hipB'],['hipF','knF'],['knF','anF'],['hipB','knB'],['knB','anB']].forEach(([a, b]) => bone(a, b));
      // segment coordinate frames (red/green/blue axes)
      const tri = (a, b) => {
        const m = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2];
        const ang = Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]), L = 9;
        s.append(el('line', { x1: m[0], y1: m[1], x2: m[0] + Math.cos(ang) * L, y2: m[1] + Math.sin(ang) * L, stroke: '#ff5a5a', 'stroke-width': 2 }));
        s.append(el('line', { x1: m[0], y1: m[1], x2: m[0] - Math.sin(ang) * L, y2: m[1] + Math.cos(ang) * L, stroke: '#5dff7a', 'stroke-width': 2 }));
        s.append(el('circle', { cx: m[0], cy: m[1], r: 2.2, fill: '#5aa0ff' }));
      };
      [['hipF','knF'],['knF','anF'],['hipB','knB'],['knB','anB'],['shF','elF'],['elF','hands'],['shB','elB'],['neck','head']].forEach(([a, b]) => tri(a, b));
      tri('hipB', 'hipF'); tri('shB', 'shF');
      J.slice(0, 13).forEach(n => s.append(el('circle', { cx: P[n][0], cy: P[n][1], r: 2.6, fill: '#07122a', stroke: '#7ff0ff', 'stroke-width': 1.4 })));
    };
    const loop = now => { draw(now); if (!still) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    s.__draw = draw;
  }
}

// topic tiles cross-fade through their photos on the page, no clicking needed
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tick = 0;
  if (!still) setInterval(() => {
    tick++;
    document.querySelectorAll('.gal .rot, .topic .rot').forEach((r, n) => {
      if ((tick + n) % 2 || r.querySelector('video')) return;
      const ims = [...r.querySelectorAll('img')];
      if (ims.length < 2) return;
      const box = r.getBoundingClientRect();
      if (!box.width || box.bottom < 0 || box.top > innerHeight) return;
      ims.forEach(im => { if (im.loading === 'lazy') im.loading = 'eager'; });
      const c = Math.max(0, ims.findIndex(x => x.classList.contains('on')));
      ims[c].classList.remove('on'); ims[(c + 1) % ims.length].classList.add('on');
    });
  }, 1700);
}
// study-area panel: shows that area's projects, each opening its slideshow
{
  const ap = document.createElement('div');
  ap.className = 'ap'; ap.setAttribute('role', 'dialog'); ap.setAttribute('aria-modal', 'true');
  ap.innerHTML = '<div class="apbox"><button class="apx" aria-label="Close">✕</button><div class="apbody"></div></div>';
  document.body.append(ap);
  const body = ap.querySelector('.apbody');
  let opener = null;
  const close = () => { ap.classList.remove('on'); body.innerHTML = ''; opener && opener.focus(); };
  document.addEventListener('click', e => {
    const a = e.target.closest('button.area');
    if (!a) return;
    const t = document.getElementById('area-' + a.dataset.area);
    if (!t) return;
    opener = a; body.innerHTML = ''; body.append(t.content.cloneNode(true));
    ap.classList.add('on'); ap.querySelector('.apx').focus();
  });
  ap.querySelector('.apx').onclick = close;
  ap.addEventListener('click', e => { if (e.target === ap) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ap.classList.contains('on') && !document.querySelector('.lb.on')) close(); });
}
// Vicon-style golf swing reconstruction: black capture volume, orange segments, markers, club-head trail
{
  const NS = 'http://www.w3.org/2000/svg';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const J = ['head','neck','shL','shR','elL','elR','hands','hipL','hipR','knL','knR','anL','anR'];
  const K = [
    [[160,70],[160,90],[146,98],[174,98],[150,126],[170,126],[160,150],[150,160],[170,160],[147,206],[173,206],[143,260],[177,260]],
    [[159,70],[159,90],[148,98],[172,97],[144,124],[160,124],[140,140],[151,160],[170,160],[149,206],[173,206],[143,260],[177,260]],
    [[157,70],[157,90],[153,98],[168,96],[140,95],[124,98],[118,74],[152,160],[170,160],[152,205],[172,206],[143,260],[177,260]],
    [[158,70],[158,90],[150,98],[170,97],[146,120],[140,124],[138,136],[154,160],[173,160],[150,206],[175,206],[143,260],[177,260]],
    [[160,70],[160,90],[147,99],[173,98],[154,126],[166,128],[162,150],[156,160],[176,160],[152,206],[176,206],[143,260],[177,259]],
    [[162,69],[162,89],[149,98],[171,98],[176,118],[184,124],[190,116],[157,160],[175,160],[153,206],[172,207],[143,260],[175,258]],
    [[164,68],[163,88],[152,98],[168,98],[186,92],[192,100],[200,78],[158,160],[174,160],[154,206],[166,208],[143,260],[172,256]]
  ];
  const CA = [[84,104],[170,92],[345,78],[250,84],[84,104],[-40,86],[-150,76]];
  const T = [800, 450, 520, 260, 120, 150, 380, 1100];
  const total = T.reduce((a, b) => a + b, 0) + 600;
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const lerpP = (A, B, u) => A.map((a, j) => [a[0] + (B[j][0] - a[0]) * u, a[1] + (B[j][1] - a[1]) * u]);
  const club = (p, ang, len) => { const h = p[6], r = ang * Math.PI / 180; return [h[0] + Math.cos(r) * len, h[1] + Math.sin(r) * len]; };
  const at = ms => {
    let t = ms % total;
    if (t < T[0]) return { p: K[0], c: club(K[0], ...CA[0]), trail: false };
    t -= T[0];
    for (let i = 0; i < 6; i++) {
      if (t < T[i + 1]) {
        const u = ease(t / T[i + 1]), p = lerpP(K[i], K[i + 1], u);
        return { p, c: club(p, CA[i][0] + (CA[i + 1][0] - CA[i][0]) * u, CA[i][1] + (CA[i + 1][1] - CA[i][1]) * u), trail: true };
      }
      t -= T[i + 1];
    }
    if (t < T[7]) return { p: K[6], c: club(K[6], ...CA[6]), trail: true, hold: true };
    t -= T[7];
    const u = ease(t / 600), p = lerpP(K[6], K[0], u);
    return { p, c: club(p, -150 + 234 * u, 76 + 28 * u), fade: true };
  };
  for (const s of document.querySelectorAll('svg[data-golf]')) {
    s.setAttribute('viewBox', '-45 36 410 240');
    s.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    let path = [];
    const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const draw = now => {
      const f = at(still ? T[0] + 2000 : now);
      const P = Object.fromEntries(J.map((n, i) => [n, f.p[i]]));
      if (f.trail && !f.hold) path.push(f.c); if (f.fade || !f.trail) path = [];
      if (path.length > 80) path.shift();
      s.innerHTML = '';
      s.append(el('rect', { x: -60, y: 0, width: 460, height: 300, fill: '#000' }));
      // perspective floor grid
      const g = el('g', { stroke: '#8a8a8a', 'stroke-opacity': .55, 'stroke-width': .8 });
      for (let i = -10; i <= 10; i++) g.append(el('line', { x1: 160 + i * 16, y1: 228, x2: 160 + i * 34, y2: 300 }));
      for (let k = 0; k < 7; k++) { const y = 228 + 72 * (k / 6) ** 1.5; g.append(el('line', { x1: -60, y1: y, x2: 400, y2: y })); }
      s.append(g);
      s.append(el('path', { d: 'M128 252 L196 252 L204 268 L120 268Z', fill: '#bdbdbd', 'fill-opacity': .55 }));
      s.append(el('path', { d: 'M206 252 L240 252 L250 268 L210 268Z', fill: '#bdbdbd', 'fill-opacity': .35 }));
      // club-head trail
      for (let i = 1; i < path.length; i++) s.append(el('line', { x1: path[i - 1][0], y1: path[i - 1][1], x2: path[i][0], y2: path[i][1], stroke: '#ffb21e', 'stroke-width': 2, 'stroke-opacity': i / path.length, 'stroke-linecap': 'round' }));
      // segments (Nexus orange)
      const seg = (a, b, w) => s.append(el('line', { x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1], stroke: '#ff9a1f', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-opacity': .9 }));
      [['hipL','knL',5],['knL','anL',4],['hipR','knR',5],['knR','anR',4],['hipL','hipR',5],['neck','hipL',4],['neck','hipR',4],['shL','shR',4],['shL','elL',3.5],['elL','hands',3],['shR','elR',3.5],['elR','hands',3],['neck','head',3]].forEach(([a, b, w]) => seg(a, b, w));
      s.append(el('circle', { cx: P.head[0], cy: P.head[1] - 6, r: 9, fill: 'none', stroke: '#ff9a1f', 'stroke-width': 2.5 }));
      // club
      s.append(el('line', { x1: P.hands[0], y1: P.hands[1], x2: f.c[0], y2: f.c[1], stroke: '#e6e6e6', 'stroke-width': 2 }));
      s.append(el('circle', { cx: f.c[0], cy: f.c[1], r: 3, fill: '#ffd27a' }));
      // segment axes (red/green/blue) like Nexus
      const tri = (a, b) => {
        const m = [(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2], ang = Math.atan2(P[b][1] - P[a][1], P[b][0] - P[a][0]);
        s.append(el('line', { x1: m[0], y1: m[1], x2: m[0] + Math.cos(ang) * 8, y2: m[1] + Math.sin(ang) * 8, stroke: '#ff3b3b', 'stroke-width': 1.8 }));
        s.append(el('line', { x1: m[0], y1: m[1], x2: m[0] - Math.sin(ang) * 8, y2: m[1] + Math.cos(ang) * 8, stroke: '#38e05a', 'stroke-width': 1.8 }));
        s.append(el('circle', { cx: m[0], cy: m[1], r: 1.8, fill: '#3b7bff' }));
      };
      [['hipL','hipR'],['shL','shR'],['knL','anL'],['knR','anR'],['hipL','knL'],['hipR','knR'],['elL','hands'],['elR','hands']].forEach(([a, b]) => tri(a, b));
      // reflective markers
      J.forEach(n => s.append(el('circle', { cx: P[n][0], cy: P[n][1], r: 2.3, fill: '#d9d9d9', stroke: '#fff', 'stroke-width': .6 })));
    };
    const loop = now => { draw(now); if (!still) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    s.__draw = draw;
  }
}

// Stay on the page: citations and study areas open as pop-ups; outside sites open in a new tab
{
  const REFS = window.ERBAL_REFS || {};
  const cp = document.createElement('div');
  cp.className = 'ap cite'; cp.setAttribute('role', 'dialog'); cp.setAttribute('aria-modal', 'true');
  cp.innerHTML = '<div class="apbox citebox"><button class="apx" aria-label="Close">✕</button><h3>Publication</h3><p class="citetext"></p><p class="citelinks"><a class="btn ghost" href="references.html">See all publications</a></p></div>';
  document.body.append(cp);
  let citeOpener = null;
  const closeCite = () => { cp.classList.remove('on'); citeOpener && citeOpener.focus(); };
  cp.querySelector('.apx').onclick = closeCite;
  cp.addEventListener('click', e => { if (e.target === cp) closeCite(); });
  const openCite = (id, a) => {
    if (!REFS[id]) return false;
    citeOpener = a;
    const t = cp.querySelector('.citetext'); t.innerHTML = REFS[id];
    t.querySelectorAll('a').forEach(x => { x.target = '_blank'; x.rel = 'noopener'; });
    cp.classList.add('on'); cp.querySelector('.apx').focus();
    return true;
  };
  const AREA_OF = { 'research.html#space': 'space', 'research.html#modeling': 'modeling', 'research.html#forensics': 'forensics', 'research.html#robotics': 'robotics', 'education.html': 'edu' };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const href = a.getAttribute('href');
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; return; }
    const m = href.match(/^references\.html#(.+)$/);
    if (m && !location.pathname.endsWith('references.html')) { if (openCite(m[1], a)) e.preventDefault(); return; }
    const area = AREA_OF[href];
    if (area && a.closest('.card, .topic, .ap, .lb') && !a.closest('nav')) {
      const btn = document.querySelector(`button.area[data-area="${area}"]`) || Object.assign(document.createElement('button'), { className: 'area' });
      btn.dataset.area = area;
      if (document.getElementById('area-' + area)) {
        e.preventDefault();
        const ev = new MouseEvent('click', { bubbles: true });
        if (!btn.isConnected) { btn.hidden = true; document.body.append(btn); }
        btn.dispatchEvent(ev);
      }
    }
  }, true);
  // Escape closes only the top-most pop-up
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && cp.classList.contains('on')) { e.stopImmediatePropagation(); closeCite(); }
  }, true);
}

/* drop-by form -> prefilled email (static hosting) */
document.querySelectorAll('form[data-mailto]').forEach(f=>f.addEventListener('submit',e=>{
  e.preventDefault();const d=new FormData(f);
  const sub='ERBaL: '+(d.get('interest')||'Inquiry')+' - '+(d.get('name')||'');
  const body='Name: '+d.get('name')+'\nEmail: '+d.get('email')+'\nInterested in: '+d.get('interest')+'\n\n'+(d.get('message')||'');
  location.href='mailto:'+f.dataset.mailto+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);
}));
