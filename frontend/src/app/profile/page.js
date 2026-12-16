"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowLeft, X, Plus, Zap, Save, Trash2 } from "lucide-react";
import { useProfile } from "../hooks/useProfile";

const SUGGESTED_SKILLS = [
  "React", "Vue.js", "Angular", "Next.js",
  "Node.js", "Python", "Django", "FastAPI",
  "TypeScript", "JavaScript", "Java", "Go",
  "Docker", "Kubernetes", "AWS", "PostgreSQL",
  "MongoDB", "GraphQL", "REST API", "DevOps",
];

export default function ProfilePage() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { profile, saveProfile, clearProfile, loaded } = useProfile();

  const [title, setTitle] = useState("");
  const [skills, setSkills] = useState([]);
  const [input, setInput] = useState("");
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (loaded && profile) {
      setTitle(profile.title ?? "");
      setSkills(profile.skills ?? []);
    }
  }, [loaded]);

  useEffect(() => {
    if (isLoaded && !isSignedIn) router.push("/");
  }, [isLoaded, isSignedIn]);

  function addSkill(skill) {
    const clean = skill.trim();
    if (clean && !skills.includes(clean)) {
      setSkills((prev) => [...prev, clean]);
    }
    setInput("");
  }

  function handleInputKeyDown(e) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill(input);
    }
    if (e.key === "Backspace" && !input && skills.length > 0) {
      setSkills((prev) => prev.slice(0, -1));
    }
  }

  function removeSkill(skill) {
    setSkills((prev) => prev.filter((s) => s !== skill));
  }

  function handleSave() {
    if (!title.trim() || skills.length === 0) return;
    saveProfile({ title: title.trim(), skills });
    setSaved(true);
    setTimeout(() => router.push("/"), 1000);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">

      {/* Header */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-black text-blue-600 tracking-tighter uppercase italic flex items-center gap-2">
            <Zap size={20} fill="currentColor" /> JOB_AGGREGATOR
          </Link>
          <Link href="/" className="flex items-center gap-2 text-[10px] font-black text-slate-600 hover:text-blue-600 transition-all uppercase tracking-widest">
            <ArrowLeft size={14} /> Retour
          </Link>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-6 py-16 space-y-8">

        {/* Titre */}
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-slate-900">Mon_Profil</h1>
          <p className="text-slate-600 text-xs font-bold uppercase tracking-widest mt-2">
            Tes compétences servent à calculer le score de compatibilité avec chaque offre
          </p>
        </div>

        {/* Poste recherché */}
        <div className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm space-y-4">
          <label className="block text-[10px] font-black text-slate-600 uppercase tracking-widest">
            Poste recherché
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ex: Développeur Fullstack, DevOps, Data Engineer..."
            aria-label="Poste recherché"
            className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
          />
        </div>

        {/* Compétences */}
        <div className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm space-y-5">
          <label className="block text-[10px] font-black text-slate-600 uppercase tracking-widest">
            Mes compétences
          </label>

          {/* Zone de tags */}
          <div className="min-h-[80px] flex flex-wrap gap-2 p-4 border border-slate-200 rounded-xl focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
            {skills.map((skill) => (
              <span key={skill} className="flex items-center gap-1.5 bg-blue-600 text-white text-[10px] font-black px-3 py-1.5 rounded-lg uppercase tracking-wide">
                {skill}
                <button
                  onClick={() => removeSkill(skill)}
                  aria-label={`Retirer la compétence ${skill}`}
                  className="hover:text-blue-200 transition-colors"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              onBlur={() => input.trim() && addSkill(input)}
              placeholder={skills.length === 0 ? "Tape une compétence et appuie sur Entrée..." : ""}
              aria-label="Ajouter une compétence"
              className="flex-1 min-w-[180px] text-sm font-bold outline-none bg-transparent"
            />
          </div>

          {/* Suggestions */}
          <div>
            <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-3">Suggestions</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SKILLS.filter((s) => !skills.includes(s)).map((s) => (
                <button
                  key={s}
                  onClick={() => addSkill(s)}
                  className="flex items-center gap-1 text-[10px] font-black bg-slate-100 text-slate-500 px-3 py-1.5 rounded-lg uppercase tracking-wide hover:bg-blue-50 hover:text-blue-600 transition-all"
                >
                  <Plus size={9} /> {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bouton save */}
        <button
          onClick={handleSave}
          disabled={!title.trim() || skills.length === 0}
          className="flex items-center justify-center gap-3 w-full py-5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-xl disabled:opacity-40 disabled:cursor-not-allowed bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20"
        >
          {saved
            ? "Profil sauvegardé ✓"
            : <><Save size={18} /> Sauvegarder_Profil</>}
        </button>

        {/* Suppression */}
        {profile && (
          !confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-600 hover:text-red-500 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-all"
            >
              <Trash2 size={14} /> Supprimer mon profil
            </button>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-4">
              <p className="text-sm font-bold text-red-700 text-center uppercase tracking-wide">
                Confirmer la suppression ?
              </p>
              <p className="text-xs text-red-500 text-center">Tes compétences et préférences seront effacées.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest border border-slate-200 text-slate-500 hover:border-slate-300 transition-all"
                >
                  Annuler
                </button>
                <button
                  onClick={() => { clearProfile(); router.push("/"); }}
                  className="flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-red-600 hover:bg-red-700 text-white transition-all"
                >
                  Supprimer
                </button>
              </div>
            </div>
          )
        )}

      </main>
    </div>
  );
}