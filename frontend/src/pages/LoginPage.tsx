import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { mensagemDeErro } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { homeDoPerfil } from '../auth/RequireRole';
import { Alerta } from '../components/Feedback';

export function LoginPage() {
  const { usuario, sessaoExpirada, login } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={homeDoPerfil(usuario.perfil)} replace />;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const logado = await login(username.trim(), password);
      const destino = (local.state as { de?: string } | null)?.de;
      const home = homeDoPerfil(logado.perfil);
      // Só volta à página anterior se ela pertence à área do perfil que entrou.
      navegar(destino?.startsWith(home) ? destino : home, { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="login">
      <form className="cartao login__form" onSubmit={enviar} noValidate>
        <h1 className="marca">Sistema de Matrícula</h1>

        {sessaoExpirada && !erro && <Alerta tipo="aviso">Sua sessão expirou. Entre novamente.</Alerta>}
        {erro && <Alerta tipo="erro">{erro}</Alerta>}

        <label className="campo">
          <span>Usuário</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            required
            autoFocus
          />
        </label>
        <label className="campo">
          <span>Senha</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        <button type="submit" className="btn" disabled={enviando || !username.trim() || !password}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}