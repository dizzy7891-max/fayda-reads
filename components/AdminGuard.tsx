'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, PenTool, ArrowRight, ChevronLeft, Loader2, Lock } from 'lucide-react';

interface AdminGuardProps {
  children: React.ReactNode;
  requireAdminOnly?: boolean; // true pour /admin, false pour /publish
}

export default function AdminGuard({ children, requireAdminOnly = false }: AdminGuardProps) {
  const [role, setRole] = useState<'admin' | 'contributor' | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [needsPasscode, setNeedsPasscode] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const savedRole = sessionStorage.getItem('fayda_user_role') as 'admin' | 'contributor' | null;
    if (savedRole) {
      setRole(savedRole);
    }
    setIsChecking(false);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/verify-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passcode }),
      });

      const data = await res.json();

      if (data.role === 'admin_needs_passcode') {
        setNeedsPasscode(true);
        setIsSubmitting(false);
        return;
      }

      if (res.ok && data.authorized) {
        sessionStorage.setItem('fayda_user_role', data.role);
        sessionStorage.setItem('fayda_user_email', email.trim());
        sessionStorage.setItem('fayda_user_name', name.trim() || 'Condisciple');
        if (data.role === 'admin') {
          sessionStorage.setItem('fayda_admin_auth', 'true');
        }
        setRole(data.role);
      } else {
        setError(data.error || 'Identifiants invalides.');
      }
    } catch {
      setError('Erreur de connexion au serveur.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-800" />
      </div>
    );
  }

  // Si la page exige strictement le rôle Admin (/admin) et que l'utilisateur est simple contributeur
  if (requireAdminOnly && role === 'contributor') {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex flex-col items-center justify-center p-4 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-amber-700" />
        <h1 className="font-bold text-lg">Accès réservé aux réviseurs</h1>
        <p className="text-xs text-stone-600 max-w-xs">
          Cet espace est réservé à l’administration de la plateforme.
        </p>
        <Link href="/publish" className="text-xs font-bold text-emerald-800 underline">
          Aller au Studio de Publication
        </Link>
      </div>
    );
  }

  // Si l'utilisateur est connecté avec un rôle valide, afficher la page
  if (role === 'admin' || (!requireAdminOnly && role === 'contributor')) {
    return <>{children}</>;
  }

  // Sinon, afficher le portail d'identification unique
  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#2C2416] flex flex-col items-center justify-center p-4">
      <div className="bg-white border border-[#E6DEC8] rounded-3xl max-w-sm w-full p-7 shadow-md space-y-5 text-center">
        <div className="w-12 h-12 rounded-2xl bg-emerald-800/10 text-emerald-800 flex items-center justify-center mx-auto">
          {needsPasscode ? <Lock className="w-6 h-6" /> : <PenTool className="w-6 h-6" />}
        </div>

        <div className="space-y-1">
          <h1 className="font-bold text-xl text-stone-900">
            {needsPasscode ? 'Connexion Administrateur' : 'Espace Contributeur'}
          </h1>
          <p className="text-xs text-stone-500">
            {needsPasscode
              ? 'E-mail administrateur reconnu. Saisis ton code secret.'
              : 'Identifie-toi pour publier tes écrits ou accéder à la révision.'}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-3 text-left">
          {!needsPasscode ? (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Ton prénom / nom</label>
                <input
                  type="text"
                  required
                  placeholder="ex: Abdoulaye Diop"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DEC8] px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Adresse E-mail</label>
                <input
                  type="email"
                  required
                  placeholder="ton.email@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DEC8] px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-[11px] font-bold uppercase opacity-60 mb-1">Code secret Admin</label>
              <input
                type="password"
                required
                autoFocus
                placeholder="••••••••"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full text-center tracking-widest rounded-xl border border-[#E6DEC8] px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          {error && <p className="text-xs text-red-600 font-medium text-center">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-sm font-bold py-3 rounded-xl transition mt-2"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Continuer'}
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <Link href="/" className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-800 pt-1">
          <ChevronLeft className="w-3.5 h-3.5" /> Retour à la bibliothèque
        </Link>
      </div>
    </div>
  );
}
