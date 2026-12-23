import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import './globals.css';
import Toaster from '@/components/toast';
import Splash from '@/components/splash';
import ConfirmHost from '@/components/confirm';

export const metadata = { title: 'Classia', description: 'Aprender é melhor juntos.' };

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var c=document.documentElement.classList;var o=localStorage.getItem('classia');if(o){localStorage.removeItem('classia');document.cookie='classia='+encodeURIComponent(o)+'; path=/; max-age=604800; samesite=lax';location.reload()}if(localStorage.getItem('tema')!=='light')c.add('dark');if(localStorage.getItem('sem-animacao')==='1')c.add('no-motion')}catch(e){}",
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
