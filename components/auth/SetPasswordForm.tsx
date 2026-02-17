'use client';
import React from 'react';

type Props = {
  token: string;
  qs: string;
};


declare global {
  interface Window {
    __L33?: { token: string; qs: string; ts: number };
  }
}

export default function SetPasswordForm({ token, qs }: Props) {
  if (typeof window !== 'undefined') {
    window.__L33 = { token, qs, ts: Date.now() };
    // eslint-disable-next-line no-console
    console.log('[SetPasswordForm] mounted', { token, qs });
  }

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    alert('POST /api/auth/set-password (soon)');
  };

  return (
    <div
      style={{
        marginTop: 32,
        width: '100%',
        maxWidth: 480,
        borderRadius: 16,
        background: '#fff',
        padding: 16,
        border: '1px solid #e2e8f0',
        boxShadow: '0 6px 18px rgba(15,23,42,.06)',
      }}
    >
      <div
        style={{
          background: '#eef',
          padding: '6px 8px',
          fontSize: 12,
          marginBottom: 10,
        }}
      >
        <div>
          <b>Debug:</b> token = <code>{token || '-- empty --'}</code>
        </div>
        <div>
          query = <code>{qs || '-- empty --'}</code>
        </div>
      </div>

      <h1 style={{ fontSize: 22, fontWeight: 600, margin: '4px 0 12px' }}>
        Créer votre mot de passe
      </h1>
      <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
        Si vous voyez ce bloc, le rendu client fonctionne. Ouvrez la console :
        vous devez voir <code>[SetPasswordForm] mounted</code>.
      </p>

      {!token ? (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '8px 10px',
            borderRadius: 8,
          }}
        >
          Lien invalide : token manquant.
        </div>
      ) : (
        <form onSubmit={onSubmit}>
          <label style={{ display: 'block', marginBottom: 8 }}>
            <span
              style={{
                display: 'block',
                fontSize: 13,
                color: '#475569',
                marginBottom: 6,
              }}
            >
              Nouveau mot de passe
            </span>
            <input
              type="password"
              minLength={8}
              required
              placeholder="Au moins 8 caractères"
              style={{
                width: '100%',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '10px',
              }}
            />
          </label>
          <button
            type="submit"
            style={{
              width: '100%',
              border: 0,
              borderRadius: 8,
              padding: '10px 14px',
              background: '#059669',
              color: '#fff',
              fontWeight: 600,
            }}
          >
            Valider
          </button>
        </form>
      )}
    </div>
  );
}
