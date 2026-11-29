import { Toaster as Sonner } from "sonner";

const Toaster = (props) => (
  <Sonner
    theme="dark"
    position="bottom-center"
    duration={3400}
    gap={8}
    expand
    visibleToasts={2}
    offset={{ bottom: 100 }}
    mobileOffset={{ bottom: 100, left: 0, right: 0 }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast: "!mx-auto !w-[min(20rem,calc(100vw-2.5rem))]",
      },
    }}
    style={{ "--width": "20rem" }}
    {...props}
  />
);

export { Toaster };
