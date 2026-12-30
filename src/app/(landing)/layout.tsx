import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pocket Billing AI by HYNOX | Smart Mobile Billing for Every Business',
  description:
    'Discover Pocket Billing AI by HYNOX, a mobile-first billing solution for small businesses. Share digital bills through WhatsApp, organize sales records and export supported reports.',
  icons: { icon: '/landing-assets/favicon.svg' },
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="/landing-assets/fonts/fonts.css" />
      <link rel="stylesheet" href="/landing-assets/theme.css" />
      {children}
    </>
  );
}
