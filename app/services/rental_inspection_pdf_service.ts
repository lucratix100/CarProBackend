import PDFDocument from 'pdfkit'
import { DateTime } from 'luxon'
import app from '@adonisjs/core/services/app'
import type Rental from '#models/rental'
import type RentalInspection from '#models/rental_inspection'
import Agency from '#models/agency'
import Setting from '#models/setting'
import { resolvePublicLogoPath } from '#services/agency_logo_upload_service'
import { headerTheme, type DocumentTheme } from '#services/document_header_color'
import { resolvePdfLogoBuffer } from '#services/brand_assets'
import { loadSharp } from '#services/sharp_loader'
import {
  FUEL_LABELS,
  SLOT_LABELS,
  fuelDeltaLabel,
  inspectionComparison,
  type InspectionSlot,
} from '#services/rental_inspection_rules'

const C = {
  ink: '#0f172a',
  body: '#334155',
  muted: '#64748b',
  line: '#cbd5e1',
  lineSoft: '#e2e8f0',
  danger: '#b91c1c',
  dangerBg: '#fef2f2',
} as const

const M = { left: 40, right: 40, top: 32, bottom: 40 }
const PAGE_W = 595.28
const PAGE_H = 841.89
const CONTENT_W = PAGE_W - M.left - M.right

type Doc = InstanceType<typeof PDFDocument>

function formatNumber(value: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
    .format(value)
    .replace(/[\u202f\u00a0]/g, ' ')
}

function dateFr(value: DateTime | null | undefined, withTime = false) {
  if (!value || !value.isValid) return '—'
  return value
    .setZone('Africa/Dakar')
    .setLocale('fr')
    .toFormat(withTime ? "dd LLL yyyy 'à' HH'h'mm" : 'dd LLLL yyyy')
}

function yesNo(value: boolean | undefined) {
  return value ? 'Oui' : 'Non'
}

/** Photo réduite pour le PDF (le fichier stocké fait déjà ~200 Ko). */
async function thumb(relativePath: string, width = 520): Promise<Buffer | null> {
  try {
    const sharp = await loadSharp()
    return await sharp(app.makePath(relativePath), { failOn: 'none' })
      .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 70 })
      .toBuffer()
  } catch {
    return null
  }
}

async function signatureImage(relativePath: string): Promise<Buffer | null> {
  try {
    const sharp = await loadSharp()
    return await sharp(app.makePath(relativePath), { failOn: 'none' }).png().toBuffer()
  } catch {
    return null
  }
}

export default class RentalInspectionPdfService {
  async generate(rental: Rental, inspections: RentalInspection[]) {
    await rental.load('client')
    await rental.load('vehicle')
    const settings = await Setting.current(rental.agencyId)
    const agency = await Agency.find(rental.agencyId)
    const publicLogoPath = agency && settings ? resolvePublicLogoPath(agency, settings) : null
    const logo = await resolvePdfLogoBuffer(publicLogoPath ? app.makePath(publicLogoPath) : null)
    const theme = headerTheme(settings.documentHeaderColor)

    const departure = inspections.find((row) => row.kind === 'departure') ?? null
    const ret = inspections.find((row) => row.kind === 'return') ?? null
    const ordered = [departure, ret].filter((row): row is RentalInspection => row !== null)

    // Images chargées avant d’ouvrir le document (pdfkit est synchrone).
    const photoBuffers = new Map<number, Buffer | null>()
    const signatures = new Map<number, Buffer | null>()
    for (const inspection of ordered) {
      signatures.set(inspection.id, await signatureImage(inspection.signaturePath))
      for (const photo of inspection.photos ?? []) {
        photoBuffers.set(photo.id, await thumb(photo.path))
      }
    }

    const ref = `EDL-${String(rental.id).padStart(5, '0')}`

    return new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 0,
        info: { Title: `État des lieux ${ref}`, Author: settings.companyName },
      })
      const chunks: Buffer[] = []
      doc.on('data', (chunk) => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      let y = this.#header(doc, settings.companyName, ref, logo, theme)

      const ensure = (height: number) => {
        if (y + height > PAGE_H - M.bottom) {
          doc.addPage()
          y = M.top
        }
      }

      // Location
      y = this.#section(doc, 'Location', y, theme)
      const vehicle = rental.vehicle
      const client = rental.client
      const half = (CONTENT_W - 20) / 2
      const left: Array<[string, string]> = [
        ['Client', client?.fullName || '—'],
        ['Téléphone', client?.phone || '—'],
        ['Location', `n°${rental.id}`],
      ]
      const right: Array<[string, string]> = [
        ['Véhicule', vehicle?.label || '—'],
        ['Immatriculation', vehicle?.plate || '—'],
        ['Période', `${dateFr(rental.startDate)} – ${dateFr(rental.endDate)}`],
      ]
      let ly = y
      let ry = y
      for (const [label, value] of left)
        ly = this.#field(doc, label, value, M.left, ly, 70, half - 70)
      for (const [label, value] of right)
        ry = this.#field(doc, label, value, M.left + half + 20, ry, 80, half - 80)
      y = Math.max(ly, ry) + 10

      // Relevés départ / retour
      y = this.#section(doc, 'Relevés', y, theme)
      const colLabel = 130
      const colW = (CONTENT_W - colLabel) / 2
      doc
        .save()
        .rect(M.left, y - 2, CONTENT_W, 16)
        .fill(theme.accentSoft)
        .restore()
      doc.font('Helvetica-Bold').fontSize(8).fillColor(C.ink)
      doc.text('', M.left + 6, y + 2, { width: colLabel })
      doc.text('Départ', M.left + colLabel, y + 2, { width: colW })
      doc.text('Retour', M.left + colLabel + colW, y + 2, { width: colW })
      y += 18
      const cell = (
        inspection: RentalInspection | null,
        pick: (row: RentalInspection) => string
      ) => (inspection ? pick(inspection) : 'Non fait')
      const rows: Array<[string, (row: RentalInspection) => string]> = [
        ['Date', (row) => dateFr(row.createdAt, true)],
        ['Kilométrage', (row) => `${formatNumber(row.mileage)} km`],
        ['Carburant', (row) => FUEL_LABELS[row.fuelLevel] ?? '—'],
        ['Roue de secours', (row) => yesNo(row.equipment?.spareWheel)],
        ['Cric', (row) => yesNo(row.equipment?.jack)],
        ['Papiers du véhicule', (row) => yesNo(row.equipment?.papers)],
        ['Clés remises', (row) => String(row.equipment?.keys ?? 0)],
        ['Remarques', (row) => row.notes || '—'],
        ['Fait par', (row) => row.createdBy?.fullName || '—'],
      ]
      for (const [label, pick] of rows) {
        const a = cell(departure, pick)
        const b = cell(ret, pick)
        doc.font('Helvetica').fontSize(8.5)
        const h = Math.max(
          doc.heightOfString(a, { width: colW - 8 }),
          doc.heightOfString(b, { width: colW - 8 }),
          10
        )
        ensure(h + 8)
        doc.font('Helvetica').fontSize(8).fillColor(C.muted)
        doc.text(label, M.left + 6, y, { width: colLabel - 10 })
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(departure ? C.ink : C.muted)
        doc.text(a, M.left + colLabel, y, { width: colW - 8 })
        doc.fillColor(ret ? C.ink : C.muted)
        doc.text(b, M.left + colLabel + colW, y, { width: colW - 8 })
        y += h + 4
        doc
          .save()
          .moveTo(M.left, y)
          .lineTo(M.left + CONTENT_W, y)
          .lineWidth(0.5)
          .strokeColor(C.lineSoft)
          .stroke()
          .restore()
        y += 4
      }

      const damagesOf = (row: RentalInspection | null) =>
        (row?.photos ?? []).filter((photo) => photo.slot === 'damage')

      // Bilan quand les deux sont faits
      if (departure && ret) {
        // Pas de « ...ret » : un modèle Lucid garde ses colonnes hors des propriétés propres.
        const comparison = inspectionComparison(departure, ret, damagesOf(ret).length)
        ensure(80)
        y += 6
        y = this.#section(doc, 'Bilan du retour', y, theme)
        const summary: Array<[string, string]> = [
          ['Distance parcourue', `${formatNumber(comparison.distance ?? 0)} km`],
          ['Carburant', fuelDeltaLabel(comparison.fuelDelta)],
          [
            'Nouveaux dégâts',
            comparison.newDamages === 0 ? 'Aucun' : String(comparison.newDamages),
          ],
        ]
        if (ret.depositRetained > 0) {
          summary.push([
            'Retenue sur caution',
            `${formatNumber(ret.depositRetained)} F CFA — ${ret.retentionReason ?? ''}`,
          ])
        }
        for (const [label, value] of summary) {
          ensure(16)
          y = this.#field(doc, label, value, M.left, y, 130, CONTENT_W - 130)
        }
        y += 6
      }

      // Dégâts relevés
      for (const row of ordered) {
        const damages = damagesOf(row)
        ensure(40)
        y += 4
        y = this.#section(
          doc,
          row.kind === 'departure' ? 'Dégâts déjà présents au départ' : 'Nouveaux dégâts au retour',
          y,
          theme
        )
        doc.font('Helvetica').fontSize(8.5).fillColor(C.body)
        if (damages.length === 0) {
          doc.text('Aucun dégât relevé.', M.left, y, { width: CONTENT_W })
          y += 14
        } else {
          damages.forEach((photo, index) => {
            const line = `${index + 1}. ${photo.note ?? ''}`
            const h = doc.heightOfString(line, { width: CONTENT_W })
            ensure(h + 4)
            doc.fillColor(row.kind === 'return' ? C.danger : C.body)
            doc.text(line, M.left, y, { width: CONTENT_W })
            y += h + 3
          })
        }
        y += 4
      }

      // Signatures
      ensure(110)
      y += 4
      y = this.#section(doc, 'Signatures du client', y, theme)
      const boxW = (CONTENT_W - 20) / 2
      const boxes: Array<[string, RentalInspection | null]> = [
        ['Au départ', departure],
        ['Au retour', ret],
      ]
      boxes.forEach(([label, row], index) => {
        const x = M.left + index * (boxW + 20)
        doc
          .save()
          .roundedRect(x, y, boxW, 84, 6)
          .lineWidth(0.6)
          .strokeColor(C.line)
          .stroke()
          .restore()
        doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C.muted)
        doc.text(label.toUpperCase(), x + 8, y + 6, { width: boxW - 16 })
        const image = row ? signatures.get(row.id) : null
        if (image) {
          try {
            doc.image(image, x + 8, y + 18, {
              fit: [boxW - 16, 44],
              align: 'center',
              valign: 'center',
            })
          } catch {
            // signature illisible : le nom suffit
          }
        }
        doc.font('Helvetica').fontSize(7.5).fillColor(C.body)
        doc.text(
          row ? `${row.signerName} · ${dateFr(row.createdAt, true)}` : 'Non fait',
          x + 8,
          y + 68,
          { width: boxW - 16 }
        )
      })
      y += 96

      // Photos
      const perRow = 3
      const gap = 10
      const photoW = (CONTENT_W - gap * (perRow - 1)) / perRow
      const photoH = photoW * 0.75
      for (const row of ordered) {
        const photos = row.photos ?? []
        if (photos.length === 0) continue
        ensure(40 + photoH)
        y += 6
        y = this.#section(
          doc,
          row.kind === 'departure' ? 'Photos du départ' : 'Photos du retour',
          y,
          theme
        )
        photos.forEach((photo, index) => {
          const col = index % perRow
          if (col === 0 && index > 0) y += photoH + 30
          if (col === 0) ensure(photoH + 30)
          const x = M.left + col * (photoW + gap)
          const image = photoBuffers.get(photo.id)
          doc.save().rect(x, y, photoW, photoH).fill('#f1f5f9').restore()
          if (image) {
            try {
              doc.image(image, x, y, { fit: [photoW, photoH], align: 'center', valign: 'center' })
            } catch {
              // image illisible : on garde le cadre et la légende
            }
          }
          const isDamage = photo.slot === 'damage'
          doc
            .font('Helvetica-Bold')
            .fontSize(7.5)
            .fillColor(isDamage ? C.danger : C.ink)
          doc.text(SLOT_LABELS[photo.slot as InspectionSlot] ?? photo.slot, x, y + photoH + 3, {
            width: photoW,
          })
          if (photo.note) {
            doc.font('Helvetica').fontSize(7).fillColor(C.body)
            doc.text(photo.note, x, y + photoH + 13, { width: photoW, height: 16, ellipsis: true })
          }
        })
        y += photoH + 34
      }

      doc.end()
    })
  }

  #header(doc: Doc, company: string, ref: string, logo: Buffer | null, theme: DocumentTheme) {
    const y = M.top
    const h = 64
    doc
      .save()
      .rect(0, 0, PAGE_W, y + h)
      .fill(theme.background)
      .restore()
    const size = 46
    let usedLogo = false
    if (logo) {
      doc.save()
      try {
        doc.roundedRect(M.left, y + 6, size, size, 8).clip()
        doc.image(logo, M.left, y + 6, { fit: [size, size], align: 'center', valign: 'center' })
        usedLogo = true
      } catch {
        usedLogo = false
      } finally {
        doc.restore()
      }
    }
    if (!usedLogo) {
      doc
        .save()
        .roundedRect(M.left, y + 6, size, size, 8)
        .fill(theme.badge)
        .restore()
      doc.font('Helvetica-Bold').fontSize(13).fillColor(theme.badgeInk)
      doc.text('MP', M.left + 12, y + 22)
    }
    doc.font('Helvetica-Bold').fontSize(13).fillColor(theme.ink)
    doc.text(company, M.left + size + 12, y + 14, { width: CONTENT_W / 2 })
    doc.font('Helvetica').fontSize(8).fillColor(theme.muted)
    doc.text('Location de véhicules', M.left + size + 12, y + 32)
    doc.font('Helvetica-Bold').fontSize(12).fillColor(theme.ink)
    doc.text('ÉTAT DES LIEUX', M.left, y + 12, { width: CONTENT_W, align: 'right' })
    doc.font('Helvetica').fontSize(8).fillColor(theme.muted)
    doc.text(ref, M.left, y + 30, { width: CONTENT_W, align: 'right' })
    doc.text(`Édité le ${dateFr(DateTime.now())}`, M.left, y + 42, {
      width: CONTENT_W,
      align: 'right',
    })
    return y + h + 18
  }

  #section(doc: Doc, title: string, y: number, theme: DocumentTheme) {
    doc.font('Helvetica-Bold').fontSize(9).fillColor(theme.accent)
    doc.text(title.toUpperCase(), M.left, y, { width: CONTENT_W, characterSpacing: 0.4 })
    doc
      .save()
      .moveTo(M.left, y + 14)
      .lineTo(M.left + CONTENT_W, y + 14)
      .lineWidth(0.8)
      .strokeColor(theme.accent)
      .stroke()
      .restore()
    return y + 22
  }

  #field(
    doc: Doc,
    label: string,
    value: string,
    x: number,
    y: number,
    labelW: number,
    valueW: number
  ) {
    doc.font('Helvetica').fontSize(8).fillColor(C.muted)
    doc.text(label, x, y, { width: labelW })
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor(C.ink)
    const h = doc.heightOfString(value, { width: valueW })
    doc.text(value, x + labelW, y, { width: valueW })
    return y + Math.max(13, h + 4)
  }
}
