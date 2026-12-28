import vine from '@vinejs/vine'

const email = () => vine.string().email().maxLength(254).toLowerCase()

export const createAgencyValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(160),
  slug: vine
    .string()
    .trim()
    .minLength(2)
    .maxLength(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  notes: vine.string().trim().maxLength(2000).optional(),
  cityId: vine.number().positive(),
  adminFullName: vine.string().trim().minLength(2).maxLength(120),
  adminEmail: email().unique({ table: 'users', column: 'email' }),
  adminPhone: vine.string().trim().minLength(5).maxLength(40),
  vehicleLimit: vine.number().min(0).max(100000),
  staffLimit: vine.number().min(0).max(100000),
})

export const updateAgencyValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(160).optional(),
  notes: vine.string().trim().maxLength(2000).nullable().optional(),
  isActive: vine.boolean().optional(),
  isVerified: vine.boolean().optional(),
  canUseCustomLogo: vine.boolean().optional(),
  canUseCustomSignature: vine.boolean().optional(),
  cityId: vine.number().positive().nullable().optional(),
  publishOnMarketplace: vine.boolean().optional(),
  clearMarketplacePublishBan: vine.boolean().optional(),
  vehicleLimit: vine.number().min(0).max(100000).nullable().optional(),
  staffLimit: vine.number().min(0).max(100000).nullable().optional(),
  staffModuleEnabled: vine.boolean().optional(),
  staffPaused: vine.boolean().optional(),
  acceptOwnerApplications: vine.boolean().optional(),
  /** Suivi GPS ouvert à l’agence (et, si elle le décide, à ses propriétaires). */
  gpsEnabled: vine.boolean().optional(),
})

export const rejectAgencyLogoValidator = vine.create({
  reason: vine.string().trim().maxLength(500).optional(),
})

export const rejectAgencySignatureValidator = vine.create({
  reason: vine.string().trim().maxLength(500).optional(),
})

export const inviteAgencyAdminValidator = vine.create({
  fullName: vine.string().trim().minLength(2).maxLength(120),
  email: email().unique({ table: 'users', column: 'email' }),
  phone: vine.string().trim().minLength(5).maxLength(40),
})

export const deleteAgencyValidator = vine.create({
  confirmation: vine.string().trim().minLength(1).maxLength(160),
})
