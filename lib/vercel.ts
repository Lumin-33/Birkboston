
/**
 * Client générique pour appeler l'API Vercel
 */


export const vercelClient = async (path: string, opts: RequestInit = {}) => {
  const token = process.env.VERCEL_TOKEN;

  if (!token) {
    throw new Error("Missing VERCEL_TOKEN environment variable");
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    ...(opts.headers || {}),
  };

  const url = `https://api.vercel.com${path}`;

  const res = await fetch(url, {
    ...opts,
    headers,
    cache: "no-store", // important : jamais mettre en cache
  });

  let body: any = null;
  try {
    body = await res.json();
  } catch (err) {
    body = { error: "Invalid JSON response from Vercel" };
  }

  if (!res.ok) {
    console.error("⚠️ Vercel error", res.status, body);

    // Gestion token expiré / invalidé
    if (body?.error?.invalidToken) {
      throw new Error("Invalid Vercel token — regenerate VERCEL_TOKEN");
    }

    throw new Error(
      `Vercel API error ${res.status}: ${body?.error?.message || "Unknown error"}`
    );
  }

  return body;
};

/**
 * Recherche projet par id dans /data/vercel-projects
 * ❗ Ne renvoie plus une erreur bloquante
 * → Si pas trouvé = undefined (plus sûr)
 */
// export function getProjectById(id: string) {
//   const p = VERCEL_PROJECTS.find((p) => p.id === id);

//   if (!p) {
//     console.warn(`⚠️ Projet Vercel introuvable dans VERCEL_PROJECTS: ${id}`);
//     return null; // 🔥 ne jette plus d'erreur → laisse l'API fonctionner
//   }

//   return p;
// }
