import { useEffect } from "react";
import { Briefcase, Calendar, Home, Plus, User } from "lucide-react";
const NAV_ITEMS = [
  { id: "home", label: "Home", Icon: Home },
  { id: "quests", label: "Quests", Icon: Briefcase },
  { id: "events", label: "Events", Icon: Calendar },
  { id: "profile", label: "Profile", Icon: User }
];
export default function AppShell({ active = "home", onNavigate, onAdd, children }) {
  useEffect(() => {
    const { body, documentElement } = document;
    const prevBody = body.style.backgroundColor;
    const prevHtml = documentElement.style.backgroundColor;
    const prevScheme = documentElement.style.colorScheme;
    body.style.backgroundColor = "#0A0703";
    documentElement.style.backgroundColor = "#0A0703";
    documentElement.style.colorScheme = "dark";
    return () => {
      body.style.backgroundColor = prevBody;
      documentElement.style.backgroundColor = prevHtml;
      documentElement.style.colorScheme = prevScheme;
    };
  }, []);
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "relative min-h-svh overflow-x-hidden bg-[#0A0703] text-[#F6EEDC]",
      style: { colorScheme: "dark" }
    },
    /* @__PURE__ */ React.createElement("div", { "aria-hidden": true, className: "pointer-events-none fixed inset-0 overflow-hidden" }, /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "absolute inset-0",
        style: {
          background: "linear-gradient(180deg, #0C0804 0%, #090603 52%, #050302 100%)"
        }
      }
    ), /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "absolute inset-0",
        style: {
          background: "radial-gradient(ellipse 112% 46% at 50% 26%, rgba(214,150,24,0.15) 0%, rgba(214,150,24,0.04) 54%, transparent 76%)"
        }
      }
    ), /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "absolute inset-0",
        style: {
          background: "radial-gradient(ellipse 125% 38% at 50% 62%, rgba(214,150,24,0.1) 0%, rgba(214,150,24,0.02) 56%, transparent 78%)"
        }
      }
    ), /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "absolute inset-0",
        style: {
          background: "radial-gradient(ellipse 95% 70% at 50% 40%, transparent 48%, rgba(0,0,0,0.48) 100%)"
        }
      }
    ), /* @__PURE__ */ React.createElement("div", { className: "absolute inset-0 bg-noise opacity-[0.02]" })),
    /* @__PURE__ */ React.createElement("main", { className: "relative z-10 mx-auto w-full max-w-md px-5 pb-36 pt-7 sm:px-6 sm:pt-9" }, children),
    /* @__PURE__ */ React.createElement(
      "nav",
      {
        "aria-label": "Primary",
        className: "fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1.1rem,env(safe-area-inset-bottom))]"
      },
      /* @__PURE__ */ React.createElement("div", { className: "w-full max-w-[24rem] rounded-full border border-[#E9B84A]/25 bg-[#0D0905]/75 p-2 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,244,205,0.05)] backdrop-blur-xl sm:max-w-[26rem]" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-center gap-2" }, /* @__PURE__ */ React.createElement("div", { className: "flex flex-1 items-center justify-around" }, NAV_ITEMS.map(({ id, label, Icon }) => {
        const isActive = active === id;
        return /* @__PURE__ */ React.createElement(
          "button",
          {
            key: id,
            type: "button",
            onClick: () => onNavigate?.(id),
            "aria-label": label,
            "aria-current": isActive ? "page" : void 0,
            className: `grid size-11 place-items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 ${isActive ? "bg-[#F6EEDC]/10 text-[#F2C75C]" : "text-[#8C8372] hover:bg-white/[0.04] hover:text-[#D8CDB6]"}`
          },
          /* @__PURE__ */ React.createElement(Icon, { className: "size-[21px]", strokeWidth: 1.75 })
        );
      })), /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: onAdd,
          "aria-label": "Add a quest",
          className: "grid size-[3.15rem] shrink-0 place-items-center rounded-full border border-[#E9B84A]/60 bg-[#110C06] text-[#E9B84A] shadow-[0_0_26px_-6px_rgba(233,184,74,0.45),inset_0_1px_0_rgba(255,244,205,0.12)] transition-all duration-200 hover:border-[#E9B84A] hover:text-[#F3D07E] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
        },
        /* @__PURE__ */ React.createElement(Plus, { className: "size-6", strokeWidth: 2 })
      )))
    )
  );
}
