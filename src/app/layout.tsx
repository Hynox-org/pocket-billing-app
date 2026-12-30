import React from 'react';

export const metadata = {
  title: 'Pocket Billing AI by HYNOX',
  description: 'Smart mobile billing for every business.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
