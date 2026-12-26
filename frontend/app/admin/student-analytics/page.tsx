"use client";

import { useEffect, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { apiFetch } from "@/services/api";

type StudentAnalytics = { id: string; name: string; email: string; percentage: number | null; status: string; assessments: number; recent: { subject: string; topic?: string | null; kind: string; score: number; maxScore: number }[] };

export default function StudentAnalyticsPage() {
  const [students, setStudents] = useState<StudentAnalytics[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { apiFetch<StudentAnalytics[]>("/api/admin/student-analytics").then(setStudents).catch(errorValue => setError(errorValue instanceof Error ? errorValue.message : "Unable to load analytics")); }, []);
  const visible = students.filter(student => `${student.name} ${student.email}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="mx-auto max-w-7xl space-y-7 p-5 md:p-7"><PageHeader title="Student Analytics" description="Review student performance, assessment volume, and current academic status." /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search students" className="w-full rounded-xl border bg-transparent px-4 py-3" />{error && <p className="text-sm text-rose-700">{error}</p>}<div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{visible.map(student => <article key={student.id} className="card p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="font-bold">{student.name}</h2><p className="text-xs muted">{student.email}</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{student.status}</span></div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs muted">Average</p><p className="mt-1 text-2xl font-black">{student.percentage === null ? "—" : `${student.percentage}%`}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs muted">Assessments</p><p className="mt-1 text-2xl font-black">{student.assessments}</p></div></div><div className="mt-4 space-y-2">{student.recent.map((record, index) => <div key={`${record.subject}-${record.kind}-${index}`} className="flex justify-between text-sm"><span>{record.kind} · {record.topic || record.subject}</span><b>{record.score}/{record.maxScore}</b></div>)}</div></article>)}</div>{!visible.length && <div className="card p-8 text-sm muted">No students match your search.</div>}</main>;
}
