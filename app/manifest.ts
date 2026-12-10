import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ParaConnect — পাড়াকানেক্ট',
    short_name: 'ParaConnect',
    description: 'Hyperlocal hub for your para: report issues, keep it clean, help neighbours, stay safe.',
    start_url: '/home',
    display: 'standalone',
    background_color: '#FAF6EC',
    theme_color: '#0F5C45',
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
