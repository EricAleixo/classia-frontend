'use client';
import { Button } from '@/components/motion';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useContext, useEffect, useState } from 'react';
import { SeedContext } from '@/lib/seed';
import { Me, api, session, useLoad } from '@/lib/api';
import { Cover } from '@/components/cards';
import Auth from '@/components/auth';
import { Failure, Loading, PageHeader, Shell } from '@/components/ui';
import { toast } from '@/components/toast';

export default function Page() {
  const seeded = !!useContext(SeedContext).me;
  const [local, setLocal] = useState(false);
  useEffect(() => setLocal(!!session()), []);
  return seeded || local ? <Shell>{me => <Invite me={me} />}</Shell> : <Auth invite />;
}

function Invite({ me }: { me: Me }) {
  const { code } = useParams<{ code: string }>();
  if (me.role !== 'STUDENT')
    return (
      <>
        <PageHeader title="Convite de turma" />
        <p className="note">
          Este link é para alunos. Você está numa conta de professor ou administrador.
        </p>
      </>
    );
  return <Ask code={code} />;
}

function Ask({ code }: { code: string }) {
  const { data, error, reload } = useLoad(`classrooms/invite/${encodeURIComponent(code)}`);
  const [busy, setBusy] = useState(false);
  if (!data) return error ? <Failure message={error} retry={reload} /> : <Loading count={1} />;
  const ask = () => {
    setBusy(true);
    api('classrooms/join', 'POST', { code })
      .then(
        () => toast('Pedido enviado.'),
        e => toast(e.message, false),
      )
      .finally(() => {
        setBusy(false);
        reload();
      });
  };
  return (
    <>
      <div className={`card !p-0 overflow-hidden w-full max-w-lg mx-auto md:mt-8`}>
        <Cover course={{ id: data.name }} className="h-36" />
        <div className="grid gap-4 p-6">
          <div>
            <p className="text-sm text-muted">Você foi convidado para a turma</p>
            <h1 className="break-words">{data.name}</h1>
            <p className="text-muted mt-1">Professor(a): {data.teacher}</p>
          </div>
          {data.description && <p>{data.description}</p>}
          {data.status === 'MEMBER' ? (
            <>
              <p className="note">Você já faz parte desta turma.</p>
              <Link href={`/turmas/${data.id}`} className="btn">
                Abrir turma
              </Link>
            </>
          ) : data.status === 'PENDING' ? (
            <>
              <p className="note">Pedido enviado. Aguarde o professor aprovar.</p>
              <Link href="/turmas" className="btn ghost">
                Ver minhas turmas
              </Link>
            </>
          ) : data.full ? (
            <p className="note bad">Esta turma está lotada. Fale com o professor.</p>
          ) : (
            <Button className="btn" disabled={busy} onClick={ask}>
              {busy ? 'Enviando…' : 'Pedir para entrar'}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
