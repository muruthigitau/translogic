import { useEffect, useState } from "react";

const MOBILE_QUERY = "(max-width: 767.98px)";

const matchesMobile = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(MOBILE_QUERY).matches;

/**
 * True when the viewport is phone sized (Tailwind `md` breakpoint and below).
 * Also flips when a desktop window is resized down, so the layout never has to
 * be reloaded to pick up the mobile shell.
 */
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(matchesMobile);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia(MOBILE_QUERY);
    const onChange = (event) => setIsMobile(event.matches);

    setIsMobile(mediaQuery.matches);

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", onChange);
      return () => mediaQuery.removeEventListener("change", onChange);
    }

    mediaQuery.addListener(onChange);
    return () => mediaQuery.removeListener(onChange);
  }, []);

  return isMobile;
};

export default useIsMobile;
