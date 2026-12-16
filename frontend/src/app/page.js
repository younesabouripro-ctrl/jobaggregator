"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from "next/navigation";
import { UserButton, SignInButton, useUser } from "@clerk/nextjs";
import { useVoice } from "./hooks/useVoice";
import { useOffers } from "./hooks/useOffers";
import { useProfile } from "./hooks/useProfile";
import { Search, BarChart3, LayoutDashboard, LogIn, Zap, Loader2, UserCircle, X } from "lucide-react";
import JobCard from "./components/JobCard";
import { normalizeJob, matchExperience, computeStats } from "./utils/jobs";

const CONTRACT_LABELS = { permanent: "CDI", internship: "Stage", freelance: "Freelance", temporary: "CDD" };
const REMOTE_LABELS = { full_remote: "Full Remote", hybrid: "Hybride", on_site: "Présentiel" };
const EXPERIENCE_LEVELS = [["junior", "Junior"], ["confirme", "Confirmé"], ["senior", "Senior"]];

function StatBox({ label, value, suffix, small }) {
  return (
    <div>
      <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">{label}</p>
      <p className={`font-black text-slate-900 italic ${small ? "text-xl" : "text-3xl"}`}>
        {value}
        {suffix && <span className="text-xs text-slate-600 font-bold ml-1 not-italic">{suffix}</span>}
      </p>
    </div>
  );
}

function FilterPill({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`text-[10px] font-black px-4 py-2 rounded-xl uppercase tracking-widest transition-all border ${
        active
          ? "bg-blue-600 text-white border-blue-600"
          : "bg-white text-slate-500 border-slate-200 hover:border-blue-300 hover:text-blue-600"
      }`}
    >
      {label}
    </button>
  );
}

