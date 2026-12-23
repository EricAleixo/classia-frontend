'use client';
import { ReactNode, createContext, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { LucideIcon, Sparkles, X } from 'lucide-react';

// dentro de um modal, o formulário usa o rodapé padrão e fecha ao salvar
export const Close = createContext<(() => void) | null>(null);

type Props = {
  title: string;
  hint?: string;
  icon?: LucideIcon;
  color?: string;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
};

// base de todos os modais: central, com faixa colorida de identificação ao lado do conteúdo
export default function Dialog({
  title,
  hint,
  icon: Icon = Sparkles,
  color = 'tone-0',
  onClose,
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onClose={onClose}
      onMouseDown={e => {
        if (e.target === ref.current) close();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        className="modal-box"
      >
        <header className={`art ${color} modal-side`}>
          <Icon
            aria-hidden
            className="absolute -right-8 -bottom-8 size-48 opacity-20 -rotate-12 max-md:size-32"
            strokeWidth={1.25}
          />
          <span className="relative grid place-items-center size-12 flex-none rounded-2xl bg-white/20">
            <Icon size={24} />
          </span>
          <div className="relative min-w-0">
            <h2 className="!text-2xl break-words">{title}</h2>
            {hint && <p className="text-sm mt-2 opacity-90 break-words">{hint}</p>}
          </div>
        </header>
        <div className="modal-body">
          <Close.Provider value={close}>{children(close)}</Close.Provider>
        </div>
        <button
          type="button"
          aria-label="Fechar"
          className="icon-btn absolute top-3 right-3"
          onClick={close}
        >
          <X size={19} />
        </button>
      </motion.div>
    </dialog>
  );
}
