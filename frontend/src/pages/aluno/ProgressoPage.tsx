import { useQuery } from '@tanstack/react-query';
import { obterProgresso, type GrupoProgresso } from '../../api/progresso';
import { Alerta, Carregando, EstadoErro } from '../../components/Feedback';

function CartaoGrupo({ titulo, grupo }: { titulo: string; grupo: GrupoProgresso }) {
  const emAndamento =
    grupo.exigida > 0
      ? Math.max(0, Math.min(100 - grupo.percentual, Math.round((grupo.emCurso / grupo.exigida) * 100)))
      : 0;
  const percentual = grupo.percentual.toLocaleString('pt-BR');

  return (
    <li className="cartao grupo">
      <div className="grupo__topo">
        <h3>{titulo}</h3>
        <strong>{percentual}%</strong>
      </div>

      <div
        className="barra-progresso"
        role="progressbar"
        aria-label={`${titulo}: ${percentual}% concluído`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={grupo.percentual}
      >
        <div className="barra-progresso__feito" style={{ width: `${grupo.percentual}%` }} />
        <div className="barra-progresso__andamento" style={{ width: `${emAndamento}%` }} />
      </div>

      <dl className="grupo__numeros">
        <div>
          <dt>Exigida</dt>
          <dd>{grupo.exigida}h</dd>
        </div>
        <div>
          <dt>Integralizada</dt>
          <dd>{grupo.integralizada}h</dd>
        </div>
        <div>
          <dt>Em curso</dt>
          <dd>{grupo.emCurso}h</dd>
        </div>
        <div>
          <dt>Falta</dt>
          <dd>{grupo.falta}h</dd>
        </div>
      </dl>
    </li>
  );
}

export function ProgressoPage() {
  const consulta = useQuery({ queryKey: ['progresso'], queryFn: obterProgresso });

  if (consulta.isPending) return <Carregando />;
  if (consulta.isError) {
    return <EstadoErro erro={consulta.error} aoTentarNovamente={() => consulta.refetch()} />;
  }

  const p = consulta.data;
  return (
    <section>
      <h2 className="titulo-pagina">Progresso</h2>
      <p className="dica progresso__curso">{p.curso.nome}</p>

      {p.concluido ? (
        <Alerta tipo="sucesso">Parabéns! Você cumpriu toda a carga horária exigida pelo curso.</Alerta>
      ) : (
        <Alerta tipo="aviso">
          Faltam <strong>{p.faltaTotal}h</strong> para concluir o curso.
        </Alerta>
      )}

      <ul className="cartoes">
        <CartaoGrupo titulo="Obrigatórias" grupo={p.obrigatorias} />
        <CartaoGrupo titulo="Eletivas de perfil" grupo={p.perfil} />
        <CartaoGrupo titulo="Eletivas livres" grupo={p.livres} />
      </ul>

      <p className="dica legenda">
        <span className="legenda__marca legenda__marca--feito" /> Integralizada
        <span className="legenda__marca legenda__marca--andamento" /> Em curso
      </p>
    </section>
  );
}
