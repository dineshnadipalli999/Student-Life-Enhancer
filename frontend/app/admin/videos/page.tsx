"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { apiFetch } from "@/services/api";

type Video = { id: string; title: string; subject?: string | null; url: string; published: boolean };
export default function AdminVideosPage() {
  const [items, setItems] = useState<Video[]>([]);
  const [form, setForm] = useState({ title: "", description: "", subject: "", topic: "", url: "", published: false });
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => setItems(await apiFetch<Video[]>("/api/videos/admin")), []);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.url.trim() && !file) { setMessage("Add a video URL or choose a video file."); return; }
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => { if (key !== "url" || String(value).trim()) body.append(key, String(value)); });
      if (file) body.append("file", file);
      await apiFetch("/api/videos/admin", { method: "POST", body });
      setForm({ title: "", description: "", subject: "", topic: "", url: "", published: false }); setFile(null); setMessage("Video saved."); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save video"); }
  }
  async function remove(id: string) { await apiFetch(`/api/videos/admin/${id}`, { method: "DELETE" }); await load(); }
  return <main className="mx-auto max-w-7xl space-y-7 p-5 md:p-7"><PageHeader title="Video Library Management" description="Upload files or add hosted URLs. Students can watch published videos without leaving the library." /><form onSubmit={submit} className="card space-y-5 p-6"><div className="grid gap-4 md:grid-cols-2"><label><span className="text-sm font-semibold">Video title *</span><input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2" /></label><label><span className="text-sm font-semibold">Hosted video URL <span className="muted">(optional)</span></span><input type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="YouTube, Vimeo, or direct MP4 URL" className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2" /></label><label><span className="text-sm font-semibold">Upload video file <span className="muted">(optional)</span></span><input type="file" accept="video/*" onChange={e => setFile(e.target.files?.[0] || null)} className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2 text-sm" /><span className="mt-1 block text-xs muted">Maximum 200 MB. Provide either a file or URL.</span></label><label><span className="text-sm font-semibold">Subject</span><input value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2" /></label><label><span className="text-sm font-semibold">Topic</span><input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2" /></label></div><textarea placeholder="Description (optional)" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="min-h-24 w-full rounded-xl border bg-transparent px-3 py-2" /><div className="flex items-center justify-between"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={e => setForm({ ...form, published: e.target.checked })} /> Publish for students</label><button className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white">Save video</button></div>{message && <p className="text-sm font-semibold text-indigo-700">{message}</p>}</form><div className="card divide-y">{items.map(item => <div key={item.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-bold">{item.title}</p><p className="text-xs muted">{item.subject || "General"} · {item.published ? "Published" : "Draft"} · {item.url.startsWith("/uploads") ? "Uploaded file" : "Hosted URL"}</p></div><button onClick={() => void remove(item.id)} className="text-sm font-semibold text-rose-600">Delete</button></div>)}</div></main>;
}
