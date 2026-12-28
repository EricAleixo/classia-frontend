'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FormEvent, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CloudUpload,
  FolderOpen,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Radio,
  Settings,
  Sun,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { upload } from '@/lib/api';
import { Profile, logout, useMe } from '@/lib/me';
import { setPref, usePref } from '@/lib/prefs';
import { Avatar, Button, Motion, useEnter } from './motion';
import Search from './search';
import Notifications from './notifications';
import Dialog, { Close } from './dialog';
import { toast } from './toast';

export const Logo = () => (
  <>
    <img src="/horizontal-principal.svg" alt="Classia" className="h-9 dark:hidden" />
    <img src="/horizontal-escuro.svg" alt="Classia" className="hidden h-9 dark:block" />
  </>
);

const links = {
  painel: ['/', 'Início', LayoutDashboard, []],
  cursos: ['/cursos', 'Cursos', BookOpen, ['/cursos', '/aulas']],
  turmas: ['/turmas', 'Turmas', Users, ['/turmas']],
  atividades: ['/atividades', 'Atividades', ClipboardList, ['/atividades']],
  materiais: ['/materiais', 'Materiais', FolderOpen, ['/materiais']],
  calendario: ['/calendario', 'Calendário', CalendarDays, ['/calendario']],
  aoVivo: ['/ao-vivo', 'Ao vivo', Radio, ['/ao-vivo']],
  perfil: ['/perfil', 'Meu perfil', UserRound, ['/perfil']],
  ajustes: ['/configuracoes', 'Configurações', Settings, ['/configuracoes']],
} as const;

const sections = [
  ['', [links.painel]],
  ['Aprendizado', [links.cursos, links.turmas, links.atividades, links.materiais]],
  ['Agenda', [links.calendario, links.aoVivo]],
] as const;

type NavLink = (typeof links)[keyof typeof links];

export const roles = { ADMIN: 'Administrador', TEACHER: 'Professor', STUDENT: 'Aluno' };

const active = (path: string, [href, , , under]: NavLink) =>
  path === href || under.some(p => path.startsWith(p));

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const item = (link: NavLink) => {
    const [href, label, Icon] = link;
    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        aria-current={active(path, link) ? 'page' : undefined}
        aria-label={label}
        title={label}
        className="nav"
      >
        <Icon size={20} />
        <span className="label">{label}</span>
      </Link>
    );
  };
  return (
    <>
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center h-16 flex-none pl-5"
        aria-label="Classia, ir para o início"
      >
        <img src="/icon-mark.svg" alt="" className="size-9 flex-none" />
        <span className="label ml-2 font-display font-bold text-[1.45rem] tracking-tight text-white">
          classia
        </span>
      </Link>
      <nav aria-label="Principal" className="grid">
        {sections.map(([title, items]) => (
          <div
            key={title}
            role="group"
            aria-label={title || 'Início'}
            className="nav-section border-white/10 not-first:border-t"
          >
            {title && (
              <p aria-hidden className="nav-title label">
                {title}
              </p>
            )}
            {items.map(item)}
          </div>
        ))}
      </nav>
      <nav aria-label="Conta" className="mt-auto nav-section border-t border-white/10 max-md:pb-6">
        {item(links.perfil)}
        {item(links.ajustes)}
      </nav>
    </>
  );
}

