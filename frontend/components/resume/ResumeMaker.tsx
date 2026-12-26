"use client";

import { useCallback, useEffect, useState } from "react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { apiFetch } from "@/services/api";

type ResumeData = {
  fullName?: string; email?: string; phone?: string; location?: string; headline?: string;
  summary?: string; skills?: string; education?: string; experience?: string; projects?: string;
  certifications?: string; achievements?: string; coursework?: string; leadership?: string;
  volunteering?: string; languages?: string; links?: string;
};
type Resume = { id: string; name: string; template: string; targetRole: string; data: ResumeData | null };
const emptyData: ResumeData = {};
const fields: Array<{ key: keyof ResumeData; label: string; help: string }> = [
  { key: "fullName", label: "Full name", help: "Your professional name" },
  { key: "email", label: "Email", help: "name@example.com" },
  { key: "phone", label: "Phone", help: "+1 555 000 0000" },
  { key: "location", label: "Location", help: "City, Country" },
  { key: "headline", label: "Professional headline", help: "Frontend Developer | Computer Science Student" },
  { key: "summary", label: "Professional summary", help: "2-4 lines describing your value and goals" },
  { key: "skills", label: "Technical skills", help: "JavaScript, React, Python (one per line or comma separated)" },
  { key: "education", label: "Education", help: "Degree, institution, dates, GPA or relevant details" },
  { key: "experience", label: "Experience / internships", help: "Role, organization, dates, and measurable outcomes" },
  { key: "projects", label: "Projects", help: "Project name, technologies, and impact" },
  { key: "certifications", label: "Certifications", help: "Certification, issuer, and year" },
  { key: "achievements", label: "Achievements", help: "Awards, competitions, scholarships, or measurable wins" },
  { key: "coursework", label: "Relevant coursework", help: "Data Structures, Databases, Machine Learning" },
  { key: "leadership", label: "Leadership", help: "Clubs, positions of responsibility, or community leadership" },
  { key: "volunteering", label: "Volunteering and activities", help: "Volunteering, extracurriculars, and interests" },
  { key: "languages", label: "Languages", help: "English (fluent), Hindi (native)" },
  { key: "links", label: "Professional links", help: "GitHub, LinkedIn, portfolio URLs" },
];

