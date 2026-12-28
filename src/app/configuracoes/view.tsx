'use client';
import { LogOut, Moon, Sun } from 'lucide-react';
import { api, save, session } from '@/lib/api';
import { logout } from '@/lib/me';
import { setPref, usePref } from '@/lib/prefs';
import { Button } from '@/components/motion';
import { Form, PageHeader, Panel, Shell } from '@/components/ui';

export default function Page() {
  return <Shell>{() => <SettingsPage />}</Shell>;
}

function SettingsPage() {
  const dark = usePref('tema') === 'dark';
  const rail = usePref('menu-recolhido') === '1';
  const still = usePref('sem-animacao') === '1';
  return (
    <>
      <PageHeader
        title="Configurações"
        subtitle="Aparência e segurança. As preferências de aparência valem neste navegador."
      />
      <div className="grid gap-5 items-start lg:grid-cols-2">
        <Panel title="Aparência">
          <div className="panel-body grid gap-3">
            <div className="grid grid-cols-2 gap-3" role="group" aria-label="Tema">
              {(
                [
                  ['light', 'Claro', Sun, '#f3f6f4', '#ffffff'],
                  ['dark', 'Escuro', Moon, '#0b1411', '#1a2c25'],
                ] as const
              ).map(([v, label, Icon, bg, card]) => {
                const on = (v === 'dark') === dark;
                return (
                  <Button
                    key={label}
                    aria-pressed={on}
                    onClick={() => setPref('tema', v)}
                    className={`cursor-pointer rounded-xl border-2 p-3 grid gap-2 text-left ${on ? 'border-primary' : 'border-border'}`}
                  >
                    <span
                      aria-hidden
                      className="flex h-24 rounded-lg overflow-hidden border border-border"
                      style={{ background: bg }}
                    >
                      <span className="w-1/5 bg-[#0f3b30]" />
                      <span className="flex-1 grid gap-1.5 content-center p-2.5">
                        <span className="block h-2 w-1/2 rounded-full bg-[#1f8a6a]" />
                        <span className="block h-9 rounded-md" style={{ background: card }} />
                      </span>
                    </span>
                    <span className="flex items-center gap-2 font-semibold">
                      <Icon size={17} />
                      {label}
                    </span>
                  </Button>
                );
              })}
            </div>
            <label className="switch">
              Recolher o menu lateral (só ícones)
              <input
                type="checkbox"
                role="switch"
                checked={rail}
                onChange={e => setPref('menu-recolhido', e.target.checked ? '1' : '')}
              />
            </label>
            <label className="switch">
              Reduzir animações
              <input
                type="checkbox"
                role="switch"
                checked={still}
                onChange={e => setPref('sem-animacao', e.target.checked ? '1' : '')}
              />
            </label>
          </div>
        </Panel>
        <div className="grid gap-5 min-w-0">
          <Panel title="Alterar senha">
            <div className="panel-body">
              <Form
                compact
                submit="Alterar senha"
                done="Senha alterada."
                onSubmit={async d => {
                  if (d.get('next') !== d.get('again'))
                    throw new Error('A confirmação não é igual à nova senha.');
                  if (!session()) return;
                  save(
                    await api('auth/password', 'POST', {
                      current: d.get('current'),
                      next: d.get('next'),
                    }),
                  );
                }}
              >
                <label>
                  Senha atual
                  <input
                    name="current"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="field"
                  />
                </label>
                <label>
                  Nova senha
                  <input
                    name="next"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="field"
                  />
                </label>
                <label>
                  Confirme a nova senha
                  <input
                    name="again"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="field"
                  />
                </label>
              </Form>
            </div>
          </Panel>
          <Panel title="Sessão">
            <div className="panel-body flex flex-wrap items-center justify-between gap-3">
              <p className="text-muted">Sair da conta neste navegador.</p>
              <Button className="btn danger" onClick={logout}>
                <LogOut size={17} />
                Sair
              </Button>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
