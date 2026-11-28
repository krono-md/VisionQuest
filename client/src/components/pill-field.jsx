import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Large light pill input used on the auth screens.
 *
 * The visible label is the placeholder, matching the reference. A visually
 * hidden label keeps the field accessible.
 */
export function PillField({
  id,
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  error,
  required = true,
  className = "",
}) {
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword && revealed ? "text" : type;
  const errorId = `${id}-error`;

  return (
    <div className={className}>
      <div className="relative">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>

        <input
          id={id}
          name={id}
          type={inputType}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder={label}
          className={`vq-pill-input h-[3.5rem] w-full rounded-full border px-5 text-base font-medium text-[#171310] outline-none transition-[background-color,border-color,box-shadow] duration-200 placeholder:text-[#4A443A] focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0A0703] sm:h-[3.75rem] sm:px-6 ${
            isPassword ? "pr-14 sm:pr-16" : ""
          } ${
            error
              ? "border-[#C96A4F] bg-[#F2E6E1] hover:bg-[#F2E6E1] focus:border-[#C96A4F] focus:bg-[#F4EAE6] focus:ring-[#C96A4F]/35"
              : "border-transparent bg-[#E7E4DD] hover:bg-[#EFECE6] focus:border-[#E4B94A]/70 focus:bg-[#F2EFE9] focus:ring-[#E4B94A]/40"
          }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((visible) => !visible)}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            className="absolute right-1.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-[#5E574B] transition-all duration-200 hover:bg-black/5 hover:text-[#171310] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171310]/35"
          >
            <span key={revealed ? "hide" : "show"} className="vq-icon-in inline-flex">
              {revealed ? (
                <EyeOff className="size-[18px]" />
              ) : (
                <Eye className="size-[18px]" />
              )}
            </span>
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className="mt-1.5 pl-5 text-xs text-[#E9A28C] sm:pl-6" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
