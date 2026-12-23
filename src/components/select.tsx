'use client';
import { KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';

export type Option = { value: string; label: string };

type Props = {
  options: Option[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  label: string;
  float?: boolean;
  className?: string;
};

// lista própria, com teclado. Dentro de formulários ela abre no fluxo da página, para a janela não cortar.
export default function Select({
  options,
  name,
  value,
  defaultValue,
  onChange,
  label,
  float,
  className = '',
}: Props) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const current = value ?? inner;
  const selected = options.find(o => o.value === current);
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);
  const show = () => {
    setActive(
      Math.max(
        0,
        options.findIndex(o => o.value === current),
      ),
    );
    setOpen(true);
  };
  const pick = (v: string) => {
    setInner(v);
    onChange?.(v);
    setOpen(false);
  };
  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return show();
      setActive(a =>
        Math.min(options.length - 1, Math.max(0, a + (e.key === 'ArrowDown' ? 1 : -1))),
      );
    } else if (open && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      if (options[active]) pick(options[active].value);
    } else if (open && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  }
  return (
    <div
      ref={root}
      className={`relative min-w-0 ${className}`}
      onBlur={e => {
        if (!root.current?.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {name && <input type="hidden" name={name} value={current} />}
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        className="field !flex items-center justify-between gap-3 cursor-pointer text-left"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={key}
      >
        <span className="truncate">{selected?.label ?? label}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="flex-none">
          <ChevronDown size={17} />
        </motion.span>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            id={id}
            role="listbox"
            aria-label={label}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className={`popover mt-1.5 max-h-60 overflow-y-auto font-normal text-sm ${float ? 'absolute left-0 min-w-full w-max max-w-[80vw] z-30' : ''}`}
          >
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === current}
                data-active={i === active}
                className="option"
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onMouseDown={e => e.preventDefault()}
                onClick={() => pick(o.value)}
              >
                {o.label}
                {o.value === current && <Check size={15} className="flex-none" />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
