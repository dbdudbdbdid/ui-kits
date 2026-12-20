import { useEffect, useLayoutEffect } from "react";
import type { ThemePack } from "@/services/contracts";
// One travelling selection surface per Radix group. Leave focus and input to Radix.
export function useConsoleMotion(pack: ThemePack, show: boolean) {
  useLayoutEffect(() => {
    document.documentElement.dataset.themePack = pack;
    if (show) {
      document.getElementById("stage")?.focus({ preventScroll: true });
    }
  }, [pack, show]);
  useEffect(() => {
    const selector = '[data-slot="toggle-group"],[data-slot="tabs-list"]';
    let frame = 0;
    const measure = () => {
      frame = 0;
      for (const group of document.querySelectorAll<HTMLElement>(selector)) {
        const active = group.querySelector<HTMLElement>(
          "[data-state=on],[data-state=active]",
        );
        if (!active || !active.offsetWidth) continue;
        group.style.setProperty("--segment-left", active.offsetLeft + "px");
        group.style.setProperty("--segment-width", active.offsetWidth + "px");
        group.dataset.sliding = "true";
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const o = new MutationObserver((records) => {
      if (
        records.some(
          (r) =>
            r.type === "attributes" ||
            [...r.addedNodes].some((n) => n instanceof Element),
        )
      )
        schedule();
    });
    o.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "data-theme-pack"],
    });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      o.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
    };
  }, []);
}
