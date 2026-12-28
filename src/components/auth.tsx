'use client';
import { Button } from './motion';
import { useState } from 'react';
import {
  Check,
  ClipboardList,
  Eye,
  EyeOff,
  GraduationCap,
  Play,
  Presentation,
  Radio,
  Users,
} from 'lucide-react';
import { api, save } from '@/lib/api';
import { Form, Logo } from './ui';

const features = [
  [Play, 'Cursos em módulos, com vídeo e material de apoio'],
  [Radio, 'Aulas ao vivo com a turma, direto no navegador'],
  [ClipboardList, 'Atividades com prazo, entrega, nota e comentário'],
] as const;

// miniatura ilustrativa da tela de aula
const Preview = () => (
  <div
    aria-hidden
    className="grid grid-cols-[1.5fr_1fr] overflow-hidden rounded-2xl bg-white text-[#10261f] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)]"
  >
    <div className="p-4 grid gap-3 content-start">
      <div className="relative grid place-items-center aspect-video rounded-xl bg-[#1f4287] overflow-hidden">
        <svg viewBox="0 0 320 180" fill="none" className="absolute inset-0 size-full">
          <path d="M0 150C70 150 90 30 160 30s90 120 160 120" stroke="#3f6fc9" strokeWidth="14" />
          <path d="M40 0v180M0 128h320" stroke="#b3cdfb" strokeOpacity=".35" strokeWidth="2" />
        </svg>
        <span className="relative grid place-items-center size-12 rounded-full bg-[#ffc83d]">
          <Play size={20} fill="currentColor" />
        </span>
        <span className="absolute inset-x-3 bottom-3 h-1 rounded-full bg-white/30">
          <span className="block h-full w-2/5 rounded-full bg-[#ffc83d]" />
        </span>
      </div>
      <div>
        <p className="font-display font-bold leading-tight">Função quadrática</p>
        <p className="text-xs text-[#55675f]">Módulo 2, aula 3</p>
      </div>
    </div>
    <div className="border-l border-[#dbe4df] p-4 grid gap-2.5 content-start text-xs">
      <p className="font-semibold">Conteúdo do curso</p>
      {['Plano cartesiano', 'Função afim', 'Função quadrática', 'Exercícios'].map((t, i) => (
        <p
          key={t}
          className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${i === 2 ? 'bg-[#e4f0ea] font-semibold' : ''}`}
        >
          <span
            className={`grid place-items-center size-4 flex-none rounded-full ${i < 2 ? 'bg-[#0b6e53] text-white' : 'border border-[#7d9087]'}`}
          >
            {i < 2 && <Check size={10} strokeWidth={3.5} />}
          </span>
          {t}
        </p>
      ))}
    </div>
  </div>
);

export default function Auth({ invite = false }: { invite?: boolean }) {
  const [signup, setSignup] = useState(invite);
  const [show, setShow] = useState(false);
  return (
    <main className="min-h-screen grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] bg-card">
      <section className="hidden lg:flex flex-col justify-between gap-10 bg-brand text-white p-10 xl:p-14">
        <img src="/horizontal-escuro.svg" alt="Classia" className="h-11 self-start" />
        <div className="grid gap-9 w-full max-w-xl mx-auto">
          <div className="grid gap-5">
            <p className="font-display font-bold text-4xl xl:text-5xl leading-[1.08] tracking-tight text-balance">
              Seu curso inteiro em um só lugar.
            </p>
            <ul className="grid gap-2.5 text-[#d3e4dc]">
              {features.map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-3">
                  <Icon size={18} className="flex-none text-accent" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <Preview />
        </div>
        <p className="text-sm text-[#b9d2c8]">Aprender é melhor juntos.</p>
      </section>
      <section className="grid place-items-center p-5 sm:p-10">
        <div className="w-full max-w-sm grid gap-7">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="grid gap-1.5">
            {invite && (
              <span className="pill justify-self-start mb-2">
                <Users size={14} />
                Convite de turma
              </span>
            )}
            <h1>{signup ? 'Crie sua conta' : 'Entre na sua conta'}</h1>
            <p className="text-muted">
              {invite
                ? 'Entre ou crie sua conta de aluno para pedir acesso à turma.'
                : signup
                  ? 'Leva menos de um minuto.'
                  : 'Continue seus cursos de onde parou.'}
            </p>
          </div>
          <Form
            key={String(signup)}
            submit={signup ? 'Criar conta' : 'Entrar'}
            onSubmit={async d => {
              save(
                await api('auth/' + (signup ? 'register' : 'login'), 'POST', Object.fromEntries(d)),
              );
              location.reload();
            }}
          >
            {signup && (
              <>
                <fieldset>
                  <legend className="font-semibold text-sm mb-1.5">Você é</legend>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="choice">
                      <input
                        type="radio"
                        name="role"
                        value="STUDENT"
                        defaultChecked
                        className="sr-only"
                      />
                      <GraduationCap />
                      Aluno
                    </label>
                    <label className="choice">
                      <input type="radio" name="role" value="TEACHER" className="sr-only" />
                      <Presentation />
                      Professor
                    </label>
                  </div>
                </fieldset>
                <label>
                  Nome
                  <input name="name" required minLength={2} autoComplete="name" className="field" />
                </label>
              </>
            )}
            <label>
              E-mail
              <input name="email" type="email" required autoComplete="email" className="field" />
            </label>
            <div className="grid gap-1.5">
              <div className="relative">
                <label>
                  Senha
                  <input
                    name="password"
                    type={show ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete={signup ? 'new-password' : 'current-password'}
                    className="field !pr-12"
                  />
                </label>
                <Button
                  className="icon-btn !absolute right-0 bottom-0"
                  aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </Button>
              </div>
              {signup && <p className="text-sm text-muted">Use pelo menos 8 caracteres.</p>}
            </div>
          </Form>
          <p className="text-muted border-t border-border pt-5">
            {signup ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
            <button
              className="link"
              onClick={() => {
                setSignup(!signup);
                setShow(false);
              }}
            >
              {signup ? 'Entrar' : 'Criar conta'}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
