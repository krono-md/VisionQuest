import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { levelFromXP } from "@/lib/gamification";
export default function ProfileDialog({ open, onOpenChange }) {
  const { currentUser, logout } = useApp();
  const navigate = useNavigate();
  if (!currentUser) return null;
  const level = levelFromXP(currentUser.totalXP ?? 0);
  function handleLogout() {
    onOpenChange(false);
    logout();
    navigate("/");
  }
  return /* @__PURE__ */ React.createElement(Dialog, { open, onOpenChange }, /* @__PURE__ */ React.createElement(DialogContent, { className: "max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]" }, /* @__PURE__ */ React.createElement(DialogHeader, null, /* @__PURE__ */ React.createElement(DialogTitle, { className: "text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]" }, "Profile"), /* @__PURE__ */ React.createElement(DialogDescription, { className: "text-sm text-[#958A77]" }, "Your quest log at a glance.")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 flex items-center gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "grid size-12 shrink-0 place-items-center rounded-full border border-[#E9B84A]/30 bg-[#E9B84A]/10 text-lg font-semibold text-[#E9B84A]" }, currentUser.name.charAt(0).toUpperCase()), /* @__PURE__ */ React.createElement("div", { className: "min-w-0" }, /* @__PURE__ */ React.createElement("p", { className: "truncate text-[0.95rem] font-medium text-[#F6EEDC]" }, currentUser.name), /* @__PURE__ */ React.createElement("p", { className: "truncate text-xs text-[#8F8574]" }, currentUser.email))), /* @__PURE__ */ React.createElement("dl", { className: "mt-5 grid grid-cols-3 gap-2" }, [
    ["Level", level],
    ["Total XP", currentUser.totalXP],
    ["Badges", currentUser.unlockedBadges.length]
  ].map(([label, value]) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: label,
      className: "rounded-2xl border border-white/10 bg-white/[0.02] px-3 py-3 text-center"
    },
    /* @__PURE__ */ React.createElement("dt", { className: "text-[0.62rem] uppercase tracking-[0.12em] text-[#8F8574]" }, label),
    /* @__PURE__ */ React.createElement("dd", { className: "mt-1 text-[1.05rem] font-semibold text-[#F2E9D7]" }, value)
  ))), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: handleLogout,
      className: "mt-5 h-11 w-full rounded-full border border-[#E9B84A]/20 text-sm font-medium text-[#D9CDB6] transition-colors hover:border-[#E9B84A]/40 hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
    },
    "Log out"
  )));
}
