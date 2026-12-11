import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { StoreProvider } from '@/lib/store';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: 'ParaConnect — পাড়াকানেক্ট',
    description: 'Hyperlocal digital hub for your para: report civic issues, keep it clean and green, help neighbours, stay safe together.',
};

export const viewport: Viewport = { themeColor: '#0F5C45', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="bn">
        <head>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            {/* eslint-disable-next-line @next/next/no-page-custom-font */}
            <link
                href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500..800&family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@500;600;700&display=swap"
                rel="stylesheet"
            />
        </head>
        <body>
        <StoreProvider>{children}</StoreProvider>
        </body>
        </html>
    );
}
