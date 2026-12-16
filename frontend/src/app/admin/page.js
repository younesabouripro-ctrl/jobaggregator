"use client";
import { useState } from "react";
import { useAuth, RedirectToSignIn } from "@clerk/nextjs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { LayoutDashboard, LogOut, ShieldAlert, RefreshCw, EyeOff, Eye, Loader2, Users, Briefcase } from "lucide-react";
import { createApiClient } from "@/lib/api";
import { useMe } from "../hooks/useMe";

export default function AdminPanel() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { data: me, isLoading: meLoading } = useMe();
  const qc = useQueryClient();
  const [tab, setTab] = useState("offers");

  const offersQ = useQuery({
    queryKey: ["admin-offers"],
    queryFn: async () => {
      const api = createApiClient(getToken);
      const { data } = await api.get("/admin/offers");
      return data;
    },
    enabled: me?.role === "admin",
  });

  const usersQ = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const api = createApiClient(getToken);
      const { data } = await api.get("/admin/users");
      return data;
    },
    enabled: me?.role === "admin",
  });

  const ingestM = useMutation({
    mutationFn: async () => {
      const api = createApiClient(getToken);
      const { data } = await api.post("/admin/offers/ingest");
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-offers"] }),
  });

  const hideM = useMutation({
    mutationFn: async (id) => {
      const api = createApiClient(getToken);
      const { data } = await api.patch(`/admin/offers/${id}/hide`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-offers"] }),
  });

  const roleM = useMutation({
    mutationFn: async ({ id, role }) => {
      const api = createApiClient(getToken);
      const { data } = await api.patch(`/admin/users/${id}/role`, { role });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  if (!isLoaded || meLoading) return null;
  if (!isSignedIn) return <RedirectToSignIn />;

  if (me?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <ShieldAlert className="mx-auto text-red-500 mb-4" size={48} />
          <h1 className="text-white font-black uppercase tracking-tighter text-xl">
            Access_Denied
          </h1>
          <p className="text-slate-500 text-[10px] mt-2 uppercase font-bold">
            Compte: {me?.email} · Rôle: {me?.role}
          </p>
          <Link href="/" className="inline-block mt-6 text-[10px] font-black text-blue-400 hover:text-blue-300 uppercase tracking-widest">
            Retour à l'accueil →
          </Link>
        </div>
      </div>
    );
  }

  const offers = offersQ.data ?? [];
  const users = usersQ.data ?? [];
  const stats = {
    total: offers.length,
    hidden: offers.filter((o) => o.is_hidden).length,
    users: users.length,
    admins: users.filter((u) => u.role === "admin").length,
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col p-6 border-r border-slate-800 shrink-0">
        <h2 className="text-xl font-black text-blue-400 mb-10 tracking-tighter italic uppercase">
          Admin_Hub
        </h2>
        <nav className="flex-1 space-y-2">
          <button
            onClick={() => setTab("offers")}
            className={`w-full flex items-center gap-3 text-[10px] font-black p-4 rounded-xl uppercase tracking-widest transition-all ${
              tab === "offers" ? "bg-blue-500/10 text-blue-400 border-l-4 border-blue-500" : "text-slate-500 hover:text-white"
            }`}
          >
            <Briefcase size={16} /> Offres
          </button>
          <button
            onClick={() => setTab("users")}
            className={`w-full flex items-center gap-3 text-[10px] font-black p-4 rounded-xl uppercase tracking-widest transition-all ${
              tab === "users" ? "bg-blue-500/10 text-blue-400 border-l-4 border-blue-500" : "text-slate-500 hover:text-white"
            }`}
          >
            <Users size={16} /> Utilisateurs
          </button>
        </nav>
        <Link href="/" className="flex items-center gap-3 text-[10px] font-black text-red-400 p-4 mt-auto hover:bg-red-500/10 rounded-xl transition-all uppercase tracking-widest">
          <LogOut size={16} /> Exit_Portal
        </Link>
      </aside>

      {/* Content */}
      <main className="flex-1 p-12 overflow-y-auto">
        {/* Stats */}
        <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tight mb-8 flex items-center gap-3">
          <LayoutDashboard size={28} /> {tab === "offers" ? "Gestion_Offres" : "Gestion_Users"}
        </h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <StatCard label="Total_Offres" value={stats.total} />
          <StatCard label="Offres_Cachées" value={stats.hidden} />
          <StatCard label="Total_Users" value={stats.users} />
          <StatCard label="Admins" value={stats.admins} />
        </div>

        {tab === "offers" && (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-500">Liste des offres en BDD</h2>
              <button
                onClick={() => ingestM.mutate()}
                disabled={ingestM.isPending}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
              >
                {ingestM.isPending
                  ? <><Loader2 size={14} className="animate-spin" /> Ingestion...</>
                  : <><RefreshCw size={14} /> Re-Ingest_WLV</>}
              </button>
            </div>
            {ingestM.data && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-xs text-green-700 font-bold">
                Ingestion OK : {ingestM.data.total_fetched} fetched, {ingestM.data.inserted} nouvelles, {ingestM.data.updated} mises à jour.
              </div>
            )}
            {ingestM.isError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-xs text-red-700 font-bold">
                Erreur lors de l'ingestion.
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              {offersQ.isLoading ? (
                <div className="p-8 text-slate-400 text-xs font-bold uppercase tracking-widest text-center">Chargement...</div>
              ) : offers.length === 0 ? (
                <div className="p-8 text-slate-400 text-xs font-bold uppercase tracking-widest text-center">
                  Aucune offre en BDD. Clique sur Re-Ingest_WLV pour les charger.
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr className="text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="p-4">Titre</th>
                      <th className="p-4">Entreprise</th>
                      <th className="p-4">Contrat</th>
                      <th className="p-4">Lieu</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Statut</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {offers.map((o) => (
                      <tr key={o.id} className="border-b border-slate-100 text-sm">
                        <td className="p-4 font-bold text-slate-900">{o.title}</td>
                        <td className="p-4 text-slate-600">{o.company}</td>
                        <td className="p-4 text-slate-500 text-xs uppercase">{o.contract_type ?? "—"}</td>
                        <td className="p-4 text-slate-500 text-xs">{o.location ?? "—"}</td>
                        <td className="p-4 text-slate-400 text-xs">{o.posted_at ? new Date(o.posted_at).toLocaleDateString() : "—"}</td>
                        <td className="p-4">
                          <span className={`text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wide ${o.is_hidden ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
                            {o.is_hidden ? "Caché" : "Visible"}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => hideM.mutate(o.id)}
                            className="text-slate-400 hover:text-blue-600 transition-colors"
                            title={o.is_hidden ? "Rendre visible" : "Cacher"}
                          >
                            {o.is_hidden ? <Eye size={16} /> : <EyeOff size={16} />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {tab === "users" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {usersQ.isLoading ? (
              <div className="p-8 text-slate-400 text-xs font-bold uppercase tracking-widest text-center">Chargement...</div>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-left text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    <th className="p-4">Email</th>
                    <th className="p-4">Rôle</th>
                    <th className="p-4">Clerk ID</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-slate-100 text-sm">
                      <td className="p-4 font-bold text-slate-900">{u.email}</td>
                      <td className="p-4">
                        <span className={`text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wide ${u.role === "admin" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4 text-slate-400 text-xs font-mono">{u.clerk_id?.slice(0, 16)}...</td>
                      <td className="p-4">
                        {u.id !== me.id && (
                          <button
                            onClick={() => roleM.mutate({ id: u.id, role: u.role === "admin" ? "user" : "admin" })}
                            className="text-[9px] font-black text-blue-600 hover:text-blue-800 uppercase tracking-widest"
                          >
                            {u.role === "admin" ? "→ user" : "→ admin"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <p className="text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">{label}</p>
      <p className="text-4xl font-black text-slate-900 italic">{value}</p>
    </div>
  );
}
