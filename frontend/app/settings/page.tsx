"use client";

import { useEffect, useState } from "react";
import { Check, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { apiFetch, ApiError } from "@/lib/api";
import type { TaskPriority, WorkspacePreferences } from "@/types/workspace";

const DEFAULT_PREFS: WorkspacePreferences = {
  theme: "system",
  compact_mode: false,
  default_task_priority: "medium",
  daily_digest_enabled: true,
};

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<WorkspacePreferences>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadPreferences() {
      try {
        const data = await apiFetch<WorkspacePreferences>("/api/preferences");
        if (!cancelled) {
          setPrefs(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError && err.status === 401
              ? "Please sign in at /auth to load and save your preferences."
              : "Could not load preferences from backend. Showing defaults."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadPreferences();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);

    try {
      const updated = await apiFetch<WorkspacePreferences>("/api/preferences", {
        method: "PATCH",
        body: JSON.stringify(prefs),
      });
      setPrefs(updated);
      setSaved(true);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save preferences."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-2">
        <Settings className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-bold tracking-tight">
          Workspace Settings
        </h1>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          {error}
        </p>
      )}

      {saved && (
        <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200 flex items-center gap-2">
          <Check className="h-4 w-4" /> Preferences saved to backend.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-slate-500">Loading preferences...</p>
          ) : (
            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="pref-theme"
                    className="text-sm font-medium text-slate-700"
                  >
                    Theme
                  </label>
                  <select
                    id="pref-theme"
                    value={prefs.theme}
                    onChange={(e) =>
                      setPrefs((prev) => ({
                        ...prev,
                        theme: e.target.value as WorkspacePreferences["theme"],
                      }))
                    }
                    className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pref-priority"
                    className="text-sm font-medium text-slate-700"
                  >
                    Default Task Priority
                  </label>
                  <select
                    id="pref-priority"
                    value={prefs.default_task_priority}
                    onChange={(e) =>
                      setPrefs((prev) => ({
                        ...prev,
                        default_task_priority: e.target.value as TaskPriority,
                      }))
                    }
                    className="h-8 w-full rounded-lg border border-input bg-white px-2.5 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Checkbox
                    checked={prefs.compact_mode}
                    onCheckedChange={(checked) =>
                      setPrefs((prev) => ({
                        ...prev,
                        compact_mode: Boolean(checked),
                      }))
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Compact Mode
                    </p>
                    <p className="text-xs text-slate-500">
                      Reduce card spacing across dashboard and list views.
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <Checkbox
                    checked={prefs.daily_digest_enabled}
                    onCheckedChange={(checked) =>
                      setPrefs((prev) => ({
                        ...prev,
                        daily_digest_enabled: Boolean(checked),
                      }))
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Daily Digest
                    </p>
                    <p className="text-xs text-slate-500">
                      Receive a daily summary of open tasks and upcoming events.
                    </p>
                  </div>
                </label>
              </div>

              <div className="pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Preferences"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
