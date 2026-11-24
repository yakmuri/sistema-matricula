import { useEffect, useState } from 'react';

interface Props {
  valor: string;
  aoBuscar: (texto: string) => void;
  placeholder?: string;
}

export function CampoBusca({ valor, aoBuscar, placeholder = 'Buscar...' }: Props) {
  const [texto, setTexto] = useState(valor);

  // Mantém o campo alinhado com a URL (ex.: botão voltar do navegador).
  useEffect(() => setTexto(valor), [valor]);

  // Busca com atraso, para não consultar a cada tecla.
  useEffect(() => {
    if (texto.trim() === valor) return;
    const t = setTimeout(() => aoBuscar(texto.trim()), 350);
    return () => clearTimeout(t);
  }, [texto, valor, aoBuscar]);

  return (
    <input
      type="search"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      maxLength={100}
    />
  );
}