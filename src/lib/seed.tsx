'use client';
import { ReactNode, createContext } from 'react';

// dados buscados no servidor, para a primeira pintura já vir completa
export const SeedContext = createContext<Record<string, unknown>>({});

export const Seed = ({
  value,
  children,
}: {
  value: Record<string, unknown>;
  children: ReactNode;
}) => <SeedContext.Provider value={value}>{children}</SeedContext.Provider>;
