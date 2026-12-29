import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Motiva Studio — Motion for interfaces',
  description: 'Рабочее пространство для анализа интерфейсов и продуманной анимации.',
  applicationName: 'Motiva Studio',
}

export const viewport: Viewport = { themeColor: '#10110f', colorScheme: 'dark' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>
}
