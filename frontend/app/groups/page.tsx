"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/services/api";

type Group = { id: string; name: string; description?: string | null; subject?: string | null; category?: string | null; visibility: string; owner: { name: string }; _count: { memberships: number; resources: number } };

export default function GroupsPage() {
  const { user } = useCurrentUser();
  const [groups, setGroups] = useState<Group[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({ name: "", description: "", subject: "", category: "", objectives: "", visibility: "PUBLIC" });
  const load = useCallback(async () => { setGroups(await apiFetch<Group[]>(`/api/groups?search=${encodeURIComponent(search)}`)); }, [search]);
  useEffect(() => { if (!user) return; const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [user, load]);
  async function create(event: FormEvent) {
    event.preventDefault(); setStatus("");
    try { await apiFetch("/api/groups", { method: "POST", body: JSON.stringify(form) }); setForm({ name: "", description: "", subject: "", category: "", objectives: "", visibility: "PUBLIC" }); setStatus("Group created."); await load(); }
    catch (error) { setStatus(error instanceof Error ? error.message : "Unable to create group"); }
  }
  return <main className="mx-auto max-w-6xl space-y-7 p-5 md:p-7"><PageHeader title="Collaborative Learning Hub" description="Discover study groups and share learning resources with classmates." />
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]"><section className="space-y-4"><div className="flex gap-2"><input value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => { if (event.key === "Enter") void load(); }} placeholder="Search groups by name or subject" className="w-full rounded-xl border bg-transparent px-4 py-3" /><button onClick={() => void load()} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">Search</button></div>{groups.length ? groups.map(group => <article key={group.id} className="card p-5"><div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-bold">{group.name}</h2><p className="mt-1 text-sm muted">{group.description || "No description yet."}</p><p className="mt-3 text-xs muted">{group.subject || "General"} · {group._count.memberships} members · {group._count.resources} resources · Owner: {group.owner.name}</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{group.visibility.toLowerCase()}</span></div><Link href={`/groups/${group.id}`} className="mt-4 inline-block text-sm font-bold text-indigo-600">View group</Link></article>) : <div className="card p-8 text-sm muted">No discoverable groups yet. Create one to start collaborating.</div>}</section>
      <form onSubmit={create} className="card h-fit space-y-3 p-5"><h2 className="text-lg font-bold">Create a study group</h2>{(["name", "subject", "category", "description", "objectives"] as const).map(field => <div key={field}><label className="text-sm font-semibold capitalize">{field}</label><input required={field === "name"} value={form[field]} onChange={event => setForm({ ...form, [field]: event.target.value })} className="mt-1 w-full rounded-xl border bg-transparent px-3 py-2" /></div>)}<select value={form.visibility} onChange={event => setForm({ ...form, visibility: event.target.value })} className="w-full rounded-xl border bg-transparent px-3 py-2"><option value="PUBLIC">Public</option><option value="PRIVATE">Private</option></select><button className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white">Create group</button>{status && <p className="text-sm font-semibold text-indigo-700">{status}</p>}</form></div>
  </main>;
}
