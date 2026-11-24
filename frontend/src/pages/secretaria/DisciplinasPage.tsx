import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { listarDisciplinas, type Disciplina } from '../../api/disciplinas';
import { CampoBusca } from '../../components/CampoBusca';
import { Alerta } from '../../components/Feedback';
import { ResultadoLista } from '../../components/ResultadoLista';
import { useAviso } from '../../hooks/useAviso';
import { TAMANHO_PAGINA, useListaUrl } from '../../hooks/useListaUrl';
import { FormularioDisciplina } from './FormularioDisciplina';

export function DisciplinasPage() {
  const { q, pagina, setBusca, setPagina } = useListaUrl();
  const { aviso, mostrar } = useAviso();
  const [edicao, setEdicao] = useState<Disciplina | 'nova' | null>(null);

  const consulta = useQuery({
    queryKey: ['disciplinas', 'lista', { q, pagina }],
    queryFn: () => listarDisciplinas({ page: pagina, pageSize: TAMANHO_PAGINA, q }),
    placeholderData: keepPreviousData,
  });

  return (
    <section>
      <div className="cabecalho-pagina">
        <h2 className="titulo-pagina">Disciplinas</h2>
        <button type="button" className="btn" onClick={() => setEdicao('nova')}>
          Nova disciplina
        </button>
      </div>

      {aviso && <Alerta tipo="sucesso">{aviso}</Alerta>}

      <div className="barra">
        <CampoBusca valor={q} aoBuscar={setBusca} placeholder="Buscar por código ou nome" />
      </div>

      <ResultadoLista
        consulta={consulta}
        busca={q}
        aoLimparBusca={() => setBusca('')}
        aoMudarPagina={setPagina}
        vazio={{ titulo: 'Nenhuma disciplina cadastrada', descricao: 'Use “Nova disciplina” para começar.' }}
      >
        {(itens) => (
          <div className="tabela-wrapper">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nome</th>
                  <th>CH</th>
                  <th>Pré-requisitos</th>
                  <th>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {itens.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>{d.codigo}</strong>
                    </td>
                    <td>{d.nome}</td>
                    <td>{d.cargaHoraria}h</td>
                    <td>
                      {d.prerequisitos.length ? (
                        <div className="chips">
                          {d.prerequisitos.map((p) => (
                            <span key={p.id} className="chip" title={p.nome}>
                              {p.codigo}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="dica">Nenhum</span>
                      )}
                    </td>
                    <td className="tabela__acoes">
                      <button type="button" className="btn btn--secundario btn--pequeno" onClick={() => setEdicao(d)}>
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ResultadoLista>

      {edicao && (
        <FormularioDisciplina
          disciplina={edicao === 'nova' ? undefined : edicao}
          aoFechar={() => setEdicao(null)}
          aoSalvar={mostrar}
        />
      )}
    </section>
  );
}