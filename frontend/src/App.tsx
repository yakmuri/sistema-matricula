import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { homeDoPerfil, RequireRole } from './auth/RequireRole';
import { AlunoLayout } from './layouts/AlunoLayout';
import { SecretariaLayout } from './layouts/SecretariaLayout';
import { LoginPage } from './pages/LoginPage';
import { NaoEncontrada } from './pages/NaoEncontrada';
import { DisciplinasPage } from './pages/secretaria/DisciplinasPage';
import { ProfessoresPage } from './pages/secretaria/ProfessoresPage';
import { TurmasPage } from './pages/secretaria/TurmasPage';
import { MatriculasPage } from './pages/aluno/MatriculasPage';
import { OfertasPage } from './pages/aluno/OfertasPage';
import { ProgressoPage } from './pages/aluno/ProgressoPage';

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
          <Route path="disciplinas" element={<DisciplinasPage />} />
          <Route path="professores" element={<ProfessoresPage />} />
          <Route path="turmas" element={<TurmasPage />} />
        </Route>
      </Route>

      <Route element={<RequireRole perfil="ALUNO" />}>
        <Route path="/aluno" element={<AlunoLayout />}>
          <Route index element={<Navigate to="ofertas" replace />} />
          <Route path="ofertas" element={<OfertasPage />} />
          <Route path="matriculas" element={<MatriculasPage />} />
          <Route path="progresso" element={<ProgressoPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NaoEncontrada />} />
    </Routes>
  );
}