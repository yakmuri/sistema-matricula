import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { listarDisciplinas, type DisciplinaResumo } from '../../api/disciplinas';
import { mensagemDeErro } from '../../api/errors';
import { listarProfessores, type Professor } from '../../api/professores';
import { atualizarVagas, criarTurma, listarTurmas, type Turma } from '../../api/turmas';
import { CampoBusca } from '../../components/CampoBusca';
import { Alerta } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { ResultadoLista } from '../../components/ResultadoLista';
import { SeletorBusca } from '../../components/SeletorBusca';
import { useAviso } from '../../hooks/useAviso';
import { TAMANHO_PAGINA, useListaUrl } from '../../hooks/useListaUrl';

const MAX_VAGAS = 10000;

function FormularioTurma({
  aoFechar,
  aoSalvar,
}: {
  aoFechar: () => void;
  aoSalvar: (mensagem: string) => void;
}) {
  const queryClient = useQueryClient();
  const [disciplinas, setDisciplinas] = useState<DisciplinaResumo[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [vagas, setVagas] = useState('30');

  const mutacao = useMutation({
    mutationFn: criarTurma,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['turmas'] });
      aoSalvar('Turma aberta.');
      aoFechar();
    },
  });

  const numero = Number(vagas);
  const vagasValidas = Number.isInteger(numero) && numero >= 1 && numero <= MAX_VAGAS;
  const valido = disciplinas.length === 1 && professores.length === 1 && vagasValidas;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    mutacao.mutate({
      disciplinaId: disciplinas[0].id,
      professorId: professores[0].id,
      vagas: numero,
    });
  }

  return (
    <Modal titulo="Abrir turma" aoFechar={aoFechar}>
      <form className="modal__corpo" onSubmit={enviar}>
        {mutacao.isError && <Alerta tipo="erro">{mensagemDeErro(mutacao.error)}</Alerta>}

        <SeletorBusca<DisciplinaResumo>
          rotulo="Disciplina"
          chaveConsulta="disciplinas"
          buscar={(q) => listarDisciplinas({ page: 1, pageSize: 20, q })}
          rotuloItem={(d) => `${d.codigo} · ${d.nome}`}
          selecionados={disciplinas}
          aoMudar={setDisciplinas}
          max={1}
        />

        <SeletorBusca<Professor>
          rotulo="Professor"
          chaveConsulta="professores"
          buscar={(q) => listarProfessores({ page: 1, pageSize: 20, q })}
          rotuloItem={(p) => `${p.nome} (${p.email})`}
          selecionados={professores}
          aoMudar={setProfessores}
          max={1}
        />

        <label className="campo">
          <span>Vagas</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_VAGAS}
            value={vagas}
            onChange={(e) => setVagas(e.target.value)}
            required
          />
        </label>

        <div className="modal__acoes">
          <button type="button" className="btn btn--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn" disabled={!valido || mutacao.isPending}>
            {mutacao.isPending ? 'Abrindo...' : 'Abrir turma'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function FormularioVagas({
  turma,
  aoFechar,
  aoSalvar,
}: {
  turma: Turma;
  aoFechar: () => void;
  aoSalvar: (mensagem: string) => void;
}) {
  const queryClient = useQueryClient();
  const minimo = Math.max(1, turma.ocupadas);
  const [vagas, setVagas] = useState(String(turma.vagas));

  const mutacao = useMutation({
    mutationFn: (novas: number) => atualizarVagas(turma.id, novas),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['turmas'] });
      aoSalvar('Vagas atualizadas.');
      aoFechar();
    },
  });

  const numero = Number(vagas);
  const valido = Number.isInteger(numero) && numero >= minimo && numero <= MAX_VAGAS;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    mutacao.mutate(numero);
  }

  return (
    <Modal titulo={`Vagas de ${turma.disciplina.codigo}`} aoFechar={aoFechar}>
      <form className="modal__corpo" onSubmit={enviar}>
        {mutacao.isError && <Alerta tipo="erro">{mensagemDeErro(mutacao.error)}</Alerta>}

        <p>
          {turma.disciplina.nome} · {turma.professor.nome}
        </p>
        <p className="dica">
          {turma.ocupadas} aluno(s) matriculado(s). O mínimo permitido é {minimo}.
        </p>

        <label className="campo">
          <span>Total de vagas</span>
          <input
            type="number"
            inputMode="numeric"
            min={minimo}
            max={MAX_VAGAS}
            value={vagas}
            onChange={(e) => setVagas(e.target.value)}
            required
            autoFocus
          />
        </label>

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

export function TurmasPage() {
  const { q, pagina, setBusca, setPagina } = useListaUrl();
  const { aviso, mostrar } = useAviso();
  const [abrindo, setAbrindo] = useState(false);
  const [editando, setEditando] = useState<Turma | null>(null);

  const consulta = useQuery({
    queryKey: ['turmas', 'lista', { q, pagina }],
    queryFn: () => listarTurmas({ page: pagina, pageSize: TAMANHO_PAGINA, q }),
    placeholderData: keepPreviousData,
  });

  return (
    <section>
      <div className="cabecalho-pagina">
        <h2 className="titulo-pagina">Turmas</h2>
        <button type="button" className="btn" onClick={() => setAbrindo(true)}>
          Abrir turma
        </button>
      </div>

      {aviso && <Alerta tipo="sucesso">{aviso}</Alerta>}

      <div className="barra">
        <CampoBusca valor={q} aoBuscar={setBusca} placeholder="Buscar por disciplina ou professor" />
      </div>

      <ResultadoLista
        consulta={consulta}
        busca={q}
        aoLimparBusca={() => setBusca('')}
        aoMudarPagina={setPagina}
        vazio={{ titulo: 'Nenhuma turma aberta', descricao: 'Use “Abrir turma” para começar.' }}
      >
        {(itens) => (
          <div className="tabela-wrapper">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Disciplina</th>
                  <th>Professor</th>
                  <th>Vagas</th>
                  <th>Situação</th>
                  <th>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {itens.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.disciplina.codigo}</strong> · {t.disciplina.nome}
                    </td>
                    <td>{t.professor.nome}</td>
                    <td>
                      {t.ocupadas} / {t.vagas}
                    </td>
                    <td>
                      {t.disponiveis === 0 ? (
                        <span className="selo selo--alerta">Lotada</span>
                      ) : (
                        <span className="selo selo--ok">{t.disponiveis} livre(s)</span>
                      )}
                    </td>
                    <td className="tabela__acoes">
                      <button type="button" className="btn btn--secundario btn--pequeno" onClick={() => setEditando(t)}>
                        Alterar vagas
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ResultadoLista>

      {abrindo && <FormularioTurma aoFechar={() => setAbrindo(false)} aoSalvar={mostrar} />}
      {editando && <FormularioVagas turma={editando} aoFechar={() => setEditando(null)} aoSalvar={mostrar} />}
    </section>
  );
}