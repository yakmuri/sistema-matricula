import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { mensagemDeErro } from '../../api/errors';
import {
  atualizarDisciplina,
  criarDisciplina,
  listarDisciplinas,
  type Disciplina,
  type DisciplinaInput,
  type DisciplinaResumo,
} from '../../api/disciplinas';
import { Alerta } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { SeletorBusca } from '../../components/SeletorBusca';

const CARGAS_HORARIAS = [15, 30, 45, 60, 75, 90, 105, 120];

interface Props {
  disciplina?: Disciplina;
  aoFechar: () => void;
  aoSalvar: (mensagem: string) => void;
}

export function FormularioDisciplina({ disciplina, aoFechar, aoSalvar }: Props) {
  const queryClient = useQueryClient();
  const [codigo, setCodigo] = useState(disciplina?.codigo ?? '');
  const [nome, setNome] = useState(disciplina?.nome ?? '');
  const [cargaHoraria, setCargaHoraria] = useState(String(disciplina?.cargaHoraria ?? 60));
  const [prerequisitos, setPrerequisitos] = useState<DisciplinaResumo[]>(
    disciplina?.prerequisitos ?? [],
  );

  const mutacao = useMutation({
    mutationFn: (dados: DisciplinaInput) =>
      disciplina ? atualizarDisciplina(disciplina.id, dados) : criarDisciplina(dados),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['disciplinas'] });
      aoSalvar(disciplina ? 'Disciplina atualizada.' : 'Disciplina cadastrada.');
      aoFechar();
    },
  });

  const codigoValido = /^[A-Za-z0-9]{3,20}$/.test(codigo.trim());
  const valido = codigoValido && nome.trim().length > 0;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    mutacao.mutate({
      codigo: codigo.trim().toUpperCase(),
      nome: nome.trim(),
      cargaHoraria: Number(cargaHoraria),
      prerequisitoIds: prerequisitos.map((p) => p.id),
    });
  }

  return (
    <Modal titulo={disciplina ? 'Editar disciplina' : 'Nova disciplina'} aoFechar={aoFechar}>
      <form className="modal__corpo" onSubmit={enviar}>
        {mutacao.isError && <Alerta tipo="erro">{mensagemDeErro(mutacao.error)}</Alerta>}

        <label className="campo">
          <span>Código</span>
          <input
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="IF668"
            maxLength={20}
            required
            autoFocus
          />
          {codigo && !codigoValido && (
            <small className="dica">Use de 3 a 20 letras ou números, sem espaços.</small>
          )}
        </label>

        <label className="campo">
          <span>Nome</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={150} required />
        </label>

        <label className="campo">
          <span>Carga horária</span>
          <select value={cargaHoraria} onChange={(e) => setCargaHoraria(e.target.value)}>
            {CARGAS_HORARIAS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}h
              </option>
            ))}
          </select>
        </label>

        <SeletorBusca<DisciplinaResumo>
          rotulo="Pré-requisitos"
          chaveConsulta="disciplinas"
          buscar={(q) => listarDisciplinas({ page: 1, pageSize: 20, q })}
          rotuloItem={(d) => `${d.codigo} · ${d.nome}`}
          selecionados={prerequisitos}
          aoMudar={setPrerequisitos}
          excluirIds={disciplina ? [disciplina.id] : []}
        />

        <div className="modal__acoes">
          <button type="button" className="btn btn--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn" disabled={!valido || mutacao.isPending}>
            {mutacao.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}