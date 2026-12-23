'use client';
import { useCallback, useContext, useEffect, useState } from 'react';
import { SeedContext } from './seed';

export type Me = { id: string; name: string; role: 'ADMIN' | 'TEACHER' | 'STUDENT' };
// vazio: a API responde no mesmo endereço (rewrite do Next). Preenchido: o navegador fala direto com ela
const API = process.env.NEXT_PUBLIC_API_URL ?? '';
export type Session = { accessToken: string; refreshToken: string; user: Me };

export const session = (): Session | null => {
  try {
    const c = document.cookie.split('; ').find(x => x.startsWith('classia='));
    return c ? JSON.parse(decodeURIComponent(c.slice(8))) : null;
  } catch {
    return null;
  }
};

export const save = (s: unknown) => {
  document.cookie = `classia=${s ? encodeURIComponent(JSON.stringify(s)) : ''}; path=/; max-age=${s ? 604800 : 0}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`;
};

let renewing: Promise<boolean> | null = null;

function renew() {
  const used = session()?.refreshToken;
  return (renewing ??= fetch(`${API}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: used }),
  })
    .then(async r => {
      if (r.ok) save(await r.json());
      // outra aba (ou o servidor) pode ter renovado primeiro: aí a sessão nova vale
      else if (session()?.refreshToken === used) save(null);
      return !!session() && session()!.refreshToken !== used;
    })
    .finally(() => {
      renewing = null;
    }));
}

export async function api<T = any>(
  path: string,
  method = 'GET',
  body?: unknown,
  retry = true,
): Promise<T> {
  const form = body instanceof FormData;
  const token = session()?.accessToken;
  const r = await fetch(`${API}/api/` + path, {
    method,
    body: form ? body : body ? JSON.stringify(body) : undefined,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body && !form ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (r.status === 401 && retry && token) {
    if (await renew()) return api(path, method, body, false);
    location.href = '/';
  }
  const text = await r.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* resposta sem JSON */
  }
  if (!r.ok)
    throw new Error(
      [data?.message ?? 'Não foi possível concluir. Tente novamente.'].flat().join('. '),
    );
  return data;
}

export function useLoad<T = any>(path: string | null) {
  const seed = useContext(SeedContext);
  const [data, setData] = useState<T | undefined>(() => (path ? (seed[path] as T) : undefined));
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    if (path)
      api<T>(path).then(
        d => {
          setData(d);
          setError('');
        },
        e => setError(e.message),
      );
  }, [path]);
  useEffect(reload, [reload]);
  return { data, error, reload };
}

export async function upload(
  path: string,
  file: File,
  onProgress: (p: number) => void,
  fields: Record<string, string> = {},
) {
  await api('courses'); // renova o token antes de um envio demorado
  const body = new FormData();
  Object.entries(fields).forEach(([k, v]) => body.append(k, v));
  body.append('file', file);
  await new Promise<void>((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${API}/api/${path}`);
    x.setRequestHeader('Authorization', `Bearer ${session()?.accessToken}`);
    x.upload.onprogress = e => onProgress(Math.round((100 * e.loaded) / e.total));
    x.onload = () =>
      x.status < 300
        ? ok()
        : fail(new Error('Falha no envio. Confira o tipo e o tamanho do arquivo.'));
    x.onerror = () => fail(new Error('Sem conexão durante o envio.'));
    x.send(body);
  });
}
