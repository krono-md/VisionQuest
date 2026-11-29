import { createContext, useContext, useEffect, useRef } from "react";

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
