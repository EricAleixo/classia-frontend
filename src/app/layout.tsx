import '@fontsource-variable/bricolage-grotesque/wght.css';
import '@fontsource-variable/figtree/wght.css';
import './globals.css';
import Toaster from '@/components/toast';
import Splash from '@/components/splash';
import ConfirmHost from '@/components/confirm';

export const metadata = {
  title: 'Classia | Cursos, turmas e aulas ao vivo',
  description: 'Plataforma de cursos com aulas em vídeo, atividades, turmas e aulas ao vivo.',
};

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var c=document.documentElement.classList;var o=localStorage.getItem('classia');if(o){localStorage.removeItem('classia');document.cookie='classia='+encodeURIComponent(o)+'; path=/; max-age=604800; samesite=lax';location.reload()}if(localStorage.getItem('tema')==='dark')c.add('dark');if(localStorage.getItem('sem-animacao')==='1')c.add('no-motion')}catch(e){}",
          }}
        />
        {children}
        <Splash />
        <Toaster />
        <ConfirmHost />
      </body>
    </html>
  );
}
