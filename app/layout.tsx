import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CampusPulse — Campus events, in the moment',
  description: 'Discover, create, and join the best things happening around campus.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
