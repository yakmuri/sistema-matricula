import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { mensagemDeErro } from '../../api/errors';
import { criarProfessor, listarProfessores } from '../../api/professores';
import { CampoBusca } from '../../components/CampoBusca';
import { Alerta } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { ResultadoLista } from '../../components/ResultadoLista';
import { useAviso } from '../../hooks/useAviso';
import { TAMANHO_PAGINA, useListaUrl } from '../../hooks/useListaUrl';

function FormularioProfessor({
  aoFechar,
  aoSalvar,
}: {
  aoFechar: () => void;
  aoSalvar: (mensagem: string) => void;
}) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');

  const mutacao = useMutation({
    mutationFn: criarProfessor,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['professores'] });
      aoSalvar('Professor cadastrado.');
      aoFechar();
    },
  });

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    mutacao.mutate({ nome: nome.trim(), email: email.trim() });
  }

  return (
    <Modal titulo="Novo professor" aoFechar={aoFechar}>
      <form className="modal__corpo" onSubmit={enviar}>
        {mutacao.isError && <Alerta tipo="erro">{mensagemDeErro(mutacao.error)}</Alerta>}
        <label className="campo">
          <span>Nome</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={150} required autoFocus />
        </label>
        <label className="campo">
          <span>E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={150} required />
        </label>
        <div className="modal__acoes">
          <button type="button" className="btn btn--secundario" onClick={aoFechar}>
            Cancelar
          </button>
          <button type="submit" className="btn" disabled={!nome.trim() || !email.trim() || mutacao.isPending}>
            {mutacao.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ProfessoresPage() {
  const { q, pagina, setBusca, setPagina } = useListaUrl();
  const { aviso, mostrar } = useAviso();
  const [abrindo, setAbrindo] = useState(false);

  const consulta = useQuery({
    queryKey: ['professores', 'lista', { q, pagina }],
    queryFn: () => listarProfessores({ page: pagina, pageSize: TAMANHO_PAGINA, q }),
    placeholderData: keepPreviousData,
  });

  return (
    <section>
      <div className="cabecalho-pagina">
        <h2 className="titulo-pagina">Professores</h2>
        <button type="button" className="btn" onClick={() => setAbrindo(true)}>
          Novo professor
        </button>
      </div>

      {aviso && <Alerta tipo="sucesso">{aviso}</Alerta>}

      <div className="barra">
        <CampoBusca valor={q} aoBuscar={setBusca} placeholder="Buscar por nome ou e-mail" />
      </div>

      <ResultadoLista
        consulta={consulta}
        busca={q}
        aoLimparBusca={() => setBusca('')}
        aoMudarPagina={setPagina}
        vazio={{ titulo: 'Nenhum professor cadastrado', descricao: 'Use “Novo professor” para começar.' }}
      >
        {(itens) => (
          <div className="tabela-wrapper">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.nome}</strong>
                    </td>
                    <td>{p.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ResultadoLista>

      {abrindo && <FormularioProfessor aoFechar={() => setAbrindo(false)} aoSalvar={mostrar} />}
    </section>
  );
}