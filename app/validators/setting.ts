import vine from '@vinejs/vine'

export const updateSettingsValidator = vine.create({
  companyName: vine.string().trim().minLength(2).maxLength(160).optional(),
  commissionPerDay: vine.number().min(0).optional(),
  tvaRate: vine.number().min(0).max(1).optional(),
  rentalConditions: vine.string().trim().maxLength(10000).nullable().optional(),
  depositAmount: vine.number().min(0).nullable().optional(),
  depositMode: vine.enum(['fixed', 'percent']).optional(),
  depositPercent: vine.number().min(0).max(500).nullable().optional(),
  depositMinimum: vine.number().min(0).nullable().optional(),
  whatsappPhone: vine.string().trim().maxLength(32).nullable().optional(),
  documentHeaderColor: vine
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
})
