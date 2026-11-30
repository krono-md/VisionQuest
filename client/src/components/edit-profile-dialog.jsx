import { useEffect, useState } from "react";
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
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(currentUser?.name ?? "");
    setEmail(currentUser?.email ?? "");
    setError("");
  }, [open, currentUser]);

  if (!currentUser) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    const result = await updateProfile({ name, email });

    if (!result.ok) {
      setError(result.error);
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

        <form onSubmit={handleSubmit} className="relative mt-5 grid gap-4 px-6">
          <div>
            <FieldLabel>Name</FieldLabel>
            <input
              id="profile-name"
              type="text"
              autoComplete="name"
              maxLength={60}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              className={fieldInputClass}
            />
          </div>

          <div>
            <FieldLabel>Email</FieldLabel>
            <input
              id="profile-email"
              type="email"
              autoComplete="email"
              maxLength={160}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError("");
              }}
              className={fieldInputClass}
            />
          </div>

          <FormError>{error}</FormError>

          <DialogActions
            onCancel={() => onOpenChange(false)}
            submitLabel="Save changes"
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
