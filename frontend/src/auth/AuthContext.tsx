import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { definirAoExpirarSessao, request } from '../api/http';
import { limparSessao, lerSessao, salvarSessao } from '../api/session';
import type { Usuario } from '../api/types';

interface RespostaLogin {
  accessToken: string;
  expiresIn: string;
  usuario: Usuario;
}

interface AuthContextValue {
  usuario: Usuario | null;
  sessaoExpirada: boolean;
  login: (username: string, password: string) => Promise<Usuario>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [usuario, setUsuario] = useState<Usuario | null>(() => lerSessao()?.usuario ?? null);
  const [sessaoExpirada, setSessaoExpirada] = useState(false);

  // Qualquer 401 da API derruba a sessão e leva ao login.
  useEffect(() => {
    definirAoExpirarSessao(() => {
      queryClient.clear();
      setUsuario(null);
      setSessaoExpirada(true);
    });
    return () => definirAoExpirarSessao(null);
  }, [queryClient]);

  const login = useCallback(async (username: string, password: string) => {
    const resposta = await request<RespostaLogin>('/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    salvarSessao({ token: resposta.accessToken, usuario: resposta.usuario });
    setSessaoExpirada(false);
    setUsuario(resposta.usuario);
    return resposta.usuario;
  }, []);

  const logout = useCallback(() => {
    limparSessao();
    queryClient.clear();
    setSessaoExpirada(false);
    setUsuario(null);
  }, [queryClient]);

  const valor = useMemo(
    () => ({ usuario, sessaoExpirada, login, logout }),
    [usuario, sessaoExpirada, login, logout],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return contexto;
}