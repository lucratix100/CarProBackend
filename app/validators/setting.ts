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
  pricingRules: vine
    .object({
      weekendPercent: vine.number().withoutDecimals().min(0).max(200),
      seasons: vine
        .array(
          vine.object({
            name: vine.string().trim().minLength(1).maxLength(60),
            startDate: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            endDate: vine.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            percent: vine.number().withoutDecimals().min(1).max(200),
          })
        )
        .maxLength(20),
      longStay: vine
        .array(
          vine.object({
            minDays: vine.number().withoutDecimals().min(2).max(365),
            percent: vine.number().withoutDecimals().min(1).max(90),
          })
        )
        .maxLength(5),
    })
    .nullable()
    .optional(),
  deliveryOptions: vine
    .object({
      places: vine
        .array(
          vine.object({
            id: vine.string().trim().maxLength(48).optional(),
            name: vine.string().trim().minLength(1).maxLength(80),
            kind: vine.enum(['airport', 'hotel', 'zone'] as const),
            price: vine.number().withoutDecimals().min(0).max(1000000),
          })
        )
        .maxLength(20),
      customAddress: vine.object({
        enabled: vine.boolean(),
        price: vine.number().withoutDecimals().min(0).max(1000000),
      }),
    })
    .nullable()
    .optional(),
  loyaltyOptions: vine
    .object({
      enabled: vine.boolean(),
      loyaltyPercent: vine.number().withoutDecimals().min(0).max(50),
      referralPercent: vine.number().withoutDecimals().min(0).max(50),
    })
    .nullable()
    .optional(),
  monthlyOwnerStatements: vine.boolean().optional(),
  documentHeaderColor: vine
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
})
