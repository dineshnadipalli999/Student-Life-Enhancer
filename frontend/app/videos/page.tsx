"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { API_ORIGIN, apiFetch } from "@/services/api";

type Video = { id: string; title: string; description?: string | null; subject?: string | null; topic?: string | null; url: string; progress?: { completed: boolean }[] };
function source(url: string) { return url.startsWith("/") ? `${API_ORIGIN}${url}` : url; }
function isNativeVideo(url: string) { return url.startsWith("/") || /\.(mp4|webm|ogg)(\?.*)?$/i.test(url); }
function embedUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (parsed.hostname === "youtu.be") return `https://www.youtube.com/embed${parsed.pathname}`;
    if (parsed.hostname.includes("vimeo.com")) return `https://player.vimeo.com/video${parsed.pathname}`;
  } catch { return url; }
  return url;
}

function VideoPlayer({ video }: { video: Video }) {
  const ref = useRef<HTMLVideoElement>(null);
  const url = source(video.url);
  const [failed, setFailed] = useState(false);
  return <div className="relative aspect-video overflow-hidden rounded-t-2xl bg-slate-950">{failed ? <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white">This video could not be loaded. The source may be unavailable or unsupported.</div> : isNativeVideo(video.url) ? <video ref={ref} src={url} className="h-full w-full" controls preload="metadata" playsInline onError={() => setFailed(true)} /> : <iframe src={embedUrl(url)} title={video.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen onError={() => setFailed(true)} />}{isNativeVideo(video.url) && !failed && <button onClick={() => void ref.current?.requestFullscreen()} className="absolute bottom-3 right-3 rounded-lg bg-black/70 px-3 py-2 text-xs font-bold text-white">Fullscreen</button>}</div>;
}

export default function VideosPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [subject, setSubject] = useState("");
  const load = useCallback(async () => { setVideos(await apiFetch<Video[]>(`/api/videos${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`)); }, [subject]);
  useEffect(() => { const timer = window.setTimeout(() => { void load(); }, 0); return () => window.clearTimeout(timer); }, [load]);
  async function complete(id: string) { await apiFetch(`/api/videos/${id}/progress`, { method: "PATCH", body: JSON.stringify({ completed: true }) }); await load(); }
  return <main className="mx-auto max-w-6xl space-y-7 p-5 md:p-7"><PageHeader title="Educational Video Library" description="Watch lessons with in-page playback, volume, seeking, and fullscreen controls." /><div className="flex gap-2"><input value={subject} onChange={event => setSubject(event.target.value)} placeholder="Filter by subject" className="w-full rounded-xl border bg-transparent px-4 py-3" /><button onClick={() => void load()} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">Filter</button></div><div className="grid gap-6 md:grid-cols-2">{videos.length ? videos.map(video => <article key={video.id} className="card overflow-hidden"><VideoPlayer video={video} /><div className="p-5"><div className="flex justify-between gap-3"><h2 className="font-bold">{video.title}</h2><span className="text-xs muted">{video.subject || "General"}</span></div><p className="mt-2 text-sm muted">{video.description || "No description provided."}</p><button onClick={() => void complete(video.id)} className="mt-4 rounded-xl border px-4 py-2 text-sm font-bold">{video.progress?.[0]?.completed ? "Completed" : "Mark completed"}</button></div></article>) : <div className="card p-8 text-sm muted">No published videos are available yet.</div>}</div></main>;
}
