import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
export default function NotificationsDialog({ open, onOpenChange, notifications }) {
  return /* @__PURE__ */ React.createElement(Dialog, { open, onOpenChange }, /* @__PURE__ */ React.createElement(DialogContent, { className: "max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]" }, /* @__PURE__ */ React.createElement(DialogHeader, null, /* @__PURE__ */ React.createElement(DialogTitle, { className: "text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]" }, "Notifications"), /* @__PURE__ */ React.createElement(DialogDescription, { className: "text-sm text-[#958A77]" }, "A quick look at what's next.")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 grid gap-2" }, notifications.length === 0 ? /* @__PURE__ */ React.createElement("p", { className: "rounded-2xl border border-dashed border-[#E9B84A]/20 px-4 py-5 text-center text-sm text-[#958A77]" }, "You're all caught up.") : notifications.map((item) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: item.id,
      className: "rounded-2xl border border-[#E9B84A]/15 bg-white/[0.02] px-4 py-3"
    },
    /* @__PURE__ */ React.createElement("p", { className: "text-sm font-medium text-[#F2E9D7]" }, item.title),
    /* @__PURE__ */ React.createElement("p", { className: "mt-0.5 text-xs text-[#8F8574]" }, item.body)
  )))));
}
