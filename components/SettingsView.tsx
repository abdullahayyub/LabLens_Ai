"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Plus,
  ShieldAlert,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SettingsViewProps {
  initialProfile: {
    name: string;
    email: string;
    language: "en" | "ur";
  };
  initialPersons: Array<{
    id: string;
    label: string;
    isDefault: boolean;
  }>;
}

export function SettingsView({
  initialProfile,
  initialPersons,
}: SettingsViewProps) {
  const { update } = useSession();

  // Profile form state
  const [name, setName] = useState(initialProfile.name);
  const [language, setLanguage] = useState<"en" | "ur">(initialProfile.language);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Family person profiles state
  const [persons, setPersons] = useState(initialPersons);
  const [newPersonLabel, setNewPersonLabel] = useState("");
  const [addingPerson, setAddingPerson] = useState(false);
  const [personErr, setPersonErr] = useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);

  // Delete account state
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), language }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfileErr(data.error ?? "Unable to save profile.");
      } else {
        // Refresh JWT session claims so header/language preference update immediately
        await update({ name: data.name, language: data.language });
        setProfileMsg("Profile preferences saved.");
      }
    } catch {
      setProfileErr("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAddPerson(e: FormEvent) {
    e.preventDefault();
    if (!newPersonLabel.trim()) return;
    setPersonErr(null);
    setAddingPerson(true);

    try {
      const res = await fetch("/api/persons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newPersonLabel.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPersonErr(data.error ?? "Could not add profile.");
      } else {
        setPersons((prev) => [
          ...prev,
          { id: data.id, label: data.label, isDefault: false },
        ]);
        setNewPersonLabel("");
      }
    } catch {
      setPersonErr("Network error while adding profile.");
    } finally {
      setAddingPerson(false);
    }
  }

  async function handleRemovePerson(id: string) {
    setPersonErr(null);
    try {
      const res = await fetch(`/api/persons/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPersonErr(data.error ?? "Unable to remove profile.");
      } else {
        setPersons((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      setPersonErr("Network error while removing profile.");
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);

    if (newPassword.length < 8) {
      setPasswordErr("New password must be at least 8 characters long.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPasswordErr(data.error ?? "Unable to change password.");
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setPasswordMsg("Password updated successfully.");
      }
    } catch {
      setPasswordErr("Network error while updating password.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDeleteAccount() {
    if (deleteConfirmText !== "DELETE") return;
    setDeleteErr(null);
    setDeletingAccount(true);

    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteErr(data.error ?? "Unable to delete account.");
        setDeletingAccount(false);
        return;
      }
      await signOut({ callbackUrl: "/" });
    } catch {
      setDeleteErr("Network error while deleting account.");
      setDeletingAccount(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. Profile & Language */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <CardTitle>Account Profile</CardTitle>
          </div>
          <CardDescription>
            Signed in as <strong>{initialProfile.email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <Label htmlFor="settings-name">Display name</Label>
              <Input
                id="settings-name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={savingProfile}
              />
            </div>

            <div>
              <Label htmlFor="settings-lang">Default explanation language</Label>
              <select
                id="settings-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "ur")}
                disabled={savingProfile}
                className="flex h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                <option value="en">English</option>
                <option value="ur">Urdu (اردو)</option>
              </select>
            </div>

            {profileErr && (
              <p className="flex items-center gap-1.5 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                {profileErr}
              </p>
            )}
            {profileMsg && (
              <p className="flex items-center gap-1.5 text-sm text-emerald-700 font-medium">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {profileMsg}
              </p>
            )}

            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save Preferences"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 2. Family Person Profiles (SHOULD feature) */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <CardTitle>Person Profiles</CardTitle>
          </div>
          <CardDescription>
            Create separate profiles (for example, Mother or Father) so trend
            charts track each family member separately and never mix values.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {persons.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm"
              >
                <span className="font-medium text-slate-800">{p.label}</span>
                {p.isDefault ? (
                  <Badge variant="default">Primary</Badge>
                ) : (
                  <button
                    type="button"
                    aria-label={`Remove ${p.label}`}
                    onClick={() => handleRemovePerson(p.id)}
                    className="text-slate-400 hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleAddPerson} className="flex gap-2">
            <Input
              placeholder="Add profile (e.g. Mother, Father)"
              maxLength={50}
              value={newPersonLabel}
              onChange={(e) => setNewPersonLabel(e.target.value)}
              disabled={addingPerson}
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={addingPerson || !newPersonLabel.trim()}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </form>

          {personErr && (
            <p className="text-sm text-rose-700">{personErr}</p>
          )}
        </CardContent>
      </Card>

      {/* 3. Change Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <CardTitle>Change Password</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <Label htmlFor="current-pw">Current password</Label>
              <Input
                id="current-pw"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={savingPassword}
              />
            </div>
            <div>
              <Label htmlFor="new-pw">New password (minimum 8 characters)</Label>
              <Input
                id="new-pw"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={savingPassword}
              />
            </div>

            {passwordErr && (
              <p className="text-sm text-rose-700">{passwordErr}</p>
            )}
            {passwordMsg && (
              <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {passwordMsg}
              </p>
            )}

            <Button type="submit" variant="outline" disabled={savingPassword}>
              {savingPassword ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 4. Danger Zone: Delete Account & All Data */}
      <Card className="border-rose-200">
        <CardHeader>
          <div className="flex items-center gap-2 text-rose-800">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <CardTitle className="text-rose-900">Delete Account &amp; All Data</CardTitle>
          </div>
          <CardDescription>
            Permanently erases your account, all person profiles, saved lab
            reports, test values, feedback, and usage records. This cannot be
            undone. See our{" "}
            <Link href="/privacy" className="text-teal-700 underline">
              Privacy Policy
            </Link>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="confirm-delete">
              Type <strong>DELETE</strong> to confirm permanent deletion
            </Label>
            <Input
              id="confirm-delete"
              placeholder="DELETE"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              disabled={deletingAccount}
            />
          </div>

          {deleteErr && <p className="text-sm text-rose-700">{deleteErr}</p>}

          <Button
            type="button"
            variant="destructive"
            disabled={deleteConfirmText !== "DELETE" || deletingAccount}
            onClick={handleDeleteAccount}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {deletingAccount
              ? "Deleting all data..."
              : "Permanently Delete Account"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
