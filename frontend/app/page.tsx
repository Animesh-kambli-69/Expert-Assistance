"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  CheckCircle2,
  CalendarClock,
  FileText,
  Sparkles,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api";
import type { CalendarEvent, Note, Task } from "@/types/workspace";

function formatShortDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatEventStart(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [fetchedAt, setFetchedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      apiFetch<Task[]>("/api/tasks"),
      apiFetch<Note[]>("/api/notes"),
      apiFetch<CalendarEvent[]>("/api/events"),
    ]).then(([tRes, nRes, eRes]) => {
      if (tRes.status === "fulfilled") setTasks(tRes.value);
      if (nRes.status === "fulfilled") setNotes(nRes.value);
      if (eRes.status === "fulfilled") setEvents(eRes.value);
      setFetchedAt(Date.now());
      setLoading(false);
    });
  }, []);

  const pendingTasks = tasks.filter((t) => t.status !== "done");

  const recentNotes = [...notes]
    .sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
    .slice(0, 3);

  const upcomingEvents = [...events]
    .filter((e) =>
      fetchedAt === null ? true : new Date(e.starts_at).getTime() >= fetchedAt
    )
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
    );
  const nextEvents = upcomingEvents.slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome to Expert Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Today&apos;s overview: {pendingTasks.length} open tasks ·{" "}
            {upcomingEvents.length} upcoming events · {notes.length} notes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" nativeButton={false} render={<Link href="/tasks" />}>
            <Plus className="h-4 w-4 mr-1" /> New Task
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/chat" />}
          >
            <Sparkles className="h-4 w-4 mr-1" /> Ask AI
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : pendingTasks.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Synced from FastAPI + MongoDB
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Upcoming Events
            </CardTitle>
            <CalendarClock className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : upcomingEvents.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Deadlines &amp; sessions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Notes</CardTitle>
            <FileText className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "—" : notes.length}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Ready for Day 2 RAG indexing
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Preview Lists: Recent Notes & Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">
              Recent Notes
            </CardTitle>
            <Link
              href="/notes"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-500 py-4">Loading notes...</p>
            ) : recentNotes.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center">
                <FileText className="h-6 w-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  No notes yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Capture meeting notes or ideas to see your 3 most recent ones
                  here.
                </p>
                <Link
                  href="/notes"
                  className="inline-block mt-3 text-xs font-medium text-blue-600 hover:underline"
                >
                  Create your first note →
                </Link>
              </div>
            ) : (
              <ul className="divide-y">
                {recentNotes.map((note) => (
                  <li key={note.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {note.title}
                      </p>
                      <span className="text-xs text-slate-500 shrink-0">
                        {formatShortDate(note.updated_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                      {note.content}
                    </p>
                    {note.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {note.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold">
              Upcoming Events
            </CardTitle>
            <Link
              href="/events"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-slate-500 py-4">Loading events...</p>
            ) : nextEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center">
                <CalendarClock className="h-6 w-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  No upcoming events
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Schedule deadlines or sessions to see the next 3 coming up.
                </p>
                <Link
                  href="/events"
                  className="inline-block mt-3 text-xs font-medium text-blue-600 hover:underline"
                >
                  Schedule an event →
                </Link>
              </div>
            ) : (
              <ul className="divide-y">
                {nextEvents.map((event) => (
                  <li key={event.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {event.title}
                      </p>
                      <span className="text-xs font-medium text-emerald-700 shrink-0">
                        {formatEventStart(event.starts_at)}
                      </span>
                    </div>
                    {event.location && (
                      <p className="inline-flex items-center gap-1 text-xs text-slate-500 mt-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
