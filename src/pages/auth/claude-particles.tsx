import { useEffect, useRef } from 'react';
import { claudeMarkUrl } from './claude-mark.tsx';

export type SparkMood = 'idle' | 'watch' | 'shy' | 'busy' | 'error' | 'happy';

/**
 * The Claude mark drawn as halftone dots above the login card.
 *
 * While idle it runs like a carousel: the mark holds, bursts into drifting dust and regathers in
 * the next formation, alternating between the flat, slowly turning mark and a mark tumbling in 3D
 * over expanding ripples. In a focused text field it leans toward the caret and waits for typing
 * to pause before the next burst. A password field pins it small and still, `busy` spins it with trails, `error` scatters it red and
 * `happy` bursts it before it reassembles. Dots also shy away from the pointer.
 */
const W = 300, H = 170, CX = W / 2, CY = 78;
const LOGO = 100, STEP = 2.5, RINGS = 3, RING_DOTS = 48, RING_Y = 132;
const HOLD_S = 3.6, BURST_S = 1.1, GATHER_S = 1.8, TYPING_S = 1.6, EDGE = 26, REPEL = 30;

type Phase = 'hold' | 'burst' | 'gather';

interface Dot {
  x: number; y: number; vx: number; vy: number;
  /** Target position, alpha and size for the current frame. */
  tx: number; ty: number; ta: number; ts: number;
  a: number; s: number;
  /** Mark dots: offset from the mark centre. Spare dots: offset inside the dust halo. */
  hx: number; hy: number;
  radius: number; angle: number; seed: number; delay: number;
  mark: boolean; ring: number; slot: number;
}

/** Samples the mark's alpha on a regular grid, so the dots read as a halftone print. */
async function sampleMark() {
  const image = new Image();
  image.src = claudeMarkUrl;
  await image.decode();
  const scale = 4, side = LOGO * scale;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, side, side);
  const pixels = context.getImageData(0, 0, side, side).data;
  const points: Array<[number, number]> = [];
  for (let y = STEP / 2; y < LOGO; y += STEP) for (let x = STEP / 2; x < LOGO; x += STEP) {
    if ((pixels[(Math.floor(y * scale) * side + Math.floor(x * scale)) * 4 + 3] ?? 0) > 128) points.push([x, y]);
  }
  const mx = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const my = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  return points.map(([x, y]) => [x - mx, y - my] as const);
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

