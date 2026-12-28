'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Download, FolderOpen, Search } from 'lucide-react';
import { useLoad } from '@/lib/api';
import { norm, plural, size } from '@/lib/format';
import { FileChip } from '@/components/cards';
import { Button } from '@/components/motion';
import Select from '@/components/select';
import { Empty, Failure, Loading, PageHeader, Panel, Shell } from '@/components/ui';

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
      <PageHeader
        title="Materiais"
        subtitle="Apostilas, listas e arquivos de apoio, separados por curso."
      />
      {error && <Failure message={error} retry={reload} />}
      {!list ? (
        !error && <Loading />
      ) : data!.length === 0 ? (
        <Empty icon={FolderOpen}>
          Nenhum material ainda. Os arquivos são enviados dentro de cada aula.
        </Empty>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              className="field !w-auto flex-1 min-w-48 max-w-md"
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
              icon={Search}
              action={
                <Button className="btn ghost" onClick={clear}>
                  Limpar filtros
                </Button>
              }
            >
              Nada encontrado.
            </Empty>
          ) : (
            [...new Set(list.map(m => m.course as string))].map(title => {
              const files = list.filter(m => m.course === title);
              return (
                <Panel
                  key={title}
                  title={title}
                  action={
                    <span className="text-sm text-muted">
                      {plural(files.length, 'arquivo', 'arquivos')}
                    </span>
                  }
                >
                  <ul className="rows">
                    {files.map(m => (
                      <li key={m.id} className="row">
                        <FileChip name={m.name} />
                        <span className="min-w-0 mr-auto">
                          <a
                            href={m.url}
                            target="_blank"
                            className="font-semibold break-all hover:underline"
                          >
                            {m.name}
                          </a>
                          <span className="block text-sm text-muted">
                            Aula:{' '}
                            <Link href={`/aulas/${m.lessonId}`} className="hover:underline">
                              {m.lesson}
                            </Link>
                          </span>
                        </span>
                        <span className="text-sm text-muted whitespace-nowrap max-sm:hidden">
                          {size(m.size)}
                        </span>
                        <a
                          href={m.url}
                          target="_blank"
                          className="icon-btn text-primary"
                          aria-label={`Abrir ${m.name}`}
                        >
                          <Download size={18} />
                        </a>
                      </li>
                    ))}
                  </ul>
                </Panel>
              );
            })
          )}
        </>
      )}
    </>
  );
}
