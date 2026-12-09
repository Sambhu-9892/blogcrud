import type { Metadata } from "next";
import { CalendarDays, LogOut, Mail, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guard";
import { logoutAction } from "@/app/actions/auth";
import { formatDate, initials } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProfileForm, PasswordForm } from "@/components/admin/settings-forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Account</p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold tracking-tight sm:text-4xl">Settings</h1>
        <p className="mt-2 text-sm text-muted-foreground">Manage your editor profile and account security.</p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 font-editorial text-lg font-semibold text-primary">
              {initials(user.name)}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-editorial text-xl font-semibold">{user.name}</p>
                <Badge variant="secondary">Administrator</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3 w-3" /> Editor since {formatDate(user.createdAt)}
              </p>
            </div>
          </div>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-editorial text-xl">Profile</CardTitle>
            <CardDescription>Your name appears as the author on published stories.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm name={user.name} email={user.email} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-editorial text-xl">Security</CardTitle>
            <CardDescription>Change your password. Passwords are hashed with scrypt and never stored in plain text.</CardDescription>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="inline-flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Session security
        </h2>
        <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
          <li>• Sessions use random tokens; only their hashes are stored, and cookies are HTTP-only.</li>
          <li>• Cookies are marked Secure when APP_URL uses HTTPS and are SameSite=Lax.</li>
          <li>• Sessions expire automatically and can be revoked by signing out.</li>
          <li>• Sign-in attempts are rate limited to slow brute-force attacks.</li>
        </ul>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Mail className="h-3 w-3" /> Need to change the login email? Use the documented admin creation command with a new address.
        </p>
      </div>
    </div>
  );
}
