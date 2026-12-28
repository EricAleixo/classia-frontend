'use client';
import { useId } from 'react';
import { motion } from 'framer-motion';

// alternador: o marcador desliza até a opção escolhida. `line` = abas de página, sublinhadas
export default function Switch({
  label,
  options,
  value,
  onChange,
  line,
}: {
  label: string;
  options: {
    value: string;
    label: string;
    icon?: React.ComponentType<{ size?: number }>;
    count?: number;
  }[];
  value: string;
  onChange: (v: string) => void;
  line?: boolean;
}) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={line ? 'tabs line' : 'tabs'}>
      {options.map(({ value: v, label: text, icon: Icon, count }) => {
        const on = v === value;
        return (
          <motion.button
            key={v}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(v)}
            className="tab"
          >
            {on && (
              <motion.span
                layoutId={id}
                className="thumb"
                transition={{ type: 'spring', stiffness: 450, damping: 36 }}
              />
            )}
            {Icon && (
              <span className="relative flex">
                <Icon size={16} />
              </span>
            )}
            <span className="relative">{text}</span>
            {!!count && <span className="count">{count}</span>}
          </motion.button>
        );
      })}
    </div>
  );
}