export default function ResumeMaker() {
  const { user } = useCurrentUser();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [current, setCurrent] = useState<Resume | null>(null);
  const [status, setStatus] = useState("");
  const load = useCallback(async () => { if (user) setResumes(await apiFetch<Resume[]>(`/api/resume/${user.id}`)); }, [user]);
  useEffect(() => { if (!user) return; const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [user, load]);
  function start(resume?: Resume) { setCurrent(resume || { id: "", name: "My Resume", template: "ats", targetRole: "", data: emptyData }); setStatus(""); }
  async function save() {
    if (!user || !current) return;
    try {
      const payload = { name: current.name.trim(), template: current.template, targetRole: current.targetRole.trim(), data: current.data || emptyData };
      const saved = current.id ? await apiFetch<Resume>(`/api/resume/${user.id}/${current.id}`, { method: "PATCH", body: JSON.stringify(payload) }) : await apiFetch<Resume>(`/api/resume/${user.id}`, { method: "POST", body: JSON.stringify(payload) });
      setCurrent(saved); setStatus("Resume saved."); await load();
    } catch (error) { setStatus(error instanceof Error ? error.message : "Unable to save resume"); }
  }
  async function remove(id: string) { if (!user) return; try { await apiFetch(`/api/resume/${user.id}/${id}`, { method: "DELETE" }); if (current?.id === id) setCurrent(null); await load(); } catch (error) { setStatus(error instanceof Error ? error.message : "Unable to delete resume"); } }
  async function copy(id: string) { if (!user) return; try { const copied = await apiFetch<Resume>(`/api/resume/${user.id}/${id}/copy`, { method: "POST" }); setCurrent(copied); await load(); setStatus("Resume copied."); } catch (error) { setStatus(error instanceof Error ? error.message : "Unable to copy resume"); } }
  const data = current?.data || emptyData;
  const section = (key: keyof ResumeData, label: string) => data[key] ? <section key={key} className="mt-5"><h2 className="border-b-2 border-indigo-600 pb-1 text-xs font-bold uppercase tracking-[0.18em] text-indigo-700">{label}</h2><p className="mt-2 whitespace-pre-wrap text-[11px] leading-relaxed">{data[key]}</p></section> : null;
  return <section className="space-y-6">
    <div className="flex items-center justify-between print:hidden"><div><h2 className="text-2xl font-black">Resume Maker</h2><p className="mt-1 text-sm muted">Build polished, ATS-friendly versions for internships and placements.</p></div><button onClick={() => start()} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">New resume</button></div>
    <div className="grid gap-3 md:grid-cols-3 print:hidden">{resumes.map(resume => <div key={resume.id} className="card flex items-center justify-between gap-3 p-4"><button onClick={() => start(resume)} className="min-w-0 text-left"><p className="truncate font-bold">{resume.name}</p><p className="text-xs muted">{resume.template} · {resume.targetRole || "No target role"}</p></button><div className="flex gap-2"><button onClick={() => void copy(resume.id)} className="text-xs font-semibold text-indigo-600">Copy</button><button onClick={() => void remove(resume.id)} className="text-xs font-semibold text-rose-600">Delete</button></div></div>)}</div>
    {current && <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="card space-y-4 p-5 print:hidden"><div><p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Resume setup</p><p className="mt-1 text-sm muted">Fill only the sections relevant to you. Empty sections stay hidden.</p></div><div className="grid gap-3 sm:grid-cols-2"><input value={current.name} onChange={event => setCurrent({ ...current, name: event.target.value })} placeholder="Version name" className="rounded-xl border bg-transparent px-3 py-2" /><input value={current.targetRole} onChange={event => setCurrent({ ...current, targetRole: event.target.value })} placeholder="Target role" className="rounded-xl border bg-transparent px-3 py-2" /></div><select value={current.template} onChange={event => setCurrent({ ...current, template: event.target.value })} className="w-full rounded-xl border bg-transparent px-3 py-2"><option value="ats">ATS Classic</option><option value="modern">Modern Professional</option><option value="technical">Technical Focus</option></select><div className="grid gap-3 sm:grid-cols-2">{fields.map(field => <label key={field.key} className={["summary", "skills", "education", "experience", "projects", "certifications", "achievements", "coursework", "leadership", "volunteering", "links"].includes(field.key) ? "sm:col-span-2" : ""}><span className="text-sm font-semibold">{field.label}</span><textarea value={data[field.key] || ""} onChange={event => setCurrent({ ...current, data: { ...data, [field.key]: event.target.value } })} placeholder={field.help} className="mt-1 min-h-12 w-full rounded-xl border bg-transparent px-3 py-2 text-sm" /></label>)}</div><div className="flex flex-wrap gap-2"><button onClick={() => void save()} className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white">Save draft</button><button type="button" onClick={() => window.print()} className="rounded-xl border px-4 py-3 text-sm font-bold">Download designed PDF</button></div>{status && <p className="text-sm font-semibold text-indigo-700">{status}</p>}</div>
      <article id="resume-print" className={`resume-template-${current.template} min-h-[800px] bg-white p-8 text-slate-900 shadow-xl print:shadow-none`}><header className="border-b-2 border-indigo-600 pb-4"><h1 className="text-3xl font-black">{data.fullName || current.name}</h1><p className="mt-1 text-sm font-semibold text-indigo-700">{data.headline || current.targetRole}</p><p className="mt-2 text-xs text-slate-600">{[data.email, data.phone, data.location].filter(Boolean).join("  ·  ")}</p><p className="mt-1 text-xs text-indigo-700">{data.links}</p></header>{section("summary", "Professional Summary")}{section("skills", "Technical Skills")}{section("experience", "Experience")}{section("projects", "Projects")}{section("education", "Education")}{section("certifications", "Certifications")}{section("achievements", "Achievements")}{section("coursework", "Relevant Coursework")}{section("leadership", "Leadership")}{section("volunteering", "Activities & Volunteering")}{section("languages", "Languages")}</article>
    </div>}
  </section>;
}
