import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DialogActions,
  DialogBackdrop,
  DialogHeaderBlock,
  FormError,
  FieldLabel,
  dialogShellClass,
  fieldInputClass,
} from "@/components/dialog-kit";
import { useApp } from "@/context/app-context";
import { notify } from "@/lib/notify";

export default function EditProfileDialog({ open, onOpenChange }) {
  const { currentUser, updateProfile } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const nameRef = useRef(null);
  const emailRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setName(currentUser?.name ?? "");
    setEmail(currentUser?.email ?? "");
    setError(null);
  }, [open, currentUser]);

  if (!currentUser) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await updateProfile({ name, email });

    if (!result.ok) {
      setError({ message: result.error, field: result.field ?? "form" });
      if (result.field === "email") emailRef.current?.focus();
      else nameRef.current?.focus();
      return;
    }

    onOpenChange(false);
    notify({ title: "Profile updated", icon: Pencil });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={dialogShellClass}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.querySelector("input")?.focus();
        }}
      >
        <DialogBackdrop />

        <DialogHeaderBlock title="Edit profile" />
        <DialogDescription className="sr-only">
          Update your name and email address.
        </DialogDescription>

        <form onSubmit={handleSubmit} noValidate className="relative mt-5 grid gap-4 px-6">
          <div>
            <FieldLabel htmlFor="profile-name">Name</FieldLabel>
            <input
              ref={nameRef}
              id="profile-name"
              type="text"
              autoComplete="name"
              aria-invalid={error?.field === "name" ? true : undefined}
              aria-describedby={error?.field === "name" ? "profile-error" : undefined}
              maxLength={60}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              className={fieldInputClass}
            />
          </div>

          <div>
            <FieldLabel htmlFor="profile-email">Email</FieldLabel>
            <input
              ref={emailRef}
              id="profile-email"
              type="email"
              autoComplete="email"
              aria-invalid={error?.field === "email" ? true : undefined}
              aria-describedby={error?.field === "email" ? "profile-error" : undefined}
              maxLength={160}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              className={fieldInputClass}
            />
          </div>

          <FormError id="profile-error">{error?.message}</FormError>

          <DialogActions
            onCancel={() => onOpenChange(false)}
            submitLabel="Save changes"
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
