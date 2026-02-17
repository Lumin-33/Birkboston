'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/supabase.types';

interface LoginFormProps {
  isAdmin?: boolean;
  shopSlug?: string;
  title?: string;
  description?: string;
}

export default function LoginForm({
  isAdmin = false,
  title = 'Connexion au dashboard',
  description = 'Entrez vos accès administrateur pour continuer',
}: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    import('gsap').then(({ default: gsap }) => {
      if (formRef.current) {
        gsap.fromTo(
          formRef.current,
          { opacity: 0, y: 32 },
          { opacity: 1, y: 0, duration: 0.6, delay: 0.1, ease: "power2.out" }
        );
      }
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
    } else if (data?.user) {
      const role = data.user.user_metadata?.role;
      if (role === 'admin') {
        router.replace('/dashboard');
      } else {
        setErrorMsg("Votre accès n'est pas autorisé.");
      }
    }
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleLogin}
      className="space-y-5 w-full flex flex-col items-center"
      autoComplete="on"
    >
      {title && <div className="text-xl font-extrabold text-[#00c292] mb-1 text-center">{title}</div>}
      {description && <p className="text-sm text-gray-600 mb-4 text-center">{description}</p>}
      {errorMsg && <div className="w-full bg-red-50 text-red-600 px-4 py-2 rounded-lg text-center mb-2 font-medium shadow">{errorMsg}</div>}
      <input
        type="email"
        placeholder="Email"
        value={email}
        autoFocus
        autoComplete="username"
        onChange={e => setEmail(e.target.value)}
        required
        className="w-full px-5 py-3 rounded-full border border-[#c2eedb] bg-white text-lg shadow-md focus:border-[#00c292] focus:ring-2 focus:ring-[#e0ffe7] outline-none transition-all mb-2"
      />
      <input
        type="password"
        placeholder="Mot de passe"
        value={password}
        autoComplete="current-password"
        onChange={e => setPassword(e.target.value)}
        required
        className="w-full px-5 py-3 rounded-full border border-[#c2eedb] bg-white text-lg shadow-md focus:border-[#00c292] focus:ring-2 focus:ring-[#e0ffe7] outline-none transition-all mb-4"
      />
      <button
        type="submit"
        className={`w-full py-3 rounded-full font-bold text-lg transition-all shadow-xl bg-gradient-to-tr from-[#00c292] to-[#008060] text-white hover:from-[#008060] hover:to-[#00c292] hover:scale-[1.03] ${loading ? 'opacity-70 pointer-events-none' : ''}`}
        disabled={loading}
      >
        {loading ? 'Connexion…' : 'Connexion'}
      </button>
    </form>
  );
}
