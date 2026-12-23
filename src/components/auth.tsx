'use client';
import { Button } from './motion';
import { useState } from 'react';
import { Eye, EyeOff, GraduationCap, Presentation } from 'lucide-react';
import { api, save } from '@/lib/api';
import { Form, Logo } from './ui';

export default function Auth({ invite = false }: { invite?: boolean }) {
  const [signup, setSignup] = useState(invite);
  const [show, setShow] = useState(false);
  return (
    <main className="min-h-screen grid place-items-center p-4">
      <div className="card w-full max-w-sm grid gap-5 !p-6">
        <Logo />
        <div>
          <h1>{signup ? 'Crie sua conta' : 'Boas-vindas'}</h1>
          <p className="text-muted">
            {invite
              ? 'Entre ou crie sua conta de aluno para pedir acesso à turma.'
              : 'Aprender é melhor juntos.'}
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
              <label>
                Nome
                <input name="name" required minLength={2} autoComplete="name" className="field" />
              </label>
              <fieldset>
                <legend className="font-semibold text-sm mb-1">Você é</legend>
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
            </>
          )}
          <label>
            E-mail
            <input name="email" type="email" required autoComplete="email" className="field" />
          </label>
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
              className="icon-btn absolute right-0 bottom-0"
              aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </Button>
          </div>
          {signup && <p className="text-sm text-muted">Use pelo menos 8 caracteres.</p>}
        </Form>
        <p className="text-center text-muted">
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
    </main>
  );
}
