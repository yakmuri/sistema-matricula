import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Perfil } from '../api/types';
import { useAuth } from './AuthContext';

export const homeDoPerfil = (perfil: Perfil) =>
  perfil === 'SECRETARIA' ? '/secretaria' : '/aluno';

// Sem sessão -> login. Perfil errado -> a própria área do usuário.
export function RequireRole({ perfil }: { perfil: Perfil }) {
  const { usuario } = useAuth();
  const local = useLocation();

  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  if (usuario.perfil !== perfil) return <Navigate to={homeDoPerfil(usuario.perfil)} replace />;
  return <Outlet />;
}