function UserMenu({ me }: { me: Profile }) {
  const [open, setOpen] = useState(false);
  const dark = usePref('tema') === 'dark';
  const root = useRef<HTMLDivElement>(null);
  const item = 'option justify-start!';
  return (
    <div
      ref={root}
      className="relative"
      onBlur={e => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <Button
        className="flex items-center gap-2 cursor-pointer rounded-full p-1 pr-2 hover:bg-secondary"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu da conta"
        onClick={() => setOpen(!open)}
      >
        <Avatar name={me.name} url={me.avatarUrl} />
        <span className="hidden sm:block text-left leading-tight">
          <b className="block max-w-40 truncate">{me.name.split(' ')[0]}</b>
          <span className="text-xs text-muted">{roles[me.role]}</span>
        </span>
        <ChevronDown size={16} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="popover absolute right-0 top-full mt-2 w-60 z-40 origin-top-right"
          >
            <div className="px-3 py-2 border-b border-border mb-1">
              <b className="block truncate">{me.name}</b>
              <span className="block truncate text-xs text-muted">{me.email}</span>
            </div>
            <Link role="menuitem" href="/perfil" className={item}>
              <UserRound size={17} />
              Meu perfil
            </Link>
            <Link role="menuitem" href="/configuracoes" className={item}>
              <Settings size={17} />
              Configurações
            </Link>
            <button
              role="menuitem"
              className={item}
              onClick={() => setPref('tema', dark ? 'light' : 'dark')}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
              {dark ? 'Usar tema claro' : 'Usar tema escuro'}
            </button>
            <button role="menuitem" className={item} onClick={logout}>
              <LogOut size={17} />
              Sair
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Shell({ children }: { children: (me: Profile) => ReactNode }) {
  const me = useMe();
  const [drawer, setDrawer] = useState(false);
  const rail = usePref('menu-recolhido') === '1';
  const path = usePathname();
  const enter = useEnter({ opacity: 0, y: 10 });
  useEffect(() => {
    setDrawer(false);
  }, [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false);
    };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, []);
  if (!me)
    return (
      <div className="p-8">
        <Loading />
      </div>
    );
  return (
    <Motion>
      <div className="min-h-screen">
        <a
          href="#conteudo"
          className="btn sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          Pular para o conteúdo
        </a>
        <aside className="sidebar hidden md:flex flex-col" data-rail={rail}>
          <Nav />
        </aside>
        <AnimatePresence>
          {drawer && (
            <div className="md:hidden">
              <motion.button
                aria-label="Fechar menu"
                className="fixed inset-0 z-30 bg-black/60"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawer(false)}
              />
              <motion.aside
                className="sidebar flex flex-col"
                data-open="true"
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              >
                <Nav onNavigate={() => setDrawer(false)} />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>
        <div className="beside" data-rail={rail}>
          <header className="sticky top-0 z-20 flex items-center gap-2 h-16 px-4 md:px-6 lg:px-8 bg-card border-b border-border">
            <Link href="/" aria-label="Classia, ir para o início" className="md:hidden flex-none">
              <img src="/app-icon.svg" alt="" className="size-9" />
            </Link>
            <Button
              className="icon-btn hidden min-[1100px]:!inline-grid -ml-3 text-muted"
              aria-label={rail ? 'Abrir menu lateral' : 'Recolher menu lateral'}
              title={rail ? 'Abrir menu lateral' : 'Recolher menu lateral'}
              onClick={() => setPref('menu-recolhido', rail ? '' : '1')}
            >
              {rail ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
            </Button>
            <Search />
            <div className="ml-auto flex items-center gap-2">
              <Notifications me={me} />
              <UserMenu me={me} />
            </div>
          </header>
          <motion.main
            key={path}
            id="conteudo"
            initial={enter}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-[96rem] mx-auto p-4 pb-28 md:p-6 md:pb-14 lg:p-8 lg:pb-16 grid grid-cols-[minmax(0,1fr)] gap-6 content-start"
          >
            {children(me)}
          </motion.main>
        </div>
        <nav aria-label="Atalhos" className="tabbar md:hidden">
          {[links.painel, links.cursos, links.atividades, links.aoVivo].map(link => {
            const [href, label, Icon] = link;
            return (
              <Link key={href} href={href} aria-current={active(path, link) ? 'page' : undefined}>
                <Icon size={21} />
                {label}
              </Link>
            );
          })}
          <button type="button" aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <Menu size={21} />
            Menu
          </button>
        </nav>
      </div>
    </Motion>
  );
}

export const Crumbs = ({ crumbs, title }: { crumbs: [string, string][]; title: ReactNode }) => (
  <nav aria-label="Trilha" className="flex items-center gap-1 text-sm text-muted min-w-0">
    {crumbs.map(([href, label]) => (
      <span key={href} className="flex items-center gap-1 min-w-0 last-of-type:flex-none">
        <Link href={href} className="hover:underline truncate">
          {label}
        </Link>
        <ChevronRight size={14} aria-hidden className="flex-none" />
      </span>
    ))}
    <span className="truncate" aria-current="page">
      {title}
    </span>
  </nav>
);

export function PageHeader({
  crumbs,
  title,
  subtitle,
  children,
}: {
  crumbs?: [string, string][];
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="grid gap-1.5">
      {crumbs && <Crumbs crumbs={crumbs} title={title} />}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="break-words">{title}</h1>
          {subtitle && <p className="text-muted mt-1">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </header>
  );
}

export function Panel({
  title,
  action,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export const Progress = ({ done, total }: { done: number; total: number }) => (
  <div className="flex items-center gap-2 min-w-28">
    <progress
      aria-label={`${done} de ${total} aulas concluídas`}
      className="bar"
      value={done}
      max={total || 1}
    />
    <span className="text-sm font-semibold tabular-nums w-10 text-right">
      {total ? Math.round((100 * done) / total) : 0}%
    </span>
  </div>
);

export const Loading = ({ count = 3 }: { count?: number }) => (
  <div aria-busy="true" className="grid-cards">
    <span className="sr-only">Carregando…</span>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="skeleton h-52" />
    ))}
  </div>
);

export const Failure = ({ message, retry }: { message: string; retry: () => void }) => (
  <div role="alert" className="note bad flex flex-wrap items-center justify-between gap-3">
    {message}
    <Button className="btn ghost" onClick={retry}>
      Tentar de novo
    </Button>
  </div>
);

export const Empty = ({
  children,
  action,
  icon: Icon = Inbox,
}: {
  children: ReactNode;
  action?: ReactNode;
  icon?: LucideIcon;
}) => (
  <div className="card !border-dashed grid justify-items-center gap-4 text-center !py-12">
    <span className="chip tone-0 size-14 rounded-2xl">
      <Icon size={26} aria-hidden />
    </span>
    <p className="max-w-md text-muted">{children}</p>
    {action}
  </div>
);

type ModalProps = {
  label: string;
  children: ReactNode;
  trigger?: string;
  hint?: string;
  ghost?: boolean;
  icon?: LucideIcon;
  color?: string;
};

export function Modal({ label, children, trigger, hint, ghost, icon, color }: ModalProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className={ghost ? 'btn ghost' : 'btn'} onClick={() => setOpen(true)}>
        <Plus size={18} />
        {trigger ?? label}
      </Button>
      {open && (
        <Dialog title={label} hint={hint} icon={icon} color={color} onClose={() => setOpen(false)}>
          {() => children}
        </Dialog>
      )}
    </>
  );
}

export function Form({
  submit,
  done,
  onSubmit,
  compact,
  children,
}: {
  submit: string;
  compact?: boolean; // botão do tamanho do texto, para painéis largos
  done?: string;
  onSubmit: (d: FormData) => Promise<unknown>;
  children: ReactNode;
}) {
  const [state, setState] = useState({ busy: false, msg: '' });
  const close = useContext(Close);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true, msg: '' });
    try {
      await onSubmit(new FormData(form));
      form.reset();
      setState({ busy: false, msg: '' });
      close?.();
      if (done) toast(done);
    } catch (x) {
      setState({ busy: false, msg: (x as Error).message });
    }
  }
  return (
    <form onSubmit={send} className={close ? 'flex flex-col gap-4' : 'grid gap-4 content-start'}>
      {children}
      {state.msg && (
        <p role="alert" className="note bad">
          {state.msg}
        </p>
      )}
      <div className={close ? 'modal-foot' : compact ? 'flex' : 'grid'}>
        {close && (
          <Button className="btn ghost" onClick={close}>
            Cancelar
          </Button>
        )}
        <Button type="submit" className="btn" disabled={state.busy}>
          {state.busy ? 'Enviando…' : submit}
        </Button>
      </div>
    </form>
  );
}

