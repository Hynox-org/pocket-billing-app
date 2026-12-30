import React from 'react';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Pocket Billing AI | Smarter billing by HYNOX',
  manifest: '/portal-assets/manifest.webmanifest',
  icons: {
    icon: '/portal-assets/favicon.svg',
    apple: '/portal-assets/icon180.png',
  },
  appleWebApp: { capable: true },
};

export const viewport: Viewport = {
  themeColor: '#087F5B',
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="/portal-assets/fonts/fonts.css" />
      <link rel="stylesheet" href="/portal-assets/styles.css" />
      {children}
    </>
  );
}
