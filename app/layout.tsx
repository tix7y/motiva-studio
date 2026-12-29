import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Motiva Studio — обновление интерфейсов',
  description: 'Пространство для анализа сайтов, обновления интерфейсов и настройки анимаций.',
  applicationName: 'Motiva Studio',
}

export const viewport: Viewport = { themeColor: '#f7f4ee', colorScheme: 'light' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>
}
