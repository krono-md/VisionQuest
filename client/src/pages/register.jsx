import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import AuthShell from "@/components/auth-shell";
import { PillField } from "@/components/pill-field";
import { useApp } from "@/context/app-context";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});

  // The dashboard is not built yet, so an existing session must not bounce
  // people away from the auth screens. Restore a /dashboard guard later.

  function updateField(setter, key) {
    return (event) => {
      setter(event.target.value);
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

  function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = {};
    const cleanEmail = email.trim();

    if (!firstName.trim()) nextErrors.firstName = "Enter your first name.";
    if (!lastName.trim()) nextErrors.lastName = "Enter your last name.";
    if (!cleanEmail) {
      nextErrors.email = "Enter your email address.";
    } else if (!EMAIL_PATTERN.test(cleanEmail)) {
      nextErrors.email = "That email address doesn't look right.";
    }
    if (password.length < 6) {
      nextErrors.password = "Use at least 6 characters.";
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      focusField(Object.keys(nextErrors)[0]);
      return;
    }

    const result = register({
      name: `${firstName.trim()} ${lastName.trim()}`,
      email: cleanEmail,
      password,
    });

    if (!result.ok) {
      setErrors({ email: result.error });
      focusField("email");
      return;
    }

    toast.success(`Welcome to VisionQuest, ${firstName.trim()}!`);
    navigate("/");
  }

  return (
    <AuthShell
      title="Conquest"
      subtitle="Create an account and start conquering your day."
    >
      <form onSubmit={handleSubmit} noValidate className="vq-stagger grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <PillField
            id="firstName"
            label="First name"
            autoComplete="given-name"
            value={firstName}
            onChange={updateField(setFirstName, "firstName")}
            error={errors.firstName}
          />
          <PillField
            id="lastName"
            label="Last name"
            autoComplete="family-name"
            value={lastName}
            onChange={updateField(setLastName, "lastName")}
            error={errors.lastName}
          />
        </div>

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
          autoComplete="new-password"
          value={password}
          onChange={updateField(setPassword, "password")}
          error={errors.password}
        />

        <button
          type="submit"
          className="mt-2 h-[3.5rem] w-full rounded-full border border-[#F2D27C]/15 bg-gradient-to-b from-[#A5811D] to-[#7A5808] text-base font-semibold text-[#120D02] shadow-[inset_0_1px_0_rgba(255,244,205,0.26),0_18px_40px_-18px_rgba(214,150,24,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:from-[#B08A22] hover:to-[#856210] hover:shadow-[inset_0_1px_0_rgba(255,244,205,0.34),0_20px_46px_-16px_rgba(214,150,24,0.6)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703] sm:h-[3.75rem]"
        >
          Create account
        </button>
      </form>

      <p
        className="vq-rise mt-7 text-center text-sm text-[#9A8248]"
        style={{ animationDelay: "340ms" }}
      >
        Have an account?{" "}
        <Link
          to="/login"
          className="font-medium text-[#D9B65C] underline decoration-[#D9B65C]/30 underline-offset-4 transition-colors hover:text-[#EFCB74] hover:decoration-[#EFCB74]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
        >
          Log in here.
        </Link>
      </p>
    </AuthShell>
  );
}
