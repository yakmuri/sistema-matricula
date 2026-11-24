import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function AlunoLayout() {
  const { usuario, logout } = useAuth();
  return (
    <div className="shell-mobile">
      <header className="topo">
        <h1 className="marca">Matrícula</h1>
        <div className="topo__usuario">
          <span>{usuario?.username}</span>
          <button type="button" className="btn btn--secundario btn--pequeno" onClick={logout}>
            Sair
          </button>
        </div>
      </header>
      <main className="conteudo conteudo--mobile">
        <Outlet />
      </main>
      <nav className="abas" aria-label="Principal">
        <NavLink to="/aluno/ofertas">Ofertas</NavLink>
        <NavLink to="/aluno/matriculas">Matrículas</NavLink>
        <NavLink to="/aluno/progresso">Progresso</NavLink>
      </nav>
    </div>
  );
}