import { createContext, useContext, useEffect, useRef } from "react";

// Set by the app layout: pages register the floating "add" action that
// belongs to their module, so the persistent shell can render it.
export const ShellAddContext = createContext(() => {});

export function usePageAdd(config) {
  const register = useContext(ShellAddContext);
  const configRef = useRef(config);
  configRef.current = config;

  useEffect(() => {
    register(configRef.current);
    return () => register(null);
  }, [register]);
}
