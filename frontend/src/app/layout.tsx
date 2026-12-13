import type { Metadata } from 'next'
import { IBM_Plex_Sans_Arabic, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { VenueProvider } from '@/components/venue/VenueProvider'

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'VoiceDine AI | Restaurant Voice Call Center',
  description: 'Autonomous Arabic restaurant voice call center and real-time kitchen operations platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${ibmPlexArabic.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-blue-100 selection:text-blue-900">
        <VenueProvider>{children}</VenueProvider>
      </body>
    </html>
  )
}
