export const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const size = (b: number) =>
  b < 1048576
    ? `${Math.max(1, Math.round(b / 1024))} KB`
    : `${(b / 1048576).toFixed(1).replace('.', ',')} MB`;

export const when = (d: string) =>
  new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const lessonsOf = (course: any): any[] => course.modules.flatMap((m: any) => m.lessons);

export const doneOf = (course: any) =>
  lessonsOf(course).filter(l => l.progress[0]?.completed).length;

// número fixo a partir do id, para cor e desenho não mudarem entre visitas
export const seed = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export const tone = (id: string) => `tone-${seed(id) % 6}`;

export const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();

// chave do dia no fuso do navegador, no formato AAAA-MM-DD
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const hour = (d: string) =>
  new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
