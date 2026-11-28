import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { AppProvider } from "@/context/app-context";
import ScrollToTop from "@/components/scroll-to-top";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
function AppRoutes() {
  const location = useLocation();
  return /* @__PURE__ */ React.createElement("div", { key: location.pathname, className: "vq-page" }, /* @__PURE__ */ React.createElement(Routes, { location }, /* @__PURE__ */ React.createElement(Route, { path: "/", element: /* @__PURE__ */ React.createElement(Landing, null) }), /* @__PURE__ */ React.createElement(Route, { path: "/login", element: /* @__PURE__ */ React.createElement(Login, null) }), /* @__PURE__ */ React.createElement(Route, { path: "/register", element: /* @__PURE__ */ React.createElement(Register, null) }), /* @__PURE__ */ React.createElement(Route, { path: "/dashboard", element: /* @__PURE__ */ React.createElement(Dashboard, null) }), /* @__PURE__ */ React.createElement(Route, { path: "*", element: /* @__PURE__ */ React.createElement(Navigate, { to: "/", replace: true }) })));
}
export default function App() {
  return /* @__PURE__ */ React.createElement(ThemeProvider, { attribute: "class", defaultTheme: "dark", enableSystem: true, disableTransitionOnChange: true }, /* @__PURE__ */ React.createElement(AppProvider, null, /* @__PURE__ */ React.createElement(ScrollToTop, null), /* @__PURE__ */ React.createElement(AppRoutes, null), /* @__PURE__ */ React.createElement(Toaster, { position: "top-right", richColors: true })));
}
