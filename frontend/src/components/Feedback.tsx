import type { ReactNode } from 'react';
import { mensagemDeErro } from '../api/errors';

export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{texto}</p>
    </div>
  );
}

export function EstadoErro({ erro, aoTentarNovamente }: { erro: unknown; aoTentarNovamente: () => void }) {
  return (
    <div className="estado estado--erro" role="alert">
      <p>{mensagemDeErro(erro)}</p>
      <button type="button" className="btn" onClick={aoTentarNovamente}>
        Tentar novamente
      </button>
    </div>
  );
}

export function EstadoVazio({ titulo, descricao, acao }: { titulo: string; descricao?: string; acao?: ReactNode }) {
  return (
    <div className="estado">
      <p className="estado__titulo">{titulo}</p>
      {descricao && <p className="estado__descricao">{descricao}</p>}
      {acao}
    </div>
  );
}

export function Alerta({ tipo, children }: { tipo: 'erro' | 'sucesso' | 'aviso'; children: ReactNode }) {
  return (
    <div className={`alerta alerta--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}