'use client';
import { ReactNode, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { dayKey } from '@/lib/format';
import { Button } from './motion';
import Select from './select';

const week = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

export function MonthGrid({
  month,
  onMonth,
  selected,
  onSelect,
  cell,
  big,
}: {
  month: Date;
  onMonth: (d: Date) => void;
  selected: string;
  onSelect: (k: string) => void;
  cell?: (k: string) => { node: ReactNode; label: string } | undefined;
  big?: boolean;
}) {
  const first = startOfMonth(month),
    today = dayKey(new Date());
  const days = Array.from(
    { length: 42 },
    (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay() + i),
  );
  const title = month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const move = (n: number) => onMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  return (
    <div className="grid gap-2 min-w-0">
      <div className="flex items-center gap-2">
        <b className={`mr-auto first-letter:uppercase ${big ? 'text-xl' : ''}`} aria-live="polite">
          {title}
        </b>
        {big && (
          <Button
            className="btn ghost"
            onClick={() => {
              onMonth(startOfMonth(new Date()));
              onSelect(today);
            }}
          >
            Hoje
          </Button>
        )}
        <Button className="icon-btn" aria-label="Mês anterior" onClick={() => move(-1)}>
          <ChevronLeft size={18} />
        </Button>
        <Button className="icon-btn" aria-label="Próximo mês" onClick={() => move(1)}>
          <ChevronRight size={18} />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase tracking-wider text-muted">
        {week.map(d => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={title}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.14 }}
          className="grid grid-cols-7 gap-1"
        >
          {days.map(d => {
            const k = dayKey(d),
              info = cell?.(k),
              out = d.getMonth() !== month.getMonth(),
              on = k === selected;
            return (
              <motion.button
                type="button"
                key={k}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onSelect(k)}
                aria-pressed={on}
                aria-current={k === today ? 'date' : undefined}
                aria-label={`${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}${info ? `, ${info.label}` : ''}`}
                className={`min-w-0 cursor-pointer rounded-xl border text-left ${big ? 'h-16 lg:h-28 p-1.5 flex flex-col gap-1' : 'h-9 grid place-items-center text-sm'} ${on ? 'border-primary bg-secondary' : 'border-transparent hover:border-border bg-card2'} ${out ? 'opacity-40' : ''}`}
              >
                <span
                  className={`inline-grid place-items-center text-sm font-semibold ${k === today ? 'size-6 rounded-full bg-[#7652C8] text-white' : ''}`}
                >
                  {d.getDate()}
                </span>
                {info?.node}
              </motion.button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const two = (n: number) => String(n).padStart(2, '0');

// substitui o datetime-local: guarda no formulário o mesmo formato AAAA-MM-DDTHH:mm
export function DateTimeField({
  name,
  label,
  defaultDay: initialDay,
  defaultValue,
}: {
  name: string;
  label: string;
  defaultDay?: string;
  defaultValue?: string;
}) {
  const initial = defaultValue ? new Date(defaultValue) : null;
  const defaultDay = initial ? dayKey(initial) : initialDay;
  const [day, setDay] = useState(defaultDay ?? '');
  const [h, setH] = useState(initial ? two(initial.getHours()) : '19');
  const [m, setM] = useState(initial ? two(initial.getMinutes()) : '00');
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() =>
    startOfMonth(defaultDay ? new Date(`${defaultDay}T12:00`) : new Date()),
  );
  const shown =
    day &&
    new Date(`${day}T${h}:${m}`).toLocaleString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  return (
    <fieldset className="grid gap-1.5 min-w-0">
      <legend className="font-semibold text-sm mb-1.5">{label}</legend>
      <input type="hidden" name={name} value={day ? `${day}T${h}:${m}` : ''} />
      <button
        type="button"
        className="field !flex items-center gap-2 cursor-pointer text-left"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <CalendarDays size={17} className="text-primary flex-none" />
        <span className={day ? '' : 'text-muted'}>{shown || 'Escolher data e horário'}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="popover !p-3 grid gap-3">
              <MonthGrid month={month} onMonth={setMonth} selected={day} onSelect={setDay} />
              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="Hora"
                  value={h}
                  onChange={setH}
                  options={Array.from({ length: 24 }, (_, i) => ({
                    value: two(i),
                    label: `${two(i)} h`,
                  }))}
                />
                <Select
                  label="Minuto"
                  value={m}
                  onChange={setM}
                  options={[...new Set([...Array.from({ length: 12 }, (_, i) => two(i * 5)), m])]
                    .sort()
                    .map(value => ({ value, label: `${value} min` }))}
                />
              </div>
              <Button className="btn ghost" onClick={() => setOpen(false)}>
                Pronto
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </fieldset>
  );
}
