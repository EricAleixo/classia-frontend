import { BACKEND } from './backend';
import { cookies, headers } from 'next/headers';
import { ComponentType } from 'react';
import { Seed } from './seed';

type Params = Record<string, string>;

export async function currentUser() {
  try {
    return JSON.parse((await cookies()).get('classia')?.value ?? 'null') as {
      accessToken: string;
      user: { role: string };
    } | null;
  } catch {
    return null;
  }
}

async function load(paths: string[]) {
  const s = await currentUser();
  if (!s) return {};
  // repassa o IP de quem pediu: sem isso o limite de requisições da API valeria para todos juntos
  const ip = (await headers()).get('x-forwarded-for');
  const found = await Promise.all(
    ['me', ...paths].map(async path => {
      try {
        const r = await fetch(`${BACKEND}/api/${path}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(4000),
          headers: {
            Authorization: `Bearer ${s.accessToken}`,
            ...(ip ? { 'X-Forwarded-For': ip } : {}),
          },
        });
        return r.ok ? [path, await r.json()] : null;
      } catch {
        return null;
      } // se falhar, o navegador busca de novo
    }),
  );
  return Object.fromEntries(found.filter(x => x !== null));
}

// página renderizada no servidor: busca os dados da rota e entrega à tela
export function ssr(
  paths: (params: Params, teacher: boolean) => string[] | Promise<string[]>,
  View: ComponentType,
) {
  return async function Page({ params }: { params: Promise<Params> }) {
    const role = (await currentUser())?.user.role;
    const data = await load(await paths(await params, !!role && role !== 'STUDENT'));
    return (
      <Seed value={data}>
        <View />
      </Seed>
    );
  };
}
