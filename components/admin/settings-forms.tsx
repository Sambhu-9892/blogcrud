"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateProfileAction, changePasswordAction } from "@/app/actions/profile";
import { emptyFormState } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateProfileAction, emptyFormState);

  useEffect(() => {
    if (!state.message) return;
    if (state.ok) {
      toast.success(state.message);
      router.refresh();
    } else {
      toast.error(state.message);
    }
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="profile-name">Display name</Label>
        <Input id="profile-name" name="name" defaultValue={name} required maxLength={80} aria-invalid={Boolean(state.fieldErrors?.name)} />
        {state.fieldErrors?.name ? <p className="text-xs text-destructive">{state.fieldErrors.name}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="profile-email">Email address</Label>
        <Input id="profile-email" type="email" defaultValue={email} readOnly disabled />
        <p className="text-xs text-muted-foreground">The email used to sign in cannot be changed here.</p>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save profile
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePasswordAction, emptyFormState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state.message) return;
    if (state.ok) {
      toast.success(state.message);
      formRef.current?.reset();
    } else {
      toast.error(state.message);
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="current-password">Current password</Label>
        <Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required aria-invalid={Boolean(state.fieldErrors?.currentPassword)} />
        {state.fieldErrors?.currentPassword ? <p className="text-xs text-destructive">{state.fieldErrors.currentPassword}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" name="newPassword" type="password" autoComplete="new-password" minLength={12} required aria-invalid={Boolean(state.fieldErrors?.newPassword)} />
        {state.fieldErrors?.newPassword ? (
          <p className="text-xs text-destructive">{state.fieldErrors.newPassword}</p>
        ) : (
          <p className="text-xs text-muted-foreground">Use at least 12 characters. Other active sessions will be signed out.</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm new password</Label>
        <Input id="confirm-password" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required aria-invalid={Boolean(state.fieldErrors?.confirmPassword)} />
        {state.fieldErrors?.confirmPassword ? <p className="text-xs text-destructive">{state.fieldErrors.confirmPassword}</p> : null}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
        Update password
      </Button>
    </form>
  );
}
