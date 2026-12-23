'use client';
import { useId } from 'react';
import { motion } from 'framer-motion';

// alternador: a pílula desliza até a opção escolhida
export default function Switch({
  label,
  options,
  value,
  onChange,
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
}) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="tabs">
      {options.map(({ value: v, label: text, icon: Icon, count }) => {
        const on = v === value;
        return (
          <motion.button
            key={v}
            type="button"
            whileTap={{ scale: 0.95 }}
            aria-pressed={on}
            onClick={() => onChange(v)}
            className={`tab flex items-center gap-2 ${on ? '!text-white !bg-transparent' : ''}`}
          >
            {on && (
              <motion.span
                layoutId={id}
                className="absolute inset-0 rounded-xl bg-[#7652C8]"
                transition={{ type: 'spring', stiffness: 450, damping: 36 }}
              />
            )}
            {Icon && (
              <span className="relative flex">
                <Icon size={16} />
              </span>
            )}
            <span className="relative">{text}</span>
            {!!count && (
              <span className="relative rounded-full bg-white/20 px-1.5 text-xs tabular-nums">
                {count}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
