import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function SecretariaLayout() {
  const { usuario, logout } = useAuth();
  return (
    <div className="shell-desktop">
      <aside className="sidebar">
        <h1 className="marca">Matrícula</h1>
        <p className="sidebar__papel">Secretaria de Graduação</p>
        <nav aria-label="Principal">
          <NavLink to="/secretaria/disciplinas">Disciplinas</NavLink>
          <NavLink to="/secretaria/professores">Professores</NavLink>
          <NavLink to="/secretaria/turmas">Turmas</NavLink>
        </nav>
        <div className="sidebar__rodape">
          <span>{usuario?.username}</span>
          <button type="button" className="btn btn--secundario" onClick={logout}>
            Sair
          </button>
        </div>
      </aside>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  );
}