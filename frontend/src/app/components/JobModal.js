"use client";
import { X, MapPin, Briefcase, Clock, Wifi, ExternalLink } from "lucide-react";

const CONTRACT_LABELS = { permanent: "CDI", internship: "Stage", freelance: "Freelance", temporary: "CDD" };
const REMOTE_LABELS = { full_remote: "Full Remote", hybrid: "Hybride", on_site: "Présentiel" };

export default function JobModal({ job, onClose }) {
  if (!job) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[2rem] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-100 px-8 py-6 rounded-t-[2rem] flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight">{job.title}</h2>
            <p className="text-blue-600 font-bold text-sm mt-1 uppercase italic">{job.company}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 transition-colors ml-4 shrink-0">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="px-8 py-6 space-y-6">

          {/* Score + Tags */}
          <div className="flex flex-wrap gap-2 items-center">
            <span className="bg-green-50 text-green-700 text-[10px] font-black px-4 py-1.5 rounded-full border border-green-100 italic">
              MATCH: {job.score}%
            </span>
            {job.contractType && (
              <span className="bg-slate-100 text-slate-600 text-[10px] font-black px-3 py-1.5 rounded-lg uppercase tracking-wide">
                {CONTRACT_LABELS[job.contractType] ?? job.contractType}
              </span>
            )}
            {job.remote && (
              <span className="bg-blue-50 text-blue-600 text-[10px] font-black px-3 py-1.5 rounded-lg uppercase tracking-wide flex items-center gap-1">
                <Wifi size={10} /> {REMOTE_LABELS[job.remote] ?? job.remote}
              </span>
            )}
          </div>

          {/* Infos */}
          <div className="grid grid-cols-2 gap-4">
            {job.location && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <MapPin size={16} className="text-slate-400 shrink-0" />
                {job.location}
              </div>
            )}
            {job.salary && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <Briefcase size={16} className="text-slate-400 shrink-0" />
                {job.salary}
              </div>
            )}
            {job.experience != null && (
              <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <Clock size={16} className="text-slate-400 shrink-0" />
                {job.experience > 0 ? `${job.experience} ans d'expérience` : "Débutant accepté"}
              </div>
            )}
          </div>

          {/* Skills */}
          {job.tags.length > 0 && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Compétences</p>
              <div className="flex flex-wrap gap-2">
                {job.tags.map((tag, i) => (
                  <span key={`${tag}-${i}`} className="text-[10px] font-black bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg uppercase tracking-wide">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          {job.fullDescription && (
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Description</p>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{job.fullDescription}</p>
            </div>
          )}
        </div>

        {/* Footer — bouton postuler */}
        <div className="sticky bottom-0 bg-white border-t border-slate-100 px-8 py-5 rounded-b-[2rem]">
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest py-4 rounded-xl transition-all shadow-lg shadow-blue-500/20"
          >
            <ExternalLink size={14} /> Postuler sur WeLoveDevs
          </a>
        </div>
      </div>
    </div>
  );
}
