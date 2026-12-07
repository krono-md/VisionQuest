import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";

import AuthShell from "@/components/auth-shell";
import { PillField } from "@/components/pill-field";
import { api } from "@/lib/api";
import { notify } from "@/lib/notify";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const clean = email.trim();
    if (!clean) {
      setError("Enter your email address.");
      return;
    }
    if (!EMAIL_PATTERN.test(clean)) {
      setError("That email address doesn't look right.");
      return;
    }

    setError("");
    setPending(true);
    try {
      const result = await api.requestPasswordReset(clean);
      setSent({ email: clean, message: result.message });
      notify({ title: "Check your inbox", icon: MailCheck });
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      pageTitle="Forgot password"
      subtitle="Tell us the email on your account and we'll send a link to set a new password."
    >
      {sent ? (
        <div className="vq-stagger grid gap-4 text-center">
          <p className="text-sm leading-relaxed text-[#C6B79B]" role="status">
            {sent.message} The link works once and expires in an hour.
          </p>
          <Link
            to="/login"
            className="vq-gold-button inline-flex h-[3.5rem] w-full items-center justify-center rounded-full text-base font-semibold sm:h-[3.75rem]"
          >
            Back to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="vq-stagger grid gap-3">
          <PillField
            id="forgot-email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
              setFormError("");
            }}
            error={error}
          />

          {formError && (
            <p role="alert" className="px-5 text-xs text-[#E9A28C] sm:px-6">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="vq-gold-button mt-2 h-[3.5rem] w-full rounded-full text-base font-semibold disabled:opacity-60 sm:h-[3.75rem]"
          >
            {pending ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="vq-rise mt-7 text-center text-sm text-[#9A8248]" style={{ animationDelay: "280ms" }}>
        Remembered it?{" "}
        <Link
          to="/login"
          className="font-medium text-[#D9B65C] underline decoration-[#D9B65C]/30 underline-offset-4 transition-colors hover:text-[#EFCB74] hover:decoration-[#EFCB74]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
        >
          Log in.
        </Link>
      </p>
    </AuthShell>
  );
}
