"use client";
import { SignUp } from "@clerk/nextjs";
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function Register() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-6">
      <Link href="/" className="flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-blue-600 mb-10 uppercase tracking-widest transition-all">
        <ArrowLeft size={16} /> Back_to_Home
      </Link>
      
      <div className="shadow-2xl rounded-[32px] overflow-hidden border border-slate-200 bg-white">
        <SignUp 
          appearance={{
            elements: {
              card: "shadow-none",
              headerTitle: "text-2xl font-black uppercase tracking-tighter text-slate-900",
              formButtonPrimary: "bg-blue-600 hover:bg-blue-700 text-[10px] uppercase font-black tracking-widest py-4 rounded-2xl shadow-xl shadow-blue-500/20"
            }
          }}
          signInUrl="/login"
        />
      </div>
    </div>
  );
}