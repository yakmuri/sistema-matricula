import { useEffect, useState } from 'react';

export function useAviso() {
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);
  return { aviso, mostrar: setAviso };
}