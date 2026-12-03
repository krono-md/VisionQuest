import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";

import AuthShell from "@/components/auth-shell";
import { PillField } from "@/components/pill-field";
import { useApp } from "@/context/app-context";
import { notify } from "@/lib/notify";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register } = useApp();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});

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

  async function handleSubmit(event) {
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

    const result = await register({
      name: `${firstName.trim()} ${lastName.trim()}`,
      email: cleanEmail,
      password,
    });

    if (!result.ok) {
      setErrors({ email: result.error });
      focusField("email");
      return;
    }

    notify({ title: `Welcome, ${firstName.trim()}`, icon: Compass });
    navigate("/dashboard");
  }

  return (
    <AuthShell
      title="VisionQuest"
      pageTitle="Create account"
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
          className="vq-gold-button mt-2 h-[3.5rem] w-full rounded-full text-base font-semibold sm:h-[3.75rem]"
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
