"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/components";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cleanName, isPlaceholderName, isValidName } from "@/lib/names";

/**
 * Asks for a real name when the saved one is a placeholder such as "test".
 * Saving updates the account and tells the rest of the page via `profile-updated`.
 */
export function NameDialog({ open, onDone }: { open: boolean; onDone: (name: string | null) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = cleanName(name);
    if (!isValidName(value)) {
      setError("Use letters only, at least 2 characters.");
      return;
    }
    if (isPlaceholderName(value)) {
      setError("Please enter your real name as you'd like it shown.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Couldn't save your name. Please try again.");
        return;
      }
      window.dispatchEvent(new CustomEvent("profile-updated", { detail: { name: data.user.name } }));
      onDone(data.user.name);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => onDone(null)}
      size="sm"
      title="What's your name?"
      description="This is how your name appears on your dashboard and results."
    >
      <form onSubmit={save} className="space-y-4" noValidate>
        <Input
          id="profile-name"
          label="Full name"
          autoComplete="name"
          autoFocus
          placeholder="e.g. Priya Sharma"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={error || undefined}
          maxLength={80}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => onDone(null)}>
            Later
          </Button>
          <Button type="submit" loading={saving}>
            Save name
          </Button>
        </div>
      </form>
    </Modal>
  );
}
