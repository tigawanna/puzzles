const COUNT = 140;
const DURATION_MS = 2200;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  shape: "rect" | "circle";
};

function palette() {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  return [
    read("--accent", "#e06b3a"),
    read("--strand-found", "#3d8f6a"),
    read("--hint", "#e0b03a"),
    read("--extra", "#7a62c4"),
    read("--found-ink", "#7fd4a8"),
    read("--on-accent", "#fff8ee"),
  ];
}

export function celebrate() {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const existing = document.getElementById("strands-confetti");
  existing?.remove();

  const canvas = document.createElement("canvas");
  canvas.id = "strands-confetti";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "80",
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize() {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  const colors = palette();
  const width = () => canvas.width / dpr;
  const height = () => canvas.height / dpr;
  const particles: Particle[] = [];

  function burst(originX: number, originY: number, angle: number, spread: number, speed: number) {
    const n = Math.floor(COUNT / 3);
    for (let i = 0; i < n; i += 1) {
      const dir = angle + (Math.random() - 0.5) * spread;
      const mag = speed * (0.45 + Math.random() * 0.7);
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(dir) * mag,
        vy: Math.sin(dir) * mag,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.35,
        color: colors[Math.floor(Math.random() * colors.length)]!,
        shape: Math.random() > 0.72 ? "circle" : "rect",
      });
    }
  }

  const w = width();
  const h = height();
  burst(w * 0.5, h * 0.38, -Math.PI / 2, 1.4, 14);
  burst(0, h * 0.72, -0.55, 0.9, 16);
  burst(w, h * 0.72, Math.PI + 0.55, 0.9, 16);

  const started = performance.now();
  let frame = 0;

  function tick(now: number) {
    const elapsed = now - started;
    const gw = width();
    const gh = height();
    ctx!.clearRect(0, 0, gw, gh);

    for (const p of particles) {
      p.vy += 0.18;
      p.vx *= 0.992;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      const fade = Math.max(0, 1 - elapsed / DURATION_MS);
      ctx!.globalAlpha = fade;
      ctx!.fillStyle = p.color;
      ctx!.save();
      ctx!.translate(p.x, p.y);
      ctx!.rotate(p.rot);
      if (p.shape === "circle") {
        ctx!.beginPath();
        ctx!.arc(0, 0, p.w * 0.4, 0, Math.PI * 2);
        ctx!.fill();
      } else {
        ctx!.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx!.restore();
    }

    ctx!.globalAlpha = 1;
    if (elapsed < DURATION_MS) {
      frame = window.requestAnimationFrame(tick);
      return;
    }
    canvas.remove();
  }

  frame = window.requestAnimationFrame(tick);
  window.addEventListener("resize", resize, { passive: true });
  window.setTimeout(() => {
    window.cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    canvas.remove();
  }, DURATION_MS + 400);
}
