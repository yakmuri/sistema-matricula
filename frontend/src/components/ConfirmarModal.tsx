import type { ReactNode } from 'react';
import { Alerta } from './Feedback';
import { Modal } from './Modal';

interface Props {
  titulo: string;
  children: ReactNode;
  rotuloConfirmar: string;
  enviando: boolean;
  erro?: string | null;
  aoConfirmar: () => void;
  aoFechar: () => void;
}

export function ConfirmarModal({
  titulo,
  children,
  rotuloConfirmar,
  enviando,
  erro,
  aoConfirmar,
  aoFechar,
}: Props) {
  return (
    <Modal titulo={titulo} aoFechar={aoFechar}>
      <div className="modal__corpo">
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        {children}
        <div className="modal__acoes">
          <button type="button" className="btn btn--secundario" onClick={aoFechar} disabled={enviando}>
            Voltar
          </button>
          <button type="button" className="btn btn--perigo" onClick={aoConfirmar} disabled={enviando}>
            {enviando ? 'Aguarde...' : rotuloConfirmar}
          </button>
        </div>
      </div>
    </Modal>
  );
}