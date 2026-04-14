import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { Navbar } from '@/components/navbar';
import { Toaster } from 'sonner';

export const metadata: Metadata = {
  title: 'AutoDeals — La perle rare, avant tout le monde',
  description:
    "Agrégateur d'annonces voitures d'occasion. Scan continu, alertes instantanées, notation automatique des bonnes affaires.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>
          <Navbar />
          <main className="min-h-[calc(100vh-60px)]">{children}</main>
          <Toaster position="top-right" theme="dark" />
        </Providers>
      </body>
    </html>
  );
}
