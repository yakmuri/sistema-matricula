import { lerSessao, limparSessao } from './session';

const BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let aoExpirar: (() => void) | null = null;
export function definirAoExpirarSessao(fn: (() => void) | null) {
  aoExpirar = fn;
}

type Query = Record<string, string | number | undefined | null>;

interface Opcoes {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
}

function montarUrl(caminho: string, query?: Query) {
  const params = new URLSearchParams();
  for (const [chave, valor] of Object.entries(query ?? {})) {
    if (valor !== undefined && valor !== null && valor !== '') params.set(chave, String(valor));
  }
  const texto = params.toString();
  return `${BASE_URL}${caminho}${texto ? `?${texto}` : ''}`;
}

export async function request<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const token = lerSessao()?.token;
  let resposta: Response;

  try {
    resposta = await fetch(montarUrl(caminho, opcoes.query), {
      method: opcoes.method ?? 'GET',
      headers: {
        ...(opcoes.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'REDE', 'Não foi possível conectar ao servidor');
  }

  if (resposta.status === 204) return undefined as T;

  const corpo = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    // 401 fora do login = sessão expirada ou inválida
    if (resposta.status === 401 && caminho !== '/auth/login') {
      limparSessao();
      aoExpirar?.();
    }
    throw new ApiError(
      resposta.status,
      corpo?.code ?? 'ERRO',
      corpo?.message ?? 'Erro inesperado',
      corpo?.details,
    );
  }
  return corpo as T;
}