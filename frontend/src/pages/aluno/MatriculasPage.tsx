import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { mensagemDeErro } from '../../api/errors';
import { cancelarMatricula, listarMatriculas, type Matricula } from '../../api/matriculas';
import { ClassificacaoSelo } from '../../components/ClassificacaoSelo';
import { ConfirmarModal } from '../../components/ConfirmarModal';
import { Alerta, Carregando, EstadoErro, EstadoVazio } from '../../components/Feedback';
import { useAviso } from '../../hooks/useAviso';

export function MatriculasPage() {
  const queryClient = useQueryClient();
  const { aviso, mostrar } = useAviso();
  const [alvo, setAlvo] = useState<Matricula | null>(null);

  const consulta = useQuery({ queryKey: ['matriculas'], queryFn: listarMatriculas });

  const cancelar = useMutation({
    mutationFn: (matricula: Matricula) => cancelarMatricula(matricula.id),
    onSuccess: (_resposta, matricula) => {
      mostrar(`Matrícula em ${matricula.disciplina.codigo} cancelada.`);
      setAlvo(null);
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['matriculas'] }),
        queryClient.invalidateQueries({ queryKey: ['ofertas'] }),
        queryClient.invalidateQueries({ queryKey: ['progresso'] }),
      ]),
  });

  function fechar() {
    cancelar.reset();
    setAlvo(null);
  }

  let conteudo;
  if (consulta.isPending) {
    conteudo = <Carregando />;
  } else if (consulta.isError) {
    conteudo = <EstadoErro erro={consulta.error} aoTentarNovamente={() => consulta.refetch()} />;
  } else if (consulta.data.data.length === 0) {
    conteudo = (
      <EstadoVazio
        titulo="Você não tem matrículas ativas"
        descricao="Escolha turmas na aba Ofertas."
      />
    );
  } else {
    conteudo = (
      <ul className="cartoes">
        {consulta.data.data.map((m) => (
          <li key={m.id} className="cartao oferta">
            <div className="oferta__topo">
              <span>
                <strong>{m.disciplina.codigo}</strong> · {m.disciplina.cargaHoraria}h
              </span>
              <ClassificacaoSelo valor={m.classificacao} />
            </div>
            <h3 className="oferta__nome">{m.disciplina.nome}</h3>
            <p className="dica">Prof. {m.professor.nome}</p>
            <button type="button" className="btn btn--secundario oferta__acao" onClick={() => setAlvo(m)}>
              Cancelar matrícula
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section>
      <h2 className="titulo-pagina">Minhas matrículas</h2>
      {aviso && <Alerta tipo="sucesso">{aviso}</Alerta>}
      {conteudo}

      {alvo && (
        <ConfirmarModal
          titulo="Cancelar matrícula"
          rotuloConfirmar="Cancelar matrícula"
          enviando={cancelar.isPending}
          erro={cancelar.isError ? mensagemDeErro(cancelar.error) : null}
          aoConfirmar={() => cancelar.mutate(alvo)}
          aoFechar={fechar}
        >
          <p>
            Deseja cancelar sua matrícula em{' '}
            <strong>
              {alvo.disciplina.codigo} · {alvo.disciplina.nome}
            </strong>
            ? A vaga voltará para a turma.
          </p>
        </ConfirmarModal>
      )}
    </section>
  );
}