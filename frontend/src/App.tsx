import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { homeDoPerfil, RequireRole } from './auth/RequireRole';
import { AlunoLayout } from './layouts/AlunoLayout';
import { SecretariaLayout } from './layouts/SecretariaLayout';
import { LoginPage } from './pages/LoginPage';
import { NaoEncontrada } from './pages/NaoEncontrada';
import { Placeholder } from './pages/Placeholder';

function RaizRedirect() {
  const { usuario } = useAuth();
  return <Navigate to={usuario ? homeDoPerfil(usuario.perfil) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RaizRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireRole perfil="SECRETARIA" />}>
        <Route path="/secretaria" element={<SecretariaLayout />}>
          <Route index element={<Navigate to="disciplinas" replace />} />
          <Route path="disciplinas" element={<Placeholder titulo="Disciplinas" />} />
          <Route path="professores" element={<Placeholder titulo="Professores" />} />
          <Route path="turmas" element={<Placeholder titulo="Turmas" />} />
        </Route>
      </Route>

      <Route element={<RequireRole perfil="ALUNO" />}>
        <Route path="/aluno" element={<AlunoLayout />}>
          <Route index element={<Navigate to="ofertas" replace />} />
          <Route path="ofertas" element={<Placeholder titulo="Ofertas" />} />
          <Route path="matriculas" element={<Placeholder titulo="Minhas matrículas" />} />
          <Route path="progresso" element={<Placeholder titulo="Progresso" />} />
        </Route>
      </Route>

      <Route path="*" element={<NaoEncontrada />} />
    </Routes>
  );
}