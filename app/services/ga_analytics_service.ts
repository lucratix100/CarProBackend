import { createSign } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import env from '#start/env'

type ServiceAccount = {
  client_email: string
  private_key: string
  token_uri?: string
}

export type GaTrafficReport = {
  range: '7d' | '30d'
  activeUsers: number
  sessions: number
  pageViews: number
  avgSessionDurationSec: number
  topPages: { path: string; views: number }[]
  sources: { source: string; sessions: number }[]
  devices: { device: string; sessions: number }[]
  countries: { country: string; sessions: number }[]
  viewsByDay: { date: string; pageViews: number; activeUsers: number }[]
  fetchedAt: string
}

type RunReportResponse = {
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>
    metricValues?: Array<{ value?: string }>
  }>
  totals?: Array<{
    metricValues?: Array<{ value?: string }>
  }>
}

const CACHE_TTL_MS = 5 * 60 * 1000
let reportCache: { value: GaTrafficReport; expiresAt: number } | null = null
let tokenCache: { value: string; expiresAt: number } | null = null

export function isGaDataApiConfigured() {
  return Boolean(env.get('GA_PROPERTY_ID') && resolveCredentialsPath())
}

function resolveCredentialsPath() {
  return env.get('GA_CREDENTIALS') || env.get('DOCUMENT_AI_CREDENTIALS') || null
}

/**
 * Rapport GA4 (7 derniers jours) via Data API.
 * Cache mémoire 5 min pour limiter les appels.
 */
export async function fetchGaTrafficReport(): Promise<GaTrafficReport | null> {
  if (!isGaDataApiConfigured()) return null

  const now = Date.now()
  if (reportCache && reportCache.expiresAt > now) return reportCache.value

  try {
    const report = await runGaBatch()
    reportCache = { value: report, expiresAt: now + CACHE_TTL_MS }
    return report
  } catch (error) {
    // Ne bloque pas le dashboard produit si GA est down / mal configuré.
    console.error('[ga-analytics]', error instanceof Error ? error.message : error)
    return null
  }
}

async function runGaBatch(): Promise<GaTrafficReport> {
  const propertyId = String(env.get('GA_PROPERTY_ID')).replace(/^properties\//, '')
  const credentialsPath = app.makePath(resolveCredentialsPath()!)
  const account = JSON.parse(await readFile(credentialsPath, 'utf8')) as ServiceAccount
  const accessToken = await fetchAccessToken(account)

  const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:batchRunReports`
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [
        // 0 — totaux 7 j
        {
          dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
          metrics: [
            { name: 'activeUsers' },
            { name: 'sessions' },
            { name: 'screenPageViews' },
            { name: 'averageSessionDuration' },
          ],
        },
        // 1 — top pages
        {
          dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
          dimensions: [{ name: 'pagePath' }],
          metrics: [{ name: 'screenPageViews' }],
          orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
          limit: 8,
        },
        // 2 — sources
        {
          dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
          dimensions: [{ name: 'sessionSource' }],
          metrics: [{ name: 'sessions' }],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 8,
        },
        // 3 — devices
        {
          dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
          dimensions: [{ name: 'deviceCategory' }],
          metrics: [{ name: 'sessions' }],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 5,
        },
        // 4 — countries
        {
          dateRanges: [{ startDate: '7daysAgo', endDate: 'today' }],
          dimensions: [{ name: 'country' }],
          metrics: [{ name: 'sessions' }],
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
          limit: 8,
        },
        // 5 — série journalière
        {
          dateRanges: [{ startDate: '13daysAgo', endDate: 'today' }],
          dimensions: [{ name: 'date' }],
          metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
          orderBys: [{ dimension: { dimensionName: 'date' }, desc: false }],
        },
      ],
    }),
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`GA Data API ${response.status}: ${detail.slice(0, 400)}`)
  }

  const payload = (await response.json()) as { reports?: RunReportResponse[] }
  const reports = payload.reports ?? []
  const totals = reports[0]
  const topPages = reports[1]
  const sources = reports[2]
  const devices = reports[3]
  const countries = reports[4]
  const byDay = reports[5]

  const metric = (report: RunReportResponse | undefined, index: number) => {
    const raw =
      report?.rows?.[0]?.metricValues?.[index]?.value ??
      report?.totals?.[0]?.metricValues?.[index]?.value ??
      '0'
    return Number(raw) || 0
  }

  const dimMetricRows = (
    report: RunReportResponse | undefined,
    map: (dim: string, metrics: number[]) => { [k: string]: string | number }
  ) =>
    (report?.rows ?? []).map((row) => {
      const dim = row.dimensionValues?.[0]?.value || '—'
      const metrics = (row.metricValues ?? []).map((m) => Number(m.value) || 0)
      return map(dim, metrics)
    })

  return {
    range: '7d',
    activeUsers: metric(totals, 0),
    sessions: metric(totals, 1),
    pageViews: metric(totals, 2),
    avgSessionDurationSec: Math.round(metric(totals, 3)),
    topPages: dimMetricRows(topPages, (path, [views]) => ({
      path,
      views: views ?? 0,
    })) as GaTrafficReport['topPages'],
    sources: dimMetricRows(sources, (source, [sessions]) => ({
      source: source === '(direct)' ? 'Direct' : source,
      sessions: sessions ?? 0,
    })) as GaTrafficReport['sources'],
    devices: dimMetricRows(devices, (device, [sessions]) => ({
      device,
      sessions: sessions ?? 0,
    })) as GaTrafficReport['devices'],
    countries: dimMetricRows(countries, (country, [sessions]) => ({
      country,
      sessions: sessions ?? 0,
    })) as GaTrafficReport['countries'],
    viewsByDay: (byDay?.rows ?? []).map((row) => {
      const rawDate = row.dimensionValues?.[0]?.value || ''
      // GA renvoie YYYYMMDD
      const date =
        rawDate.length === 8
          ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
          : rawDate
      return {
        date,
        pageViews: Number(row.metricValues?.[0]?.value) || 0,
        activeUsers: Number(row.metricValues?.[1]?.value) || 0,
      }
    }),
    fetchedAt: new Date().toISOString(),
  }
}

async function fetchAccessToken(account: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000)
  if (tokenCache && tokenCache.expiresAt > now + 60) return tokenCache.value

  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = base64url(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/analytics.readonly',
      aud: account.token_uri || 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  )
  const unsigned = `${header}.${claim}`
  const signer = createSign('RSA-SHA256')
  signer.update(unsigned)
  const assertion = `${unsigned}.${signer.sign(account.private_key).toString('base64url')}`

  const response = await fetch(account.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Jeton GA ${response.status}: ${detail.slice(0, 300)}`)
  }

  const json = (await response.json()) as { access_token?: string; expires_in?: number }
  if (!json.access_token) throw new Error('Jeton GA absent')
  tokenCache = {
    value: json.access_token,
    expiresAt: now + (json.expires_in ?? 3600),
  }
  return json.access_token
}

function base64url(value: string) {
  return Buffer.from(value).toString('base64url')
}
