import type { Classificacao } from '../api/ofertas';

const ROTULOS: Record<Classificacao, string> = {
  OBRIGATORIA: 'Obrigatória',
  ELETIVA_PERFIL: 'Eletiva de perfil',
  ELETIVA_LIVRE: 'Eletiva livre',
};

export function ClassificacaoSelo({ valor }: { valor: Classificacao }) {
  return <span className={`selo selo--${valor.toLowerCase()}`}>{ROTULOS[valor]}</span>;
}