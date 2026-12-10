import React from 'react'
import type { Metadata } from 'next'
import { isLocale, makeT, type Locale } from '@/i18n'
import { notFound } from 'next/navigation'
import { getOffer, getOffers, getSettings } from '@/lib/content'
import { OfferDetail } from '@/views/OfferDetail'

export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale: l, slug } = await params
  const locale = (isLocale(l) ? l : 'ka') as Locale
  const [o, { offersOn }] = await Promise.all([getOffer(locale, slug), getSettings(locale)])
  if (!o) return {}
  const s = await getSettings(locale)
  const url = (locale === 'en' ? '/en' : '') + o.href
  return {
    title: o.title,
    description: o.text,
    openGraph: { type: 'website', url, siteName: s.siteName, locale: locale === 'en' ? 'en_GB' : 'ka_GE', title: o.title, description: o.text, images: [o.share || { url: '/og-image.png', width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image' },
    alternates: { canonical: url, languages: { ka: o.href, en: '/en' + o.href } },
    ...(offersOn ? {} : { robots: { index: false } }),
  }
}

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params
  const locale = (isLocale(l) ? l : 'ka') as Locale
  const [offer, all] = await Promise.all([getOffer(locale, slug), getOffers(locale)])
  if (!offer) notFound()
  const others = all
    .filter((x) => x.id !== offer.id)
    .sort((a, b) => Number(b.product === offer.product) - Number(a.product === offer.product))
    .slice(0, 3)
  return <OfferDetail offer={offer} others={others} />
}
