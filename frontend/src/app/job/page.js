"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowLeft, MapPin, Briefcase, Clock, Wifi, ExternalLink, Loader2, Calendar } from "lucide-react";
import { createApiClient } from "@/lib/api";

const CONTRACT_LABELS = { permanent: "CDI", internship: "Stage", freelance: "Freelance", temporary: "CDD" };
const REMOTE_LABELS = { full_remote: "Full Remote", hybrid: "Hybride", on_site: "Présentiel" };

export default function JobPage() {
  const router = useRouter();
  const { getToken } = useAuth();
  const [job, setJob] = useState(null);
  const [fullDescription, setFullDescription] = useState(null);
  const [loadingDesc, setLoadingDesc] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem("selectedJob");
    if (!stored) { router.push("/"); return; }
    const parsed = JSON.parse(stored);
    setJob(parsed);

    // Fetch description complète depuis WLV via le backend
    const fetchDetail = async () => {
      try {
        const api = createApiClient(getToken);
        const { data } = await api.get("/offers/detail", {
          params: { job_id: parsed.rawId },
        });
        const desc = data?.description ?? null;
        setFullDescription(desc);
      } catch {
        setFullDescription(null);
      } finally {
        setLoadingDesc(false);
      }
    };
    fetchDetail();
  }, []);

  if (!job) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">

      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 text-[10px] font-black text-slate-700 hover:text-blue-600 transition-all uppercase tracking-widest">
            <ArrowLeft size={16} /> Retour
          </Link>
          <span className="text-slate-200">|</span>
          <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest truncate">{job.title}</span>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-8">

        {/* Titre + entreprise */}
        <div className="bg-white rounded-[2rem] border border-slate-200 p-10 shadow-sm">
          <div className="flex justify-between items-start gap-6 flex-wrap">
            <div>
              <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tight">{job.title}</h1>
              <p className="text-blue-600 font-bold text-lg mt-2 uppercase italic">{job.company}</p>
            </div>
            <div className="bg-green-50 text-green-700 text-sm font-black px-5 py-2 rounded-full border border-green-100 italic shrink-0">
              MATCH: {job.score}%
            </div>
          </div>

          {/* Infos rapides */}
          <div className="flex flex-wrap gap-6 mt-8">
            {job.location && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <MapPin size={16} className="text-slate-400" /> {job.location}
              </div>
            )}
            {job.salary && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <Briefcase size={16} className="text-slate-400" /> {job.salary}
              </div>
            )}
            {job.experience != null && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <Clock size={16} className="text-slate-400" />
                {job.experience > 0 ? `${job.experience} ans d'expérience` : "Débutant accepté"}
              </div>
            )}
            {job.postedAt && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <Calendar size={16} className="text-slate-400" /> Publié le {new Date(job.postedAt).toLocaleDateString()}
              </div>
            )}
            {job.remote && (
              <div className="flex items-center gap-2 text-sm text-blue-600 font-bold">
                <Wifi size={16} /> {REMOTE_LABELS[job.remote] ?? job.remote}
              </div>
            )}
            {job.contractType && (
              <span className="text-xs font-black bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg uppercase tracking-wide">
                {CONTRACT_LABELS[job.contractType] ?? job.contractType}
              </span>
            )}
          </div>
        </div>

        {/* Compétences */}
        {job.fullTags?.length > 0 && (
          <div className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm">
            <h2 className="text-[10px] font-black text-slate-700 uppercase tracking-widest mb-5">Compétences recherchées</h2>
            <div className="flex flex-wrap gap-2">
              {job.fullTags.map((tag, i) => (
                <span key={`${tag}-${i}`} className="text-xs font-black bg-slate-100 text-slate-700 px-4 py-2 rounded-xl uppercase tracking-wide">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm">
          <h2 className="text-[10px] font-black text-slate-700 uppercase tracking-widest mb-5">Description du poste</h2>
          {loadingDesc ? (
            <div className="flex items-center gap-2 text-slate-400 text-sm font-bold uppercase tracking-widest">
              <Loader2 size={16} className="animate-spin" /> Chargement...
            </div>
          ) : (
            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {fullDescription ?? job.fullDescription ?? "Description non disponible."}
            </p>
          )}
        </div>

        {/* Bouton postuler */}
        <a
          href={job.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-sm uppercase tracking-widest py-5 rounded-2xl transition-all shadow-xl shadow-blue-500/20"
        >
          <ExternalLink size={18} /> Postuler sur WeLoveDevs
        </a>
      </main>
    </div>
  );
}
