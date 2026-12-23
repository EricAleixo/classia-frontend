'use client';
import { useState } from 'react';
import { useLoad } from '@/lib/api';
import { norm, plural } from '@/lib/format';
import { MaterialCards } from '@/components/cards';
import { Button } from '@/components/motion';
import Select from '@/components/select';
import { Empty, Failure, Loading, PageHeader, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{() => <Materials />}</Shell>;
}

function Materials() {
  const { data, error, reload } = useLoad<any[]>('materials');
  const [q, setQ] = useState('');
  const [course, setCourse] = useState('');
  const list = data?.filter(
    m =>
      (!course || m.course === course) &&
      norm(`${m.name} ${m.lesson} ${m.course}`).includes(norm(q)),
  );
  const clear = () => {
    setQ('');
    setCourse('');
  };
  return (
    <>
      <PageHeader title="Materiais" subtitle="Arquivos enviados nas aulas." />
      {error && <Failure message={error} retry={reload} />}
      {!list ? (
        !error && <Loading />
      ) : data!.length === 0 ? (
        <Empty>Nenhum material ainda. Os arquivos são enviados dentro de cada aula.</Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              className="field !w-auto flex-1 min-w-48"
              aria-label="Filtrar materiais"
              placeholder="Filtrar por arquivo ou aula"
              value={q}
              onChange={e => setQ(e.target.value)}
            />
            <Select
              float
              label="Curso"
              className="min-w-52"
              value={course}
              onChange={setCourse}
              options={[
                { value: '', label: 'Todos os cursos' },
                ...[...new Set<string>(data!.map(m => m.course))].map(c => ({
                  value: c,
                  label: c,
                })),
              ]}
            />
            <span className="text-sm text-muted" role="status">
              {plural(list.length, 'arquivo', 'arquivos')}
            </span>
          </div>
          {list.length === 0 ? (
            <Empty
              action={
                <Button className="btn ghost" onClick={clear}>
                  Limpar filtros
                </Button>
              }
            >
              Nada encontrado.
            </Empty>
          ) : (
            <MaterialCards list={list} />
          )}
        </>
      )}
    </>
  );
}