export function Upload({
  path: target,
  accept,
  hint,
  onDone,
}: {
  path: string;
  accept: string;
  hint: string;
  onDone: () => void;
}) {
  const [pct, setPct] = useState<number>();
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');
  async function send(file?: File) {
    if (!file || pct !== undefined) return;
    setError('');
    setPct(0);
    try {
      await upload(target, file, setPct);
      toast(`${file.name} enviado.`);
      onDone();
    } catch (e) {
      setError((e as Error).message);
    }
    setPct(undefined);
  }
  return (
    <div className="grid gap-2">
      <label
        className="drop"
        data-over={over}
        onDragOver={e => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={e => {
          e.preventDefault();
          setOver(false);
          send(e.dataTransfer.files[0]);
        }}
      >
        <CloudUpload size={32} />
        <b>Arraste um arquivo ou clique para escolher</b>
        <span className="text-sm text-muted">{hint}</span>
        <input
          type="file"
          accept={accept}
          className="sr-only"
          disabled={pct !== undefined}
          onChange={e => {
            send(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {pct !== undefined && (
        <>
          <progress className="bar" max={100} value={pct} />
          <p role="status">{pct < 100 ? `Enviando ${pct}%` : 'Processando…'}</p>
        </>
      )}
      {error && (
        <p role="alert" className="note bad">
          {error}
        </p>
      )}
    </div>
  );
}
