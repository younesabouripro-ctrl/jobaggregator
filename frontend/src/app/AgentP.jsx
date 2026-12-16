"use client";
import { useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { createApiClient } from "@/lib/api";
import "./agent.css";

export default function AgentP() {
  const { getToken } = useAuth();
  const { isSignedIn } = useUser();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  if (!isSignedIn) return null;

  async function send() {
    const q = input.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const api = createApiClient(getToken);
      const { data } = await api.post("/chatbot/ask", { question: q });
      setMessages((m) => [...m, { role: "bot", text: data.answer ?? "—" }]);
    } catch {
      setMessages((m) => [...m, { role: "bot", text: "Erreur, réessaie." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="conteneur-agent">
      {open && (
        <div className="fenetre-chat bg-white shadow-2xl border border-slate-200 mb-3">
          <div className="entete-chat">
            <span>Assistant</span>
            <button onClick={() => setOpen(false)} aria-label="Fermer le chatbot" className="text-slate-600 hover:text-slate-700">
              <X size={16} />
            </button>
          </div>
          <div className="zone-messages">
            {messages.length === 0 && (
              <p className="text-xs text-slate-600 italic">Pose-moi une question sur ta recherche d'emploi.</p>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "bulle-message" : "bulle-message !bg-slate-200 !text-slate-800 !self-start !rounded-bl-sm !rounded-br-2xl"}>
                {m.text}
              </div>
            ))}
            {loading && <Loader2 size={16} className="animate-spin text-slate-600 self-start" />}
          </div>
          <div className="zone-saisie">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ta question..."
              aria-label="Question pour le chatbot"
              className="flex-1 text-sm outline-none"
            />
            <button onClick={send} disabled={loading} aria-label="Envoyer le message" className="text-blue-600 hover:text-blue-800 disabled:opacity-40">
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="bg-blue-600 hover:bg-blue-700 text-white w-14 h-14 rounded-full shadow-xl shadow-blue-500/30 flex items-center justify-center transition-all"
        aria-label="Ouvrir le chatbot"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </div>
  );
}