'use client';
import { ComponentProps, ReactNode, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { usePref } from '@/lib/prefs';

export const Button = ({
  type = 'button',
  disabled,
  ...props
}: ComponentProps<typeof motion.button>) => (
  <motion.button
    type={type}
    disabled={disabled}
    whileHover={disabled ? undefined : { y: -2 }}
    whileTap={disabled ? undefined : { scale: 0.95 }}
    transition={{ type: 'spring', stiffness: 500, damping: 28 }}
    {...props}
  />
);

let hydrated = false;

// no primeiro carregamento o conteúdo vem pronto do servidor; a entrada animada vale nas navegações seguintes
export function useEnter<T>(from: T): T | false {
  const [first] = useState(() => !hydrated);
  useEffect(() => {
    hydrated = true;
  }, []);
  return first ? false : from;
}

export const Motion = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion={usePref('sem-animacao') === '1' ? 'always' : 'user'}>
    {children}
  </MotionConfig>
);

export const Rise = ({
  i = 0,
  children,
  className,
}: {
  i?: number;
  children: ReactNode;
  className?: string;
}) => (
  <motion.div
    className={className}
    initial={useEnter({ opacity: 0, y: 14 })}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: Math.min(i, 10) * 0.05 }}
    whileHover={{ y: -5 }}
  >
    {children}
  </motion.div>
);

export const Avatar = ({
  name,
  url,
  className = '',
}: {
  name: string;
  url?: string | null;
  className?: string;
}) =>
  url ? (
    <img src={url} alt="" className={`avatar ${className}`} />
  ) : (
    <span className={`avatar ${className}`} aria-hidden>
      {name[0]}
    </span>
  );
