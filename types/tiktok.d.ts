declare global {
  interface Window {
    ttq?: {
      track: (event: string, params?: any) => void;
      // Ajoute d’autres méthodes si tu veux
    };
  }
}

export {};