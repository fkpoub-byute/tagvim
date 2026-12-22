import type { DecorationType } from '../types/theme';

interface SeasonalDecorationProps {
  type: DecorationType;
  animate: boolean;
  compact?: boolean;
}

/**
 * Restrained, art-directed corner/ambient seasonal motifs.
 * Uses pure CSS/SVG, pointer-events: none, never obstructs dates/text,
 * and respects reduced motion settings.
 */
export function SeasonalDecoration({ type, animate, compact = false }: SeasonalDecorationProps) {
  if (type === 'none') return null;

  const animClass = animate ? 'rz-deco-animated' : '';
  const size = compact ? 52 : 84;

  if (type === 'snowflakes' || type === 'falling-snow') {
    const flakes = compact
      ? [
          { x: '12%', y: '10%', s: 10, d: '0s' },
          { x: '84%', y: '18%', s: 13, d: '1.8s' },
        ]
      : [
          { x: '8%', y: '12%', s: 12, d: '0s' },
          { x: '22%', y: '6%', s: 9, d: '2.1s' },
          { x: '86%', y: '14%', s: 14, d: '1.2s' },
          { x: '93%', y: '28%', s: 10, d: '3.4s' },
        ];
    return (
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}
      >
        {flakes.map((f, i) => (
          <svg
            key={i}
            className={animClass}
            width={f.s}
            height={f.s}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--rz-accent)"
            strokeWidth="1.4"
            style={{
              position: 'absolute',
              left: f.x,
              top: f.y,
              opacity: 0.28,
              animationDelay: f.d,
            }}
          >
            <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
          </svg>
        ))}
      </div>
    );
  }

  if (type === 'pomegranate') {
    return (
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          style={{ position: 'absolute', left: -10, bottom: -12, opacity: 0.14 }}
        >
          <path d="M40 20 L45 10 L50 18 L55 10 L60 20" fill="none" stroke="var(--rz-accent)" strokeWidth="4" strokeLinecap="round" />
          <circle cx="50" cy="56" r="32" fill="var(--rz-accent)" />
          <circle cx="42" cy="48" r="3.5" fill="#fff" opacity="0.55" />
          <circle cx="52" cy="54" r="3" fill="#fff" opacity="0.55" />
          <circle cx="45" cy="64" r="3" fill="#fff" opacity="0.55" />
          <circle cx="58" cy="62" r="2.8" fill="#fff" opacity="0.55" />
        </svg>
      </div>
    );
  }

  if (type === 'spring-blossom' || type === 'pastel-spring') {
    return (
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          style={{ position: 'absolute', left: -8, top: -10, opacity: 0.18 }}
        >
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="50"
              cy="32"
              rx="10"
              ry="18"
              fill="var(--rz-accent)"
              transform={`rotate(${deg} 50 50)`}
            />
          ))}
          <circle cx="50" cy="50" r="8" fill="#f59e0b" />
        </svg>
      </div>
    );
  }

  if (type === 'firelight' || type === 'spooky-glow') {
    return (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 12% 96%, var(--rz-accent-soft) 0%, transparent 45%), radial-gradient(circle at 90% 8%, var(--rz-accent-soft) 0%, transparent 40%)',
          opacity: 0.9,
        }}
      />
    );
  }

  if (type === 'autumn-leaves' || type === 'rose-petals') {
    return (
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          style={{ position: 'absolute', left: -6, bottom: -6, opacity: 0.16 }}
        >
          <path d="M50 85 C20 65 20 30 50 15 C80 30 80 65 50 85 Z" fill="var(--rz-accent)" />
          <path d="M50 22 L50 82 M50 45 L34 38 M50 55 L68 48" stroke="#fff" strokeWidth="2" opacity="0.5" />
        </svg>
      </div>
    );
  }

  if (type === 'water-ripple') {
    return (
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <svg
          width={size * 1.3}
          height={size * 0.7}
          viewBox="0 0 140 70"
          fill="none"
          stroke="var(--rz-accent)"
          strokeWidth="2"
          style={{ position: 'absolute', left: -8, bottom: -8, opacity: 0.18 }}
        >
          <path d="M0 30 Q35 12 70 30 T140 30" />
          <path d="M0 48 Q35 30 70 48 T140 48" />
        </svg>
      </div>
    );
  }

  // midnight-stars / minimal-confetti
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="var(--rz-accent)"
        style={{ position: 'absolute', left: 4, top: 4, opacity: 0.22 }}
      >
        <path d="M24 12 L27 21 L36 24 L27 27 L24 36 L21 27 L12 24 L21 21 Z" />
        <circle cx="66" cy="18" r="3" />
        <circle cx="48" cy="36" r="2.2" />
      </svg>
    </div>
  );
}
