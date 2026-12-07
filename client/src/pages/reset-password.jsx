import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";

import AuthShell from "@/components/auth-shell";
import { PillField } from "@/components/pill-field";
import { api } from "@/lib/api";
import { notify } from "@/lib/notify";

function passwordProblem(password, confirm) {
  if (password.length < 6) return "Use at least 6 characters.";
  if (password !== confirm) return "Both passwords need to match.";
  return "";
}

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    const problem = passwordProblem(password, confirm);
    if (problem) {
      setErrors(problem.startsWith("Both") ? { confirm: problem } : { password: problem });
      return;
    }
    setErrors({});

    setPending(true);
    try {
      await api.resetPassword({ token, password });
      notify({ title: "Password updated", icon: KeyRound });
      navigate("/login", { replace: true });
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setPending(false);
    }
  }

  if (!token) {
    return (
      <AuthShell
        title="Link expired"
        pageTitle="Reset password"
        subtitle="That reset link is missing its code. Request a fresh one and try again."
      >
        <Link
          to="/forgot-password"
          className="vq-gold-button inline-flex h-[3.5rem] w-full items-center justify-center rounded-full text-base font-semibold sm:h-[3.75rem]"
        >
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="New password"
      pageTitle="Reset password"
      subtitle="Choose a new password for your account. This also signs you out everywhere else."
    >
      <form onSubmit={handleSubmit} noValidate className="vq-stagger grid gap-3">
        <PillField
          id="new-password"
          label="New password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors({});
            setFormError("");
          }}
          error={errors.password}
        />

        <PillField
          id="confirm-password"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => {
            setConfirm(event.target.value);
            setErrors({});
            setFormError("");
          }}
          error={errors.confirm}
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
          {pending ? "Saving…" : "Save password"}
        </button>
      </form>

      <p className="vq-rise mt-7 text-center text-sm text-[#9A8248]" style={{ animationDelay: "280ms" }}>
        <Link
          to="/forgot-password"
          className="font-medium text-[#D9B65C] underline decoration-[#D9B65C]/30 underline-offset-4 transition-colors hover:text-[#EFCB74] hover:decoration-[#EFCB74]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
        >
          Need a new link?
        </Link>
      </p>
    </AuthShell>
  );
}
