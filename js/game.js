// TrafficRacing2, ported from the Android GameView: three lanes, a new car every 700 units
// of road, a point for every car you pass, and more speed after every eight points.
// Drawn on a canvas that the 3D phone shows.
import { image } from './load.js';
export const GW = 360, GH = 780;
const PX = 3;                       // the Android numbers are for a screen 1080 pixels wide
const LANE = GW/3, BIKE = [42, 93], CAR = [44, 95], FOOT = GH - 26, TICK = 1/60;
const names = ['road', 'bike', 'car'];

export function createGame(onChange) {
  const canvas = document.createElement('canvas'); canvas.width = GW*2; canvas.height = GH*2;
  const g = canvas.getContext('2d'); g.scale(2, 2);
  const art = {}; let ready = false;
  const loaded = Promise.all(names.map(n => image(`img/game-${n}.webp`).then(i => { art[n] = i; }))).then(() => { ready = true; draw(); });
  let key = 0;
  const s = {
    state: 'idle', score: 0, speed: 1, lane: 1, x: 1, time: 0, next: 0, cars: [], clock: 0,
    get key() { return key; },
    set key(k) { if (k && k !== key && s.state === 'play') s.lane = Math.max(0, Math.min(2, s.lane + k)); key = k; }, // one press, one lane
  };
  try { s.best = +localStorage.getItem('traffic-best') || 0; } catch { s.best = 0; }

  function step() {
    if (s.time >= s.next) { s.cars.push({ lane: Math.floor(Math.random()*3), y: -10 }); s.next += 700; }
    const by = 10 + s.speed; s.time += by; s.x += (s.lane - s.x)*.28;
    for (const c of s.cars) {
      c.y += by/PX;
      const near = Math.abs(c.lane - s.x) < .36;     // a car that has mostly gone by no longer counts, as in the app
      if (near && c.y > FOOT - BIKE[1] + 14 && c.y - CAR[1] < FOOT - BIKE[1] + 30) {
        s.state = 'over'; if (s.score > s.best) { s.best = s.score; try { localStorage.setItem('traffic-best', s.best); } catch {} }
        onChange(s); return;
      }
    }
    const before = s.cars.length; s.cars = s.cars.filter(c => c.y < GH + CAR[1]);
    if (s.cars.length < before) { s.score += before - s.cars.length; s.speed = 1 + Math.floor(s.score/8); onChange(s); }
  }
  const words = (t, y, size, fill = '#0c0c0b') => { g.font = `700 ${size}px -apple-system, BlinkMacSystemFont, Inter, Arial`; g.textAlign = 'center'; g.fillStyle = fill; g.fillText(t, GW/2, y); };
  const middle = lane => LANE*(lane + .5) + (1 - lane)*14; // the road picture has a verge on both sides
  function draw() {
    if (!ready) return;
    const roll = (s.time/PX) % GH;
    g.drawImage(art.road, 0, roll, GW, GH + 1); g.drawImage(art.road, 0, roll - GH, GW, GH + 1);
    for (const c of s.cars) g.drawImage(art.car, middle(c.lane) - CAR[0]/2, c.y - CAR[1], ...CAR);
    g.save(); g.translate(middle(s.x), FOOT - BIKE[1]/2); g.rotate((s.lane - s.x)*.3); g.drawImage(art.bike, -BIKE[0]/2, -BIKE[1]/2, ...BIKE); g.restore();
    if (s.state === 'play') {
      g.fillStyle = '#0c0c0bcc'; g.fillRect(0, 0, GW, 104);
      g.font = '600 20px -apple-system, BlinkMacSystemFont, Inter, Arial'; g.fillStyle = '#f6f3ec'; g.textAlign = 'left'; g.fillText(`Score ${s.score}`, 26, 84); g.textAlign = 'right'; g.fillText(`Speed ${s.speed}`, GW - 26, 84);
    } else if (s.state === 'over') {
      g.fillStyle = '#ff4226'; g.fillRect(0, 210, GW, 230);
      words(`${s.score} ${s.score === 1 ? 'car' : 'cars'} passed`, 296, 34); words(`Best ${s.best}`, 344, 24); words('Tap to play again', 402, 22);
    } else { g.fillStyle = '#ff4226'; g.fillRect(0, 180, GW, 220); words('Traffic', 250, 50); words('Racing 2', 304, 50); words('Tap to play', 364, 24); }
  }
  return {
    canvas, s, draw, loaded,
    start() { Object.assign(s, { state: 'play', score: 0, speed: 1, lane: 1, x: 1, time: 0, next: 0, cars: [], clock: 0, key: 0 }); onChange(s); draw(); },
    stop() { if (s.state !== 'idle') { Object.assign(s, { state: 'idle', cars: [], key: 0, lane: 1, x: 1 }); onChange(s); draw(); } },
    to(u) { if (s.state === 'play') s.lane = Math.max(0, Math.min(2, Math.floor(u*3))); }, // point at a lane to ride in it
    tick(dt) { if (s.state !== 'play') return false; s.clock += Math.min(dt, .1); while (s.clock > TICK && s.state === 'play') { s.clock -= TICK; step(); } draw(); return true; },
  };
}
