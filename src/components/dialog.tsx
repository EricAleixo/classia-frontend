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

// base de todos os modais: central, com cabeçalho fixo e rodapé de ações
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
        <header className="modal-side">
          <span className={`chip ${color} size-11 rounded-xl`}>
            <Icon size={21} />
          </span>
          <div className="min-w-0">
            <h2 className="!text-xl break-words">{title}</h2>
            {hint && <p className="text-sm text-muted break-words">{hint}</p>}
          </div>
        </header>
        <div className="modal-body">
          <Close.Provider value={close}>{children(close)}</Close.Provider>
        </div>
        <button
          type="button"
          aria-label="Fechar"
          className="icon-btn !absolute top-4 right-4"
          onClick={close}
        >
          <X size={19} />
        </button>
      </motion.div>
    </dialog>
  );
}
