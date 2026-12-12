import React, { useState } from 'react';
import { Github, Rocket, X } from 'lucide-react';

export default function AuthAndDeployModal({ user, onLoginSimulated, onLogout, onClose }) {
  const [ghHandle, setGhHandle] = useState(user?.username || 'farelbayone');

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Github className="w-4 h-4" /> GitHub Login & Deployment Guide
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-semibold text-slate-200">1. Profil GitHub Aktif</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={ghHandle}
              onChange={(e) => setGhHandle(e.target.value)}
              placeholder="GitHub username"
              className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 font-mono"
            />
            <button
              onClick={() => {
                onLoginSimulated(ghHandle.trim() || 'github_trader');
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold"
            >
              Simulasi Login GitHub
            </button>
            {user && (
              <button onClick={onLogout} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300">
                Logout
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Untuk GitHub OAuth sungguhan lintas perangkat, isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> lalu daftarkan OAuth App di GitHub Settings.
          </p>
        </div>

        <div className="space-y-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl p-3">
          <div className="font-semibold text-sky-300 flex items-center gap-1.5">
            <Rocket className="w-3.5 h-3.5" /> 2. Deploy ke GitHub Pages / Vercel
          </div>
          <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap">
{`npm install
npm run build
# Push ke GitHub -> otomatis ter-deploy via .github/workflows/deploy.yml
# atau import repo langsung di Vercel`}
          </pre>
        </div>
      </div>
    </div>
  );
}
