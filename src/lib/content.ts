import { cache } from 'react'
import { getPayload } from './payload'
import type { Locale } from '@/i18n'
import { fmtDMY, fmtDate, fmtUntil, fmtMonth } from '@/i18n'
import { OFFER_TYPES } from '@/collections/options'

/* Plain, serializable view models for the pages (client components receive these as props). */

/** A product from the editable list (admin: კატეგორიები > პროდუქტები). */
export type ProductVM = { key: string; name: string; short: string; icon: string; menuText: string; description: string; href: string; inMenu: boolean; portal: string }
/** An entry of a simple editable list (news categories, partner categories, cities). */
export type ListItem = { key: string; name: string }

export type SiteSettings = {
  phone: string
  phoneHref: string
  email: string
  /** Corporate motor insurance has its own line and mailbox (design v4) */
  car: { phone: string; phoneHref: string; email: string }
  address: string
  addressShort: string
  city: string
  hours: string
  mapUrl: string
  portalUrl: string
  portal: Record<string, string>
  /** Service centre (second address, with opening hours) */
  service: { address: string; addressShort: string; city: string; mapUrl: string; hours: { days: string; time: string }[] }
  facebook: string
  stats: { foundedYear: string; clients: string; paid: string; corporate: string }
  siteName: string
  siteDescription: string
  ogImage: string
  products: ProductVM[]
  /** Offers are shown anywhere on the site (admin switch, and at least one active offer) */
  offersOn: boolean
  /** Floating "hotline" button: organisations and their hotline numbers (empty = no button) */
  hotlines: { name: string; phone: string; href: string }[]
}

type AnyDoc = Record<string, any>

const str = (v: unknown, d = '') => (typeof v === 'string' && v ? v : d)
const doc = (v: unknown): AnyDoc | null => (v && typeof v === 'object' ? (v as AnyDoc) : null)

export function mediaUrl(m: unknown, size?: 'thumb' | 'card' | 'wide' | 'hero'): string {
  if (!m || typeof m !== 'object') return ''
  const doc = m as AnyDoc
  if (size && doc.sizes?.[size]?.url) return doc.sizes[size].url
  return str(doc.url)
}
/** Share image (Open Graph) of an upload: the given size with its pixel dimensions, so Facebook can show it on the first share. */
export type ShareImage = { url: string; width?: number; height?: number; alt?: string }
export function shareImage(m: unknown, size: 'wide' | 'hero' = 'wide'): ShareImage | null {
  if (!m || typeof m !== 'object') return null
  const d = m as AnyDoc
  const s = d.sizes?.[size]?.url ? d.sizes[size] : d
  const file = str(s.url)
  if (!file) return null
  // version tag from the upload's last change: Facebook caches an image address (also a failed fetch) for a long time,
  // so a replaced photo or a fixed server answer needs a new address
  const t = Date.parse(str(d.updatedAt))
  const url = Number.isFinite(t) ? `${file}${file.includes('?') ? '&' : '?'}v=${t.toString(36)}` : file
  return { url, ...(typeof s.width === 'number' ? { width: s.width } : {}), ...(typeof s.height === 'number' ? { height: s.height } : {}), ...(str(d.alt) ? { alt: str(d.alt) } : {}) }
}
const mediaAlt = (m: unknown) => (m && typeof m === 'object' ? str((m as AnyDoc).alt) : '')

function productVM(p: AnyDoc): ProductVM {
  const name = str(p.name)
  return {
    key: str(p.key),
    name,
    short: str(p.shortName, name),
    icon: str(p.icon, 'shield-tick'),
    menuText: str(p.menuText),
    description: str(p.description),
    href: str(p.pagePath),
    inMenu: !!p.showInMenu && !!p.pagePath,
    portal: str(p.portalUrl),
  }
}
const productOf = (v: unknown): ProductVM | null => {
  const d = doc(v)
  return d ? productVM(d) : null
}
const itemOf = (v: unknown): ListItem | null => {
  const d = doc(v)
  return d ? { key: str(d.key), name: str(d.name) } : null
}

export async function getProducts(locale: Locale): Promise<ProductVM[]> {
  const payload = await getPayload()
  const res = await payload.find({ collection: 'products', locale, fallbackLocale: 'ka', sort: '_order', limit: 100, depth: 0 })
  return (res.docs as AnyDoc[]).map(productVM)
}

async function getList(collection: 'news-categories' | 'offer-categories' | 'cities', locale: Locale): Promise<ListItem[]> {
  const payload = await getPayload()
  const res = await payload.find({ collection, locale, fallbackLocale: 'ka', sort: '_order', limit: 200, depth: 0 })
  return (res.docs as AnyDoc[]).map((d) => ({ key: str(d.key), name: str(d.name) }))
}
export const getNewsCategories = (locale: Locale) => getList('news-categories', locale)
export const getOfferCategories = (locale: Locale) => getList('offer-categories', locale)
export const getCities = (locale: Locale) => getList('cities', locale)

export const getSettings = cache(async (locale: Locale): Promise<SiteSettings> => {
  const payload = await getPayload()
  const [s, products, active] = await Promise.all([
    payload.findGlobal({ slug: 'settings', locale, fallbackLocale: 'ka' }) as Promise<AnyDoc>,
    getProducts(locale),
    payload.count({ collection: 'offers', where: activeOffer() }),
  ])
  const portalUrl = str(s.portalUrl, 'https://portal.taoinsurance.ge')
  const portal: Record<string, string> = { '': portalUrl, claim: str(s.portalClaimUrl, portalUrl) }
  for (const p of products) portal[p.key] = p.portal || portalUrl
  return {
    phone: str(s.phone, '+995 32 219 52 12'),
    phoneHref: str(s.phoneHref, '+995322195212'),
    email: str(s.email, 'contact@taoinsurance.ge'),
    car: { phone: str(s.carPhone, '+995 32 280 10 01'), phoneHref: str(s.carPhoneHref, '+995322801001'), email: str(s.carEmail, 'info@taoinsurance.ge') },
    address: str(s.address, 'ანა პოლიტკოვსკაიას ქ. 16, 0186 თბილისი'),
    addressShort: str(s.addressShort, 'ანა პოლიტკოვსკაიას ქ. 16'),
    city: str(s.city, '0186 თბილისი'),
    hours: str(s.hours, 'ორშ-პარ, 10:00-18:00'),
    mapUrl: str(s.mapUrl),
    portalUrl,
    portal,
    service: {
      address: str(s.serviceAddress, 'შალვა ნუცუბიძის ქ. 72, 0186 თბილისი'),
      addressShort: str(s.serviceAddressShort, 'შალვა ნუცუბიძის ქ. 72'),
      city: str(s.serviceCity, '0186 თბილისი'),
      mapUrl: str(s.serviceMapUrl, 'https://www.google.com/maps/search/?api=1&query=72+Shalva+Nutsubidze+St+Tbilisi'),
      hours: Array.isArray(s.serviceHours) ? s.serviceHours.map((h: AnyDoc) => ({ days: str(h.days), time: str(h.time) })).filter((h: { days: string }) => h.days) : [],
    },
    facebook: str(s.facebook),
    stats: { foundedYear: str(s.foundedYear, '2007'), clients: str(s.clients, '[N]+'), paid: str(s.paid, '[N] ₾ M'), corporate: str(s.corporate, '[N]+') },
    siteName: str(s.siteName, locale === 'en' ? 'TAO Insurance' : 'ტაო დაზღვევა'),
    siteDescription: str(s.siteDescription),
    ogImage: mediaUrl(s.ogImage, 'wide'),
    products,
    offersOn: !!s.offersOn && active.totalDocs > 0,
    hotlines:
      s.hotlineOn === false || !Array.isArray(s.hotlines)
        ? []
        : s.hotlines.map((h: AnyDoc) => ({ name: str(h.name), phone: str(h.phone), href: telHref(str(h.phone)) })).filter((h: { name: string; href: string }) => h.name && h.href),
  }
})

/** A Georgian number as typed ("032 219 52 72", "+995 32 ...", "555 12 34 56") to a dialable tel: address. */
export function telHref(phone: string): string {
  const d = phone.replace(/\D/g, '')
  if (!d) return ''
  if (phone.trim().startsWith('+')) return 'tel:+' + d
  if (d.startsWith('995')) return 'tel:+' + d
  if (d.startsWith('0')) return 'tel:+995' + d.slice(1)
  if (d.length === 9) return 'tel:+995' + d
  return 'tel:' + d
}

/** Published offers still running today (or with no end date). */
function activeOffer(): AnyDoc {
  const today = new Date().toISOString().slice(0, 10)
  return { and: [{ published: { not_equals: false } }, { or: [{ unlimited: { equals: true } }, { until: { greater_than_equal: today } }] }] }
}

/* ---------- Banners ---------- */
export type BannerVM = { id: string; title: string; text: string; image: string; imageAlt: string; pos: string; action: string; href: string }

/** The chosen link as an address; the portal is "portal" or "portal:<product key>" (the Home view opens it). */
function linkHref(l: AnyDoc | null | undefined): string {
  if (!l) return '/'
  switch (l.type) {
    case 'offer': return doc(l.offer)?.slug ? '/offers/' + doc(l.offer)!.slug : '/offers'
    case 'news': return doc(l.news)?.slug ? '/news/' + doc(l.news)!.slug : '/news'
    case 'portal': return doc(l.product)?.key ? 'portal:' + doc(l.product)!.key : 'portal'
    case 'url': return str(l.url, '/')
    default: return str(l.page, '/')
  }
}

export async function getBanners(locale: Locale, placement: 'hero' | 'promo'): Promise<BannerVM[]> {
  const payload = await getPayload()
  const today = new Date().toISOString()
  const res = await payload.find({
    collection: 'banners',
    locale,
    fallbackLocale: 'ka',
    where: {
      and: [
        { placement: { equals: placement } },
        { active: { equals: true } },
        { or: [{ from: { exists: false } }, { from: { less_than_equal: today } }] },
        { or: [{ until: { exists: false } }, { until: { greater_than_equal: today } }] },
      ],
    },
    sort: '_order',
    limit: 10,
    depth: 1,
  })
  return (res.docs as AnyDoc[]).map((b) => ({
    id: String(b.id),
    title: str(b.title),
    text: str(b.text),
    image: mediaUrl(b.image, 'hero'),
    imageAlt: mediaAlt(b.image),
    pos: str(b.imagePosition, '50% 50%'),
    action: str(b.actionLabel, 'გაიგე მეტი'),
    href: linkHref(b.link),
  }))
}

/* ---------- Offers ---------- */
export type OfferVM = {
  id: string
  slug: string
  href: string
  product: string
  productLabel: string
  productShort: string
  icon: string
  type: string
  typeLabel: string
  cat: string
  catLabel: string
  /** Usable online (filter group "ფორმატი") */
  online: boolean
  cities: string[]
  where: string
  value: string
  pct: number
  note: string
  title: string
  text: string
  image: string
  imageAlt: string
  share: ShareImage | null
  pos: string
  from: string
  until: string
  unlimited: boolean
  valid: string
  period: string
  body: unknown
  steps: string[]
  terms: string[]
  partner: { name: string; phone: string; address: string; website: string }
  featured: boolean
}

const label = (list: { label: string; value: string }[], id: string) => list.find((x) => x.value === id)?.label || ''

function offerVM(o: AnyDoc, locale: Locale): OfferVM {
  const pr = productOf(o.product)
  const cat = itemOf(o.category)
  const cityItems = (Array.isArray(o.cities) ? o.cities : []).map(itemOf).filter((c: ListItem | null): c is ListItem => !!c)
  const where = o.type === 'partner' ? [o.online ? 'ონლაინ' : '', ...cityItems.map((c: ListItem) => c.name)].filter(Boolean).join(', ') : 'ონლაინ, ტაო დაზღვევის პორტალზე'
  return {
    id: String(o.id),
    slug: str(o.slug),
    href: '/offers/' + str(o.slug),
    product: pr?.key || '',
    productLabel: pr?.name || '',
    productShort: pr?.short || '',
    icon: pr?.icon || 'shield-tick',
    type: str(o.type, 'discount'),
    typeLabel: label(OFFER_TYPES, o.type),
    cat: cat?.key || '',
    catLabel: cat?.name || '',
    online: !!o.online,
    cities: cityItems.map((c: ListItem) => c.key),
    where,
    value: str(o.value),
    pct: Number(o.pct) || 0,
    note: str(o.note),
    title: str(o.title),
    text: str(o.excerpt),
    image: mediaUrl(o.image, 'wide'),
    imageAlt: mediaAlt(o.image),
    share: shareImage(o.image),
    pos: str(o.imagePosition, '50% 50%'),
    from: str(o.from),
    until: o.unlimited ? '' : str(o.until),
    unlimited: !!o.unlimited,
    valid: o.unlimited ? (locale === 'en' ? 'No end date' : 'მოქმედებს უვადოდ') : o.until ? fmtUntil(locale, o.until) : '',
    period: o.unlimited
      ? o.from ? (locale === 'en' ? 'From ' + fmtDMY(o.from) + ', no end date' : fmtDMY(o.from) + '-დან, უვადოდ') : locale === 'en' ? 'No end date' : 'უვადოდ'
      : o.from && o.until ? fmtDMY(o.from) + ' - ' + fmtDMY(o.until) : '',
    body: o.body ?? null,
    steps: Array.isArray(o.steps) ? o.steps.map((s: AnyDoc) => str(s.text)) : [],
    terms: Array.isArray(o.terms) ? o.terms.map((s: AnyDoc) => str(s.text)) : [],
    partner: { name: str(o.partner?.name), phone: str(o.partner?.phone), address: str(o.partner?.address), website: str(o.partner?.website) },
    featured: !!o.featured,
  }
}

export async function getOffers(locale: Locale, opts: { activeOnly?: boolean; product?: string } = {}): Promise<OfferVM[]> {
  const payload = await getPayload()
  const and: AnyDoc[] = []
  if (opts.activeOnly !== false) and.push(activeOffer())
  if (opts.product) and.push({ 'product.key': { equals: opts.product } })
  const res = await payload.find({ collection: 'offers', locale, fallbackLocale: 'ka', where: and.length ? { and } : undefined, sort: '-from', limit: 200, depth: 1 })
  return (res.docs as AnyDoc[]).map((o) => offerVM(o, locale))
}

export async function getOffer(locale: Locale, slug: string): Promise<OfferVM | null> {
  const payload = await getPayload()
  const res = await payload.find({ collection: 'offers', locale, fallbackLocale: 'ka', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const d = res.docs[0] as AnyDoc | undefined
  return d ? offerVM(d, locale) : null
}

/* ---------- News ---------- */
export type NewsVM = {
  id: string
  slug: string
  href: string
  cat: string
  catLabel: string
  product: ProductVM | null
  dateISO: string
  date: string
  title: string
  excerpt: string
  lead: string
  image: string
  imageAlt: string
  share: ShareImage | null
  pos: string
  body: unknown
  readTime: number
}

function textLength(node: unknown): number {
  if (!node || typeof node !== 'object') return 0
  const n = node as AnyDoc
  let len = typeof n.text === 'string' ? n.text.split(/\s+/).length : 0
  const kids = n.children || n.root?.children
  if (Array.isArray(kids)) for (const k of kids) len += textLength(k)
  return len
}

function newsVM(n: AnyDoc, locale: Locale): NewsVM {
  const words = (str(n.lead) + ' ' + str(n.excerpt)).split(/\s+/).length + textLength(n.body)
  return {
    id: String(n.id),
    slug: str(n.slug),
    href: '/news/' + str(n.slug),
    cat: itemOf(n.category)?.key || '',
    catLabel: itemOf(n.category)?.name || '',
    product: productOf(n.product),
    dateISO: str(n.date),
    date: n.date ? fmtDate(locale, n.date) : '',
    title: str(n.title),
    excerpt: str(n.excerpt),
    lead: str(n.lead),
    image: mediaUrl(n.image, 'wide'),
    imageAlt: mediaAlt(n.image),
    share: shareImage(n.image),
    pos: str(n.imagePosition, '50% 50%'),
    body: n.body ?? null,
    readTime: Math.max(2, Math.round(words / 120)),
  }
}

export async function getNews(locale: Locale, limit = 100): Promise<NewsVM[]> {
  const payload = await getPayload()
  const res = await payload.find({ collection: 'news', locale, fallbackLocale: 'ka', where: { published: { equals: true } }, sort: '-date', limit, depth: 1 })
  return (res.docs as AnyDoc[]).map((n) => newsVM(n, locale))
}

export async function getNewsItem(locale: Locale, slug: string): Promise<NewsVM | null> {
  const payload = await getPayload()
  const res = await payload.find({ collection: 'news', locale, fallbackLocale: 'ka', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const d = res.docs[0] as AnyDoc | undefined
  return d ? newsVM(d, locale) : null
}

/* ---------- Documents ---------- */
export type DocumentVM = {
  id: string
  title: string
  section: string
  type: string
  product: string
  prodLabel: string
  prodShort: string
  icon: string
  dateISO: string
  year: string
  quarter: string
  month: string
  code: string
  size: string
  url: string
}

const fmtSize = (bytes: number) => (bytes >= 1024 * 1024 ? (bytes / 1024 / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB')

export async function getDocuments(locale: Locale, section: 'legal' | 'financial' | 'complaints' | 'privacy' | 'other'): Promise<DocumentVM[]> {
  const payload = await getPayload()
  const res = await payload.find({ collection: 'documents', locale, fallbackLocale: 'ka', where: { section: { equals: section } }, sort: '-date', limit: 500, depth: 1 })
  return (res.docs as AnyDoc[]).map((d) => {
    const pl = productOf(d.product)
    return {
      id: String(d.id),
      title: str(d.title),
      section: str(d.section),
      type: str(d.docType),
      product: pl?.key || 'general',
      prodLabel: pl?.name || '',
      prodShort: pl?.short || '',
      icon: pl?.icon || 'document-text',
      dateISO: str(d.date),
      year: str(d.date).slice(0, 4),
      quarter: str(d.quarter),
      month: d.date ? fmtMonth(locale, d.date) : '',
      code: str(d.code),
      size: typeof d.filesize === 'number' ? fmtSize(d.filesize) : '',
      url: str(d.url),
    }
  })
}

/* ---------- Pages ---------- */
export type PageVM = { title: string; intro: string; body: unknown; effectiveDate: string }

export async function getPage(locale: Locale, slug: string): Promise<PageVM | null> {
  const payload = await getPayload()
  const res = await payload.find({ collection: 'pages', locale, fallbackLocale: 'ka', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const d = res.docs[0] as AnyDoc | undefined
  if (!d) return null
  return { title: str(d.title), intro: str(d.intro), body: d.body ?? null, effectiveDate: d.effectiveDate ? fmtDate(locale, d.effectiveDate) : '' }
}
