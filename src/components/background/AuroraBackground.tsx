import { memo, useMemo } from 'react';
import { useUI } from '@/contexts/UIContext';

/** Deterministic pseudo-random so the sky never reshuffles between renders. */
const rand = (seed: number) => {
  const x = Math.sin(seed) * 10_000;
  return x - Math.floor(x);
};

/**
 * The entire star field is ONE element.
 *
 * The old version rendered 110 absolutely-positioned <span>s, each with its own
 * box-shadow and its own infinite animation — 110 composited layers the browser
 * had to keep alive for the life of the page. Here the same look is baked into a
 * single `background-image` of radial-gradients: one node, one layer, zero
 * per-star work.
 */
const StarField = memo(function StarField({ count = 90, hidden = false }: { count?: number; hidden?: boolean }) {
  const image = useMemo(() => {
    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const x = (rand(i * 1.7) * 100).toFixed(2);
      const y = (rand(i * 3.1) * 78).toFixed(2);
      const r = (0.6 + rand(i * 5.3) * 1.1).toFixed(2);
      const a = (0.25 + rand(i * 13.7) * 0.6).toFixed(2);
      parts.push(
        `radial-gradient(${r}px ${r}px at ${x}% ${y}%, rgba(255,255,255,${a}) 0%, rgba(255,255,255,0) 100%)`,
      );
    }
    return parts.join(',');
  }, [count]);

  return (
    <div
      className="aurora-decor absolute inset-0"
      style={{
        backgroundImage: image,
        animation: 'twinkle 9s ease-in-out infinite',
        opacity: hidden ? 0 : 1,
      }}
    />
  );
});

/**
 * Night sky in four layers: base gradient → three aurora blobs → stars → vignette.
 *
 * Everything that used to run per-frame is gone: the pointer-parallax listener,
 * the drifting clouds, the 22 backdrop-filtered particles, and the full-screen
 * `mix-blend-mode: soft-light` grain (which forced the compositor to re-blend
 * the whole viewport on every scroll). Blob motion only runs at fx="high".
 */
export default function AuroraBackground() {
  const { fx, theme } = useUI();
  const animate = fx === 'high';
  const light = theme === 'frost';

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Base night gradient — static paint, promoted once. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(125% 95% at 50% -12%, var(--sky-top) 0%, var(--sky-mid) 44%, var(--sky-bottom) 100%)',
        }}
      />

      {/* Aurora blobs. Blur radius kept modest — 90px blur over a 60vmax box is
          a genuinely expensive filter, especially on integrated GPUs. */}
      <div
        className="aurora-decor absolute -left-[16%] -top-[20%] h-[55vmax] w-[55vmax] rounded-full gpu"
        style={{
          background: 'radial-gradient(circle at 42% 42%, rgb(var(--aurora-1) / 0.42), transparent 62%)',
          filter: 'blur(48px)',
          animation: animate ? 'auroraDrift 34s ease-in-out infinite' : undefined,
        }}
      />
      <div
        className="aurora-decor absolute -right-[14%] top-[4%] h-[48vmax] w-[48vmax] rounded-full gpu"
        style={{
          background: 'radial-gradient(circle at 55% 45%, rgb(var(--aurora-2) / 0.32), transparent 64%)',
          filter: 'blur(52px)',
          animation: animate ? 'auroraDrift 44s ease-in-out -10s infinite' : undefined,
        }}
      />
      <div
        className="aurora-decor absolute bottom-[-22%] left-[24%] h-[46vmax] w-[46vmax] rounded-full gpu"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgb(var(--aurora-3) / 0.2), transparent 66%)',
          filter: 'blur(56px)',
          animation: animate ? 'auroraDrift 52s ease-in-out -20s infinite' : undefined,
        }}
      />

      {/* Moon (or sun, in Frost) — one static node, glow via box-shadow. */}
      <div
        className="aurora-decor absolute right-[8%] top-[7%] h-24 w-24 rounded-full"
        style={{
          background: light
            ? 'radial-gradient(circle at 35% 32%, #fffbeb, #fde68a 45%, #fbbf24 100%)'
            : 'radial-gradient(circle at 35% 32%, #ffffff, #dbeafe 45%, #a5b4fc 100%)',
          boxShadow: light
            ? '0 0 60px 22px rgba(253,230,138,0.5)'
            : '0 0 50px 16px rgba(199,210,254,0.2), 0 0 130px 50px rgb(var(--aurora-1) / 0.13)',
        }}
      />

      <StarField hidden={light} />

      {/* Vignette for depth — plain gradient, no blend mode. */}
      <div
        className="absolute inset-0"
        style={{
          background: light
            ? 'radial-gradient(115% 85% at 50% 38%, transparent 55%, rgba(148,163,184,0.28) 100%)'
            : 'radial-gradient(115% 85% at 50% 38%, transparent 46%, rgba(0,0,0,0.7) 100%)',
        }}
      />
    </div>
  );
}
