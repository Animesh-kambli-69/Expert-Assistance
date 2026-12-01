"use client";

import { useEffect, useState } from "react";
import { Pencil, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { apiFetch, ApiError } from "@/lib/api";
import type { Note } from "@/types/workspace";

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadNotes() {
      try {
        const data = await apiFetch<Note[]>("/api/notes");
        if (!cancelled) {
          setNotes(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError && err.status === 401
              ? "Please sign in at /auth to manage your notes."
              : "Could not load notes from backend."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadNotes();
    return () => {
      cancelled = true;
    };
  }, []);

  function startEdit(note: Note) {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setTagsInput(note.tags.join(", "));
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setTagsInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);

    const payload = {
      title: title.trim(),
      content: content.trim(),
      tags: parseTags(tagsInput),
    };

    try {
      if (editingId) {
        const updated = await apiFetch<Note>(`/api/notes/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setNotes((prev) =>
          prev.map((n) => (n.id === editingId ? updated : n))
        );
      } else {
        const created = await apiFetch<Note>("/api/notes", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotes((prev) => [created, ...prev]);
      }
      resetForm();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteNote(id: string) {
    try {
      await apiFetch<void>(`/api/notes/${id}`, { method: "DELETE" });
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (editingId === id) resetForm();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete note.");
    }
  }

  const query = search.trim().toLowerCase();
  const filteredNotes = query
    ? notes.filter(
        (note) =>
          note.title.toLowerCase().includes(query) ||
          note.content.toLowerCase().includes(query) ||
          note.tags.some((tag) => tag.toLowerCase().includes(query))
      )
    : notes;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
        <div className="relative sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, text, or tags..."
            className="pl-8 bg-white"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
          {error}
        </p>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            {editingId ? "Edit Note" : "Create a Note"}
          </CardTitle>
          {editingId && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetForm}
            >
              <X className="h-4 w-4 mr-1" /> Cancel
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title (e.g. FastAPI Auth Architecture)"
              required
            />
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write plain text or markdown notes..."
              rows={4}
              required
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Tags (comma-separated, e.g. workshop, backend, mongodb)"
                className="flex-1"
              />
              <Button type="submit" disabled={submitting}>
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Save Note"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-sm text-slate-500">Loading notes...</p>
      ) : filteredNotes.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-slate-500">
            {notes.length === 0
              ? "No notes yet. Create your first note above once FastAPI is running."
              : `No notes matching "${search}".`}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotes.map((note) => (
            <Card key={note.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <CardTitle className="text-base font-semibold">
                  {note.title}
                </CardTitle>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => startEdit(note)}
                    aria-label={`Edit ${note.title}`}
                  >
                    <Pencil className="h-4 w-4 text-slate-600" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => deleteNote(note.id)}
                    aria-label={`Delete ${note.title}`}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-slate-600 whitespace-pre-wrap line-clamp-4">
                  {note.content}
                </p>
                {note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {note.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
