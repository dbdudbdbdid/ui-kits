import { animate, useReducedMotion } from "motion/react";
import { memo, useLayoutEffect, useRef } from "react";

// Reuse two rows per position, even when a drag sends updates faster than a frame.
const Digit = memo(function Digit({ glyph }: { glyph: string }) {
  const strip = useRef<HTMLSpanElement>(null);
  const previous = useRef(glyph);
  useLayoutEffect(() => {
    const el = strip.current;
    if (!el || glyph === previous.current) return;
    const before = previous.current;
    previous.current = glyph;
    if (!/\d/.test(glyph)) {
      el.style.transform = "translateY(-50%)";
      return;
    }
    el.firstElementChild!.textContent = before;
    const next = animate(
      el,
      { transform: ["translateY(0%)", "translateY(-50%)"] },
      { duration: 0.19, ease: [0.2, 0.76, 0.22, 1] },
    );
    return () => next.stop();
  }, [glyph]);
  return (
    <span className="digit-window">
      <span ref={strip} className="digit-strip">
        <span />
        <span>{glyph}</span>
      </span>
    </span>
  );
});

export const AnimatedNumber = memo(function AnimatedNumber({
  value,
  places = 0,
}: {
  value: string;
  places?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <span
      className="animated-number data-font"
      style={{ minWidth: places + "ch" }}
      data-value={value}
    >
      {reduce ? (
        value
      ) : (
        <>
          <span className="sr-only">{value}</span>
          <span className="digit-row" aria-hidden>
            {Array.from(value, (glyph, i) => (
              <Digit key={value.length - i} glyph={glyph} />
            ))}
          </span>
        </>
      )}
    </span>
  );
});