export default function Home() {
  const router = useRouter();
  const { isSignedIn, isLoaded, user } = useUser();
  const { speak } = useVoice();
  const { profile, loaded: profileLoaded } = useProfile();
  const [input, setInput] = useState("");
  const [searchQuery, setSearchQuery] = useState(null);
  const [filterContract, setFilterContract] = useState(null);
  const [filterRemote, setFilterRemote] = useState(null);
  const [filterLocation, setFilterLocation] = useState("");
  const [filterSalaryMin, setFilterSalaryMin] = useState("");
  const [filterExperience, setFilterExperience] = useState(null);

  const isAdmin =
    user?.primaryEmailAddress?.emailAddress.endsWith("@jobaggadmin.com") ||
    user?.primaryEmailAddress?.emailAddress === "ryansalah0@gmail.com";

  const DEFAULT_QUERY = { skills: "développeur,react,python,javascript,fullstack,devops,data,java,node", title: "développeur" };

  const activeQuery = searchQuery ?? (profile ? {
    skills: profile.skills.join(","),
    title: profile.title,
  } : DEFAULT_QUERY);

  const { data: offersRaw, isLoading, isError } = useOffers({
    skills: activeQuery.skills,
    title: activeQuery.title,
    enabled: isLoaded && isSignedIn && profileLoaded,
  });

  function handleSearch() {
    if (!input.trim()) return;
    setSearchQuery({ skills: input.trim(), title: input.trim() });
  }

  function toggleContract(key) {
    setFilterContract((prev) => (prev === key ? null : key));
  }

  function toggleRemote(key) {
    setFilterRemote((prev) => (prev === key ? null : key));
  }

  const hasActiveFilter = filterContract || filterRemote || filterLocation || filterSalaryMin || filterExperience;

  function resetFilters() {
    setFilterContract(null);
    setFilterRemote(null);
    setFilterLocation("");
    setFilterSalaryMin("");
    setFilterExperience(null);
  }

  const allJobs = offersRaw
    ? Object.entries(offersRaw).map(([key, value]) => normalizeJob(key, value))
    : [];

  const jobs = allJobs
    .filter((j) => !filterContract || j.contractType === filterContract)
    .filter((j) => !filterRemote || j.remote === filterRemote)
    .filter((j) => !filterLocation || (j.location ?? "").toLowerCase().includes(filterLocation.toLowerCase()))
    .filter((j) => !filterSalaryMin || (j.salaryMax ?? j.salaryMin ?? 0) >= Number(filterSalaryMin))
    .filter((j) => matchExperience(filterExperience, j.experience));

  const hasProfileOrSearch = !!profile || !!searchQuery;
  const stats = computeStats(allJobs);

  function openJob(job) {
    sessionStorage.setItem("selectedJob", JSON.stringify(job));
    router.push("/job");
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">

      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-black text-blue-600 tracking-tighter uppercase italic flex items-center gap-2">
            <Zap size={20} fill="currentColor" /> JOB_AGGREGATOR
          </Link>
          <div className="flex items-center gap-4">
            {isSignedIn && isAdmin && (
              <Link
                href="/admin"
                onMouseEnter={() => speak("Accéder à la console d'administration")}
                className="hidden md:flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black hover:bg-blue-600 transition-all uppercase tracking-widest"
              >
                <LayoutDashboard size={14} /> Admin_Console
              </Link>
            )}
            {isSignedIn && (
              <Link
                href="/profile"
                className="hidden md:flex items-center gap-2 border border-slate-200 text-slate-600 px-4 py-2 rounded-xl text-[10px] font-black hover:border-blue-400 hover:text-blue-600 transition-all uppercase tracking-widest"
              >
                <UserCircle size={14} /> Mon_Profil
              </Link>
            )}
            {!isSignedIn ? (
              <SignInButton mode="modal">
                <button className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 uppercase tracking-widest">
                  <LogIn size={14} /> Connexion
                </button>
              </SignInButton>
            ) : (
              <div className="flex items-center gap-4 border-l pl-4 border-slate-200">
                <span className="text-[10px] font-black text-slate-600 uppercase hidden lg:block tracking-tighter">
                  {user?.firstName}
                </span>
                <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: "w-9 h-9 border-2 border-blue-600" } }} />
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Hero + barre de recherche */}
      <div className="bg-blue-600 py-20 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]"></div>
        <div className="relative z-10">
          <h1 className="text-white text-5xl font-black mb-6 tracking-tighter uppercase">
            Propulse ta carrière <span className="text-blue-100 underline decoration-4">Tech</span>.
          </h1>
          <p className="text-blue-100 font-bold mb-10 uppercase text-xs tracking-[0.4em]">Analyse d'offres en temps réel</p>
          <div className="max-w-3xl mx-auto bg-white p-2 rounded-2xl shadow-2xl flex flex-col md:flex-row gap-2">
            <div className="flex-1 flex items-center px-4 gap-3 border-r border-slate-100">
              <Search className="text-slate-600" size={20} />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Affiner : React, Node.js, DevOps..."
                aria-label="Rechercher par compétences ou intitulé"
                className="w-full py-4 outline-none font-bold text-sm bg-transparent"
              />
            </div>
            <button
              onClick={handleSearch}
              onMouseEnter={() => speak("Analyser les offres")}
              disabled={!isLoaded || !isSignedIn}
              suppressHydrationWarning
              className="bg-blue-600 text-white px-8 py-4 rounded-xl font-black hover:bg-blue-800 transition-all uppercase text-xs tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Analyser_Offres
            </button>
          </div>
          {profile && !searchQuery && (
            <p className="text-blue-100 text-[10px] font-bold mt-4 uppercase tracking-widest">
              Résultats basés sur ton profil · {profile.title}
            </p>
          )}
          {!isSignedIn && (
            <p className="text-blue-100 text-[10px] font-bold mt-4 uppercase tracking-widest">
              Connecte-toi pour lancer une recherche
            </p>
          )}
        </div>
      </div>

      {/* Barre de filtres */}
      {isSignedIn && allJobs.length > 0 && (
        <div className="border-b border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-4 space-y-3">
            {/* Ligne 1 : pills contrat / remote / expérience */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest shrink-0">Contrat :</span>
              {Object.entries(CONTRACT_LABELS).map(([key, label]) => (
                <FilterPill key={key} label={label} active={filterContract === key} onClick={() => toggleContract(key)} />
              ))}
              <span className="w-px h-5 bg-slate-200 mx-1 shrink-0" />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest shrink-0">Remote :</span>
              {Object.entries(REMOTE_LABELS).map(([key, label]) => (
                <FilterPill key={key} label={label} active={filterRemote === key} onClick={() => toggleRemote(key)} />
              ))}
              <span className="w-px h-5 bg-slate-200 mx-1 shrink-0" />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest shrink-0">Niveau :</span>
              {EXPERIENCE_LEVELS.map(([key, label]) => (
                <FilterPill key={key} label={label} active={filterExperience === key} onClick={() => setFilterExperience(filterExperience === key ? null : key)} />
              ))}
            </div>
            {/* Ligne 2 : inputs lieu + salaire + reset */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest shrink-0">Lieu :</span>
              <input
                type="text"
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                placeholder="Paris, Lyon, Remote..."
                aria-label="Filtrer par lieu"
                className="text-[10px] font-bold px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all w-44"
              />
              <span className="w-px h-5 bg-slate-200 mx-1 shrink-0" />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest shrink-0">Salaire min :</span>
              <input
                type="number"
                min="0"
                step="5"
                value={filterSalaryMin}
                onChange={(e) => setFilterSalaryMin(e.target.value)}
                placeholder="40"
                aria-label="Salaire minimum en k€/an"
                className="text-[10px] font-bold px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all w-20"
              />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">k€/an</span>
              {hasActiveFilter && (
                <button
                  onClick={resetFilters}
                  className="ml-auto flex items-center gap-1.5 text-[10px] font-black text-slate-600 hover:text-red-500 uppercase tracking-widest transition-colors"
                >
                  <X size={12} /> Réinitialiser
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mini dashboard — stats sur les offres */}
      {stats && (
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatBox label="Offres" value={stats.total} suffix={stats.total > 1 ? "offres" : "offre"} />
            <StatBox label="Salaire médian" value={stats.medianSalary ?? "—"} suffix={stats.medianSalary ? "k€/an" : ""} />
            <StatBox label="% Remote/Hybride" value={stats.remotePct} suffix="%" />
            <StatBox label="Top compétence" value={stats.topSkill} small />
          </div>
        </div>
      )}

      {/* Résultats */}
      <main className="max-w-7xl mx-auto px-6 mt-12 grid grid-cols-12 gap-8 w-full pb-20">
        <section className="col-span-12 lg:col-span-8 space-y-6">
          {isLoading && (
            <div className="flex items-center gap-3 text-slate-600 font-bold uppercase text-xs tracking-widest">
              <Loader2 size={18} className="animate-spin" /> Analyse en cours...
            </div>
          )}
          {isError && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-600 font-bold text-sm uppercase tracking-wide">
              Erreur lors de la récupération des offres.
            </div>
          )}
          {!isLoading && !isError && jobs.length === 0 && allJobs.length > 0 && (
            <div className="text-slate-600 font-bold text-sm uppercase tracking-widest">
              Aucune offre pour ces filtres.
            </div>
          )}
          {!isLoading && !isError && allJobs.length === 0 && activeQuery && (
            <div className="text-slate-600 font-bold text-sm uppercase tracking-widest">
              Aucune offre correspondante.
            </div>
          )}
          {!isSignedIn && !isLoading && (
            <div className="text-slate-600 font-bold text-sm uppercase tracking-widest">
              Connecte-toi pour voir les offres.
            </div>
          )}

          {jobs.map((job) => (
            <JobCard key={job.id} job={job} showMatch={hasProfileOrSearch} onClick={() => openJob(job)} />
          ))}
        </section>

        {/* Sidebar */}
        <aside className="hidden lg:block col-span-4">
          <div className="bg-slate-900 rounded-[2.5rem] p-10 sticky top-28 text-white shadow-3xl shadow-blue-900/20 border border-white/5">
            <h3 className="font-black text-[10px] uppercase tracking-[0.4em] mb-10 text-blue-300 flex items-center gap-3">
              <BarChart3 size={18} /> Market_Insights
            </h3>
            <div className="space-y-10">
              {profile && (
                <div className="p-6 bg-white/5 rounded-3xl border border-white/10 space-y-3">
                  <p className="text-[10px] font-black text-slate-300 uppercase underline decoration-blue-500">Ton_Profil</p>
                  <p className="text-sm font-bold text-white italic">{profile.title}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {profile.skills.slice(0, 6).map((s) => (
                      <span key={s} className="text-[9px] font-black bg-blue-600/20 text-blue-100 px-2 py-1 rounded-md uppercase tracking-wide">{s}</span>
                    ))}
                    {profile.skills.length > 6 && (
                      <span className="text-[9px] font-black text-slate-300 px-2 py-1">+{profile.skills.length - 6}</span>
                    )}
                  </div>
                  <Link href="/profile" className="block text-[9px] font-black text-blue-300 uppercase tracking-widest hover:text-blue-100 transition-colors mt-1">
                    Modifier →
                  </Link>
                </div>
              )}
              {!profile && isSignedIn && (
                <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                  <p className="text-[10px] font-black text-slate-300 uppercase mb-3 underline decoration-blue-500">Info_Système</p>
                  <p className="text-sm font-medium leading-relaxed italic text-slate-100">
                    Crée ton profil pour voir les offres qui correspondent à tes compétences.
                  </p>
                </div>
              )}
              {allJobs.length > 0 && (
                <div className="pt-8 border-t border-white/10 space-y-2">
                  <p className="text-[10px] font-black text-slate-300 uppercase mb-3">Offres_Trouvées</p>
                  <p className="text-5xl font-black text-white italic tracking-tighter underline decoration-blue-500 decoration-8 underline-offset-4">
                    {jobs.length}
                  </p>
                  {hasActiveFilter && (
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                      sur {allJobs.length} total
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
