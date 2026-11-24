import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mensagemDeErro } from '../../api/errors';
import { matricularEm } from '../../api/matriculas';
import { listarOfertas, type MotivoBloqueio, type Oferta } from '../../api/ofertas';
import { CampoBusca } from '../../components/CampoBusca';
import { ClassificacaoSelo } from '../../components/ClassificacaoSelo';
import { Alerta } from '../../components/Feedback';
import { ResultadoLista } from '../../components/ResultadoLista';
import { useAviso } from '../../hooks/useAviso';
import { TAMANHO_PAGINA, useListaUrl } from '../../hooks/useListaUrl';

const MOTIVOS: Record<MotivoBloqueio, string> = {
  JA_APROVADO: 'Você já foi aprovado nesta disciplina.',
  MATRICULA_DUPLICADA: 'Você já está matriculado nesta disciplina.',
  PREREQUISITO_PENDENTE: 'Pré-requisitos pendentes.',
  TURMA_LOTADA: 'Turma lotada.',
};

export function OfertasPage() {
  const { q, pagina, setBusca, setPagina } = useListaUrl();
  const queryClient = useQueryClient();
  const { aviso, mostrar } = useAviso();

  const consulta = useQuery({
    queryKey: ['ofertas', 'lista', { q, pagina }],
    queryFn: () => listarOfertas({ page: pagina, pageSize: TAMANHO_PAGINA, q }),
    placeholderData: keepPreviousData,
  });

  const matricular = useMutation({
    mutationFn: (oferta: Oferta) => matricularEm(oferta.id),
    onSuccess: (_resposta, oferta) => mostrar(`Matrícula realizada em ${oferta.disciplina.codigo}.`),
    // Atualiza as telas mesmo quando a matrícula é recusada (ex.: a turma lotou no meio tempo).
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ofertas'] }),
        queryClient.invalidateQueries({ queryKey: ['matriculas'] }),
        queryClient.invalidateQueries({ queryKey: ['progresso'] }),
      ]),
  });

  function pedirMatricula(oferta: Oferta) {
    mostrar(null);
    matricular.mutate(oferta);
  }

  return (
    <section>
      <h2 className="titulo-pagina">Ofertas do semestre</h2>

      {aviso && <Alerta tipo="sucesso">{aviso}</Alerta>}
      {matricular.isError && <Alerta tipo="erro">{mensagemDeErro(matricular.error)}</Alerta>}

      <div className="barra">
        <CampoBusca valor={q} aoBuscar={setBusca} placeholder="Buscar disciplina ou professor" />
      </div>

      <ResultadoLista
        consulta={consulta}
        busca={q}
        aoLimparBusca={() => setBusca('')}
        aoMudarPagina={(n) => {
          setPagina(n);
          window.scrollTo({ top: 0 });
        }}
        vazio={{ titulo: 'Nenhuma turma aberta neste semestre' }}
      >
        {(itens) => (
          <ul className="cartoes">
            {itens.map((o) => {
              const enviando = matricular.isPending && matricular.variables?.id === o.id;
              return (
                <li key={o.id} className="cartao oferta">
                  <div className="oferta__topo">
                    <span>
                      <strong>{o.disciplina.codigo}</strong> · {o.disciplina.cargaHoraria}h
                    </span>
                    <ClassificacaoSelo valor={o.classificacao} />
                  </div>

                  <h3 className="oferta__nome">{o.disciplina.nome}</h3>
                  <p className="dica">Prof. {o.professor.nome}</p>

                  {o.prerequisitos.length > 0 && (
                    <div className="oferta__prereq">
                      <span className="dica">Pré-requisitos:</span>
                      <div className="chips">
                        {o.prerequisitos.map((p) => (
                          <span
                            key={p.id}
                            className={p.cumprido ? 'chip chip--ok' : 'chip chip--pendente'}
                            title={p.nome}
                          >
                            {p.codigo} {p.cumprido ? '✓' : '(pendente)'}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className={o.disponiveis === 0 ? 'oferta__vagas oferta__vagas--cheia' : 'oferta__vagas'}>
                    {o.disponiveis === 0
                      ? `Lotada (${o.vagas} vagas)`
                      : `${o.disponiveis} de ${o.vagas} vagas disponíveis`}
                  </p>

                  <button
                    type="button"
                    className="btn oferta__acao"
                    disabled={!o.podeMatricular || matricular.isPending}
                    onClick={() => pedirMatricula(o)}
                  >
                    {enviando ? 'Matriculando...' : 'Matricular'}
                  </button>
                  {o.motivoBloqueio && <p className="dica oferta__motivo">{MOTIVOS[o.motivoBloqueio]}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </ResultadoLista>
    </section>
  );
}