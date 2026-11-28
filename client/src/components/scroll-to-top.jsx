import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// SPA pages share one scroll container, so switching modules would keep
// the previous scroll position. This resets it to the top on every
// route change.
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
