import { PROJECTS, SKILLS } from './data.js';
const $ = id => document.getElementById(id), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
let now = 0, playing = false, devices, wall, game, blocks;

/* header */
const top = $('top'), toggle = $('toggle'), stage = $('home');
const menu = open => { top.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); toggle.textContent = open ? 'Close' : 'Menu'; };
toggle.addEventListener('click', () => menu(!top.classList.contains('open')));
$('nav').addEventListener('click', e => e.target.closest('a') && menu(false));
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
const navLinks = [...$('nav').children], sections = navLinks.map(a => $(a.hash.slice(1)));

/* tools */
let tool = 1;
$('names').innerHTML = SKILLS.map((s, i) => `<li><button type="button" data-i="${i}"><img src="img/tools/${s.logo}.svg" alt="" width="40" height="40" loading="lazy">${s.name}</button></li>`).join('');
function hold(i) {
  tool = i; const s = SKILLS[i];
  $('tool').innerHTML = `<h3>${s.name}</h3><p>${s.about ? s.about + ' ' : ''}Used in</p><div>${s.used.map(id => `<button type="button" data-go="${id}">${PROJECTS.find(p => p.id === id).tab}</button>`).join('')}</div>`;
  [...$('names').querySelectorAll('button')].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  blocks?.pick(i);
}
$('names').addEventListener('click', e => { const b = e.target.closest('button'); if (b) hold(+b.dataset.i); });
$('tool').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; show(PROJECTS.findIndex(p => p.id === b.dataset.go)); $('projects').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
$('again').addEventListener('click', () => blocks?.drop());

/* projects */
$('tabs').innerHTML = PROJECTS.map((p, i) => `<button type="button" id="tab-${p.id}" data-i="${i}">${p.tab}</button>`).join('');
function show(i, scroll = true) {
  now = (i + PROJECTS.length) % PROJECTS.length; stop();
  const p = PROJECTS[now];
  $('info').innerHTML = `<h3>${p.name}</h3><p>${p.text}</p><p class="made">${p.made}</p>${p.note ? `<p class="note">${p.note}</p>` : ''}<div class="acts">${p.game && devices ? '<button class="btn main" id="play" type="button">Play the game</button>' : ''}<a class="btn" href="${p.code}" target="_blank" rel="noopener">See the code</a></div>`;
  [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-pressed', k === now); if (k === now && scroll) $('tabs').scrollTo({ left: b.offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' }); });
  $('flat').src = p.image || 'img/game-road.webp'; $('flat').alt = `Screen of ${p.name}`;
  $('devices').setAttribute('aria-label', `3D ${p.kind} showing ${p.name}. Drag or use the arrow keys to turn it.`);
  $('play')?.addEventListener('click', play);
  devices?.pick(now);
}
function play() { if (!devices) return; playing = true; game.start(); devices.play(true); $('device').classList.add('playing'); $('devices').focus({ preventScroll: true }); const b = $('play'); if (b) b.textContent = 'Stop the game'; b?.addEventListener('click', stop, { once: true }); $('device').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }
function stop() { if (!playing) return; playing = false; game.stop(); devices.play(false); $('device').classList.remove('playing'); const b = $('play'); if (b) { const c = b.cloneNode(); c.textContent = 'Play the game'; b.replaceWith(c); c.addEventListener('click', play); } }
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
$('prev').addEventListener('click', () => show(now - 1)); $('next').addEventListener('click', () => show(now + 1));
$('devices').addEventListener('keydown', e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault();
  if (playing) game.s.key = d; else devices.turn(d*.25);
});
addEventListener('keyup', e => { if (game && /^Arrow(Left|Right)$/.test(e.key)) game.s.key = 0; });
$('devices').addEventListener('pointerdown', () => { if (playing && game.s.state === 'over') game.start(); });

/* contact */
$('copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('danukbiyan@gmail.com'); b.textContent = 'Email copied'; } catch { b.textContent = 'Press and hold the address to copy'; }
  setTimeout(() => { b.textContent = 'Copy email'; }, 2500);
});

