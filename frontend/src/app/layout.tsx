import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AI Banner Intelligence System',
  description: 'Generate psychologically-optimized advertising banners with AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