export function ClaudeParticles({ mood, look }: { mood: SparkMood; look: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ mood, look });
  live.current = { mood, look };

  useEffect(() => {
    const element = canvas.current!;
    const context = element.getContext('2d')!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    element.width = W * dpr;
    element.height = H * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const colors = { ink: '#323544', err: '#d32e4d' };
    const readColors = () => {
      const style = getComputedStyle(element);
      colors.ink = style.getPropertyValue('--accent').trim() || colors.ink;
      colors.err = style.getPropertyValue('--err').trim() || colors.err;
    };
    readColors();
    let redraw = () => {};
    const theme = new MutationObserver(() => { readColors(); redraw(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const pointer = { x: -1e4, y: -1e4 };
    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
    };
    const leave = () => { pointer.x = pointer.y = -1e4; };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);

    let frame = 0, cancelled = false;
    void sampleMark().then(points => {
      if (cancelled || !points.length) return;
      const radius = Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
      const dot = (mark: boolean, hx: number, hy: number, ring = 0, slot = 0): Dot => {
        const seed = Math.random();
        const distance = Math.hypot(hx, hy);
        return {
          x: CX + (Math.random() - .5) * W * .9, y: CY + (Math.random() - .5) * H * .8, vx: 0, vy: 0,
          tx: 0, ty: 0, ta: 0, ts: 0, a: 0, s: 1.2, hx, hy,
          radius: mark ? distance / radius : 0, angle: Math.atan2(hy, hx), seed,
          // The centre settles first and the rays grow outward; dust and ripples arrive at random.
          delay: mark ? distance / radius * .55 + seed * .25 : seed * .7,
          mark, ring, slot,
        };
      };
      const dots: Dot[] = points.map(([x, y]) => dot(true, x, y));
      for (let ring = 0; ring < RINGS; ring++) for (let slot = 0; slot < RING_DOTS; slot++) {
        const angle = Math.random() * Math.PI * 2, reach = .5 + Math.random() * .5;
        dots.push(dot(false, Math.cos(angle) * reach * 128, Math.sin(angle) * reach * 66, ring, slot));
      }

      let phase: Phase = 'gather', since = 0, time = 0, spin = 0, turn = 0, formation = 0;
      let burstFor = BURST_S, tintUntil = -1, typedAt = -TYPING_S, lastMood = live.current.mood, lastLook = live.current.look, last = performance.now();
      const enter = (next: Phase) => { phase = next; since = time; };
      const burst = (power: number, seconds: number) => {
        for (const p of dots) {
          const ox = p.x - CX, oy = p.y - CY, distance = Math.hypot(ox, oy) || 1;
          const speed = (1.2 + Math.random() * 3.4) * power;
          p.vx += ox / distance * speed - oy / distance * speed * .45 + (Math.random() - .5) * 1.2;
          p.vy += oy / distance * speed + ox / distance * speed * .45 + (Math.random() - .5) * 1.2 - .5 * power;
        }
        burstFor = seconds;
        enter('burst');
      };
      const react = (mood: SparkMood) => {
        if (mood === 'error') { tintUntil = time + 1.3; burst(.5, .42); }
        else if (mood === 'happy') burst(1.4, .65);
        else if ((mood === 'shy' || mood === 'busy') && (formation !== 0 || phase === 'burst')) { formation = 0; enter('gather'); }
        else if (phase === 'hold') since = time;
      };

      const aim = (mood: SparkMood, look: number) => {
        const flat = formation === 0;
        const rot = flat ? turn + spin + look * .25 : turn + time * .1;
        const yaw = flat ? look * .5 + Math.sin(time * .7) * .18 : time * 1.1;
        const pitch = flat ? Math.sin(time * .5) * .12 : .38;
        const scale = flat ? (mood === 'shy' ? .52 : 1) : .8;
        const cx = CX + look * 6;
        const cy = flat ? CY + Math.sin(time * 1.3) * 2 : CY - 16 + Math.sin(time * 1.6) * 3;
        const cr = Math.cos(rot), sr = Math.sin(rot), cw = Math.cos(yaw), sw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const light = time * .9;
        for (const p of dots) {
          if (p.mark) {
            const x = p.hx * cr - p.hy * sr, y = p.hx * sr + p.hy * cr;
            const z = x * sw, ys = y * cp - z * sp, zs = y * sp + z * cp, depth = 260 / (260 + zs) * scale;
            p.tx = cx + x * cw * depth;
            p.ty = cy + ys * depth;
            // A light sweeping around the mark, nearer dots brighter: dot size carries the shading.
            const shade = clamp01(.5 + .5 * Math.cos(p.angle + rot - light) * p.radius - zs / radius * .35);
            p.ts = (1.1 + 1.5 * shade) * Math.max(.7, depth);
            p.ta = .45 + .55 * shade;
          } else if (flat) {
            const pull = mood === 'shy' ? .6 : 1;
            p.tx = cx + p.hx * pull + Math.sin(time * .4 + p.seed * 6) * 8;
            p.ty = cy + p.hy * pull + Math.cos(time * .35 + p.seed * 5) * 6;
            p.ta = .2 + .35 * p.seed;
            p.ts = 1.4;
          } else {
            const grow = (time * .3 + p.ring / RINGS) % 1, reach = 16 + 84 * grow;
            const angle = p.slot / RING_DOTS * Math.PI * 2 + time * (p.ring % 2 ? .25 : -.25);
            p.tx = cx + reach * Math.cos(angle);
            p.ty = RING_Y + reach * .2 * Math.sin(angle);
            p.ta = Math.sin(Math.PI * grow) * (Math.sin(angle) > 0 ? .85 : .45);
            p.ts = 1.5;
          }
        }
      };

      const physics = () => {
        const progress = time - since;
        for (const p of dots) {
          const drifting = phase === 'burst' || (phase === 'gather' && progress < p.delay);
          if (phase === 'hold' && !p.mark && formation === 1) {
            // Ripples are rigid; springing them would smear the rings.
            p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0;
          } else if (drifting) {
            p.vx = p.vx * .95 + Math.sin(p.y * .045 + time * 1.7 + p.seed * 6) * .07;
            p.vy = p.vy * .95 + Math.cos(p.x * .04 + time * 1.3 + p.seed * 6) * .07;
          } else {
            const settle = phase === 'gather' ? clamp01((progress - p.delay) / .6) : 1;
            const pull = phase === 'gather' ? .09 * (1 - (1 - settle) ** 3) : .16, damp = phase === 'gather' ? .82 : .7;
            p.vx = p.vx * damp + (p.tx - p.x) * pull;
            p.vy = p.vy * damp + (p.ty - p.y) * pull;
          }
          const ox = p.x - pointer.x, oy = p.y - pointer.y, near = ox * ox + oy * oy;
          if (near < REPEL * REPEL) {
            const distance = Math.sqrt(near) || 1, push = (1 - distance / REPEL) * 1.4;
            p.vx += ox / distance * push;
            p.vy += oy / distance * push;
          }
          p.x += p.vx;
          p.y += p.vy;
          const fade = phase === 'burst' ? .6 : 1;
          p.a += (p.ta * fade - p.a) * .12;
          p.s += (p.ts - p.s) * .12;
        }
      };

      const draw = (trail: boolean) => {
        if (trail) {
          context.globalCompositeOperation = 'destination-out';
          context.globalAlpha = .3;
          context.fillRect(0, 0, W, H);
          context.globalCompositeOperation = 'source-over';
        } else context.clearRect(0, 0, W, H);
        context.fillStyle = time < tintUntil ? colors.err : colors.ink;
        for (const p of dots) {
          const edge = Math.min(p.x, W - p.x, p.y, H - p.y) / EDGE;
          if (edge <= 0 || p.a < .01) continue;
          context.globalAlpha = p.a * Math.min(1, edge);
          context.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        }
        context.globalAlpha = 1;
      };

      if (still) {
        aim('idle', 0);
        for (const p of dots) { p.x = p.tx; p.y = p.ty; p.a = p.ta; p.s = p.ts; }
        redraw = () => draw(false);
        redraw();
        return;
      }

      const tick = (now: number) => {
        const steps = Math.max(1, Math.min(3, Math.round((now - last) / 16.667)));
        last = now;
        const { mood, look } = live.current;
        for (let step = 0; step < steps; step++) {
          time += 1 / 60;
          if (mood !== lastMood) { react(mood); lastMood = mood; }
          if (look !== lastLook) { typedAt = time; lastLook = look; }
          const elapsed = time - since, cycling = mood === 'idle' || mood === 'watch';
          if (phase === 'hold' && cycling && elapsed > HOLD_S && time - typedAt > TYPING_S) burst(1, BURST_S);
          else if (phase === 'burst' && elapsed > burstFor) {
            formation = cycling ? (formation + 1) % 2 : 0;
            turn += .55;
            enter('gather');
          } else if (phase === 'gather' && elapsed > GATHER_S) enter('hold');
          spin += (mood === 'busy' ? 4.2 : mood === 'shy' ? .05 : .18) / 60;
          aim(mood, look);
          physics();
        }
        draw(mood === 'busy');
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }).catch(() => { /* the mark is decorative */ });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      theme.disconnect();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  return <canvas ref={canvas} className="block pointer-events-none select-none" style={{ width: W, height: H }} aria-hidden="true" />;
}