/* 3D, with plain pictures when WebGL is missing */
const front = $('front'), back = $('back'), pin = document.querySelector('.pin');
function flipAmount() { const r = stage.getBoundingClientRect(), room = r.height - innerHeight; return room > 0 ? clamp((-r.top/room - .2)/.6) : 0; }
function paint() {
  const y = scrollY + 80; let k = -1; sections.forEach((s, i) => { if (s.offsetTop <= y + innerHeight*.3) k = i; });
  navLinks.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const f = wall ? flipAmount() : 0;
  top.classList.toggle('solid', stage.getBoundingClientRect().bottom < 70);
  if (!wall) return;
  const a = clamp(1 - f/.28), b = clamp((f - .72)/.24);
  front.style.opacity = a; front.style.visibility = a ? '' : 'hidden'; front.style.transform = `translateY(${-(1 - a)*30}px)`;
  back.style.opacity = b; back.style.visibility = b ? '' : 'hidden'; back.classList.toggle('in', b > .3);
}
addEventListener('scroll', paint, { passive: true });

async function start() {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) throw new Error('no WebGL');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  // the hero comes first; the rest of the 3D is fetched meanwhile and set up after it is on screen
  const rest = Promise.all([import('./devices.js'), import('./game.js'), import('./blocks.js')]); rest.catch(() => {});
  const { createWall } = await import('./wall.js?v=2');
  await document.fonts?.ready;
  wall = await createWall($('wall'), { calm }); wall.build(); paint();
  pin.addEventListener('pointermove', e => wall?.move(e)); pin.addEventListener('pointerleave', () => wall?.leave());
  pin.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') wall?.leave(); }); pin.addEventListener('pointercancel', () => wall?.leave());
  pin.addEventListener('click', e => wall?.tap(e));
  const seen = new Map([[pin, true], [$('device'), false], [$('blocks'), false]]);
  let last = performance.now(), flip = flipAmount();
  const draw = (dt, t) => {
    const want = flipAmount(); flip += (want - flip)*(calm ? 1 : 1 - Math.exp(-dt*9));
    if (wall && seen.get(pin)) wall.frame(dt, t, flip);
    if (devices && seen.get($('device'))) { if (playing) game.tick(dt); devices.frame(dt); }
    if (blocks && seen.get($('blocks'))) blocks.frame(dt);
  };
  draw(0, 0); $('wall').classList.add('on');
  const frozen = location.hash === '#frozen'; // test hook: frames drawn by hand
  if (frozen) window.__draw = draw;
  else {
    const loop = t => { if (!wall) return; const dt = Math.min(.1, (t - last)/1000); last = t; draw(dt, t/1000); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    // let the portrait's opening turn play smoothly, unless the visitor is already scrolling down
    await new Promise(ok => { setTimeout(ok, 3600); addEventListener('scroll', ok, { once: true, passive: true }); if (scrollY > 0) ok(); });
  }
  const [{ createDevices }, { createGame }, { createBlocks }] = await rest;
  game = createGame(() => {});
  devices = createDevices($('devices'), PROJECTS, { calm, game, onPick: i => show(i), onPlay: play });
  show(now, false);
  blocks = createBlocks($('blocks'), SKILLS, { calm, onPick: hold }); blocks.size(); blocks.pick(tool);
  // the blocks fall in the first time enough of the box is on screen
  const first = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { first.disconnect(); blocks.drop(); } }, { threshold: .45 }); first.observe($('blocks'));
  const io = new IntersectionObserver(es => es.forEach(e => { seen.set(e.target, e.isIntersecting); if (e.target === $('device') && !e.isIntersecting) stop(); })); seen.forEach((_, el) => io.observe(el));
  const ro = new ResizeObserver(() => { wall?.build(); devices?.size(); blocks?.size(); paint(); }); ro.observe($('wall')); ro.observe($('devices')); ro.observe($('blocks')); devices.size();
}
show(0, false); hold(tool); paint();
start().catch(err => { console.warn('3D is off:', err); wall = devices = blocks = undefined; root.classList.add('no3d'); front.removeAttribute('style'); back.removeAttribute('style'); show(now, false); });
