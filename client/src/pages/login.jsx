import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";

import AuthShell from "@/components/auth-shell";
import { PillField } from "@/components/pill-field";
import { useApp } from "@/context/app-context";
import { notify } from "@/lib/notify";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login, loginDemo } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  function updateField(setter, key) {
    return (event) => {
      setter(event.target.value);
      setFormError("");
      setErrors((previous) => {
        if (!previous[key]) return previous;
        const next = { ...previous };
        delete next[key];
        return next;
      });
    };
  }

  function focusField(id) {
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  async function handleDemo() {
    setFormError("");
    setErrors({});
    const result = await loginDemo();
    if (!result.ok) {
      setFormError(result.error ?? "Could not open the demo account.");
      return;
    }
    notify({ title: "Demo account ready", icon: Compass });
    navigate("/dashboard");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const nextErrors = {};
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      nextErrors.email = "Enter your email address.";
    } else if (!EMAIL_PATTERN.test(cleanEmail)) {
      nextErrors.email = "That email address doesn't look right.";
    }
    if (!password) {
      nextErrors.password = "Enter your password.";
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      focusField(Object.keys(nextErrors)[0]);
      return;
    }

    const result = await login({ email: cleanEmail, password });
    if (!result.ok) {
      setFormError(result.error);
      focusField("email");
      return;
    }

    notify({ title: "Welcome back", icon: Compass });
    navigate("/dashboard");
  }

  return (
    <AuthShell
      title="VisionQuest"
      pageTitle="Log in"
      subtitle="Log in and continue conquering your day."
    >
      <form onSubmit={handleSubmit} noValidate className="vq-stagger grid gap-3">
        <PillField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={updateField(setEmail, "email")}
          error={errors.email}
        />

        <PillField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={updateField(setPassword, "password")}
          error={errors.password}
        />

        {formError && (
          <p role="alert" className="px-5 text-xs text-[#E9A28C] sm:px-6">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="vq-gold-button mt-2 h-[3.5rem] w-full rounded-full text-base font-semibold sm:h-[3.75rem]"
        >
          Log in
        </button>
      </form>

      <button
        type="button"
        onClick={handleDemo}
        className="vq-rise mt-3 h-12 w-full rounded-full border border-[#E9B84A]/25 bg-[#E9B84A]/[0.055] text-[0.92rem] font-semibold text-[#E9D6A8] transition-colors hover:border-[#E9B84A]/45 hover:bg-[#E9B84A]/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/45"
        style={{ animationDelay: "280ms" }}
      >
        Open demo account
      </button>

      <p
        className="vq-rise mt-7 text-center text-sm text-[#9A8248]"
        style={{ animationDelay: "340ms" }}
      >
        Don&apos;t have an account?{" "}
        <Link
          to="/register"
          className="font-medium text-[#D9B65C] underline decoration-[#D9B65C]/30 underline-offset-4 transition-colors hover:text-[#EFCB74] hover:decoration-[#EFCB74]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
        >
          Create one here.
        </Link>
      </p>
    </AuthShell>
  );
}
