import Vehicle from '#models/vehicle'
import Rental from '#models/rental'
import Maintenance from '#models/maintenance'
import VehicleExpense from '#models/vehicle_expense'
import VehicleSale from '#models/vehicle_sale'
import VehicleComplianceDocument from '#models/vehicle_compliance_document'
import { occupancyEndExclusive, rentalFinancials, todayISO } from '#services/finance_service'
import {
  isExpenseApplied,
  isOwnerCharge,
  scopeAppliedExpenses,
} from '#services/maintenance_expense_service'
import {
  complianceKindLabel,
  complianceSpentOn,
  isComplianceCostApplied,
} from '#services/compliance_document_service'

export type VehicleSummaryOptions = {
  /** Masquer commission / CA brut pour le portail owner */
  ownerView?: boolean
}

export default class VehicleSummaryService {
  async build(vehicle: Vehicle, options: VehicleSummaryOptions = {}) {
    const today = todayISO()
    const isAgencyOwned = vehicle.ownerId === null

    const rentals = await Rental.query()
      .where('vehicleId', vehicle.id)
      .whereNot('status', 'Annulée')
      .preload('client')
      .orderBy('startDate', 'desc') 

    const allMaintenances = await Maintenance.query()
      .where('vehicleId', vehicle.id)
      .whereNull('cancelledAt')
      .orderBy('performedOn', 'desc')
      .orderBy('id', 'desc')

    const appliedMaintenances = (await scopeAppliedExpenses(
      Maintenance.query().where('vehicleId', vehicle.id)
    )
      .orderBy('performedOn', 'desc')
      .orderBy('id', 'desc')) as Maintenance[]

    const vehicleExpenses = await VehicleExpense.query()
      .where('vehicleId', vehicle.id)
      .orderBy('spentOn', 'desc')
      .orderBy('id', 'desc')

    const soldSales = await VehicleSale.query()
      .where('vehicleId', vehicle.id)
      .where('status', 'sold')

    let saleFinalTotal = 0
    let saleAgencyCommission = 0
    let saleOwnerNet = 0
    for (const sale of soldSales) {
      const finalPrice = Number(sale.finalPrice ?? sale.offeredPrice ?? 0)
      const commission = Number(sale.agencyCommission ?? 0)
      saleFinalTotal += finalPrice
      saleAgencyCommission += commission
      saleOwnerNet += Math.max(0, finalPrice - commission)
    }

    let daysRented = 0
    let netRevenue = 0
    let grossRevenue = 0
    let activeRentals = 0
    const rentalLines = []

    for (const rental of rentals) {
      const finance = await rentalFinancials(rental)
      daysRented += finance.days
      netRevenue += finance.netTotal
      grossRevenue += finance.grossTotal
      if (
        rental.status === 'En cours' &&
        rental.startDate.toISODate()! <= today &&
        occupancyEndExclusive(rental.startDate.toISODate()!, rental.endDate.toISODate()!) > today
      ) {
        activeRentals += 1
      }

      rentalLines.push({
        rentalId: rental.id,
        startDate: rental.startDate,
        endDate: rental.endDate,
        status: rental.status,
        days: finance.days,
        netTotal: finance.netTotal,
        ...(options.ownerView
          ? {}
          : {
              grossTotal: finance.grossTotal,
              clientName: rental.client?.fullName ?? null,
            }),
      })
    }

    if (isAgencyOwned) {
      grossRevenue += saleFinalTotal
    } else {
      grossRevenue += saleAgencyCommission
      netRevenue += saleOwnerNet
    }

    let ownerMaintenance = 0
    let agencyMaintenance = 0
    const maintenanceLines = appliedMaintenances.flatMap((row) => {
      const cost = Number(row.cost || 0)
      const chargedTo = isOwnerCharge(vehicle.ownerId, row.chargedTo)
        ? ('owner' as const)
        : ('agency' as const)
      if (chargedTo === 'owner') ownerMaintenance += cost
      else agencyMaintenance += cost
      if (options.ownerView && chargedTo === 'agency') return []
      return [
        {
          source: 'maintenance' as 'maintenance' | 'compliance',
          id: row.id,
          maintenanceId: row.id,
          type: row.type,
          spentOn: row.performedOn,
          performedOn: row.performedOn,
          cost,
          amount: cost,
          provider: row.provider,
          description: row.description,
          isApplied: true,
          chargedTo,
        },
      ]
    })

    const complianceDocs = await VehicleComplianceDocument.query().where('vehicleId', vehicle.id)
    let pendingComplianceCount = 0
    let pendingComplianceTotal = 0
    for (const row of complianceDocs) {
      const cost = Number(row.cost || 0)
      const chargedTo = isOwnerCharge(vehicle.ownerId, row.chargedTo)
        ? ('owner' as const)
        : ('agency' as const)
      if (!isComplianceCostApplied(row, today)) {
        const onOwner = chargedTo === 'owner'
        const counts = options.ownerView || !isAgencyOwned ? onOwner : true
        if (counts) {
          pendingComplianceCount += 1
          pendingComplianceTotal += cost
        }
        continue
      }
      if (chargedTo === 'owner') ownerMaintenance += cost
      else agencyMaintenance += cost
      if (options.ownerView && chargedTo === 'agency') continue
      const spentOn = complianceSpentOn(row)
      maintenanceLines.push({
        source: 'compliance' as const,
        id: row.id,
        maintenanceId: row.id,
        type: complianceKindLabel(row.kind),
        spentOn,
        performedOn: spentOn,
        cost,
        amount: cost,
        provider: row.provider,
        description: row.notes,
        isApplied: true,
        chargedTo,
      })
    }

    let purchaseCost = 0
    let otherOperatingExpenses = 0
    const operatingExpenseLines = []

    for (const row of vehicleExpenses) {
      const amount = Number(row.amount || 0)
      const spentIso = row.spentOn?.toISODate?.() ?? null
      const cancelled = Boolean(row.cancelledAt)
      const applied = !cancelled && Boolean(spentIso && spentIso <= today)
      if (!applied && !cancelled) continue

      if (applied) {
        if (row.type === 'Achat') {
          purchaseCost += amount
        } else {
          otherOperatingExpenses += amount
        }
      }

      operatingExpenseLines.push({
        source: 'vehicle_expense' as const,
        id: row.id,
        expenseId: row.id,
        type: row.type,
        spentOn: row.spentOn,
        performedOn: row.spentOn,
        cost: amount,
        amount,
        provider: row.provider,
        description: row.notes,
        isApplied: applied,
        isCancelled: cancelled,
        cancelReason: row.cancelReason,
      })
    }

    const expenseLines = [...operatingExpenseLines, ...maintenanceLines].sort((a, b) => {
      const da = a.spentOn?.toISODate?.() ?? ''
      const db = b.spentOn?.toISODate?.() ?? ''
      return db.localeCompare(da)
    })

    const maintenanceForBalance = isAgencyOwned ? agencyMaintenance : ownerMaintenance
    const totalExpenses = purchaseCost + otherOperatingExpenses + maintenanceForBalance
    /** Voiture agence : CA brut (tout revient à l’agence). Voiture owner : net après commission. */
    const revenueForBalance = isAgencyOwned ? grossRevenue : netRevenue
    const balance = revenueForBalance - totalExpenses

    const pendingExpenses = allMaintenances.filter((row) => {
      if (isExpenseApplied(row)) return false
      const onOwner = isOwnerCharge(vehicle.ownerId, row.chargedTo)
      if (options.ownerView) return onOwner
      if (!isAgencyOwned) return onOwner
      return true
    })
    const pendingExpenseTotal = pendingExpenses.reduce(
      (sum, row) => sum + Number(row.cost || 0),
      0
    )

    const pendingVehicleExpenses = vehicleExpenses.filter((row) => {
      if (row.cancelledAt) return false
      const spentIso = row.spentOn?.toISODate?.() ?? null
      return Boolean(spentIso && spentIso > today)
    })
    const pendingVehicleExpenseTotal = pendingVehicleExpenses.reduce(
      (sum, row) => sum + Number(row.amount || 0),
      0
    )

    return {
      vehicle: {
        id: vehicle.id,
        label: vehicle.label,
        brand: vehicle.brand,
        model: vehicle.model,
        plate: vehicle.plate,
        photoUrl: vehicle.photoUrl,
        status: vehicle.status,
        fuel: vehicle.fuel,
        vehicleType: vehicle.vehicleType,
        year: vehicle.year,
        color: vehicle.color,
        mileage: vehicle.mileage,
        transmission: vehicle.transmission,
        seats: vehicle.seats,
        chauffeurDailyPrice: vehicle.chauffeurDailyPrice,
        offerType: vehicle.offerType,
        depositAmount: vehicle.depositAmount,
        dailyPrice: options.ownerView
          ? Math.max(0, vehicle.dailyPrice - Number(vehicle.commissionPerDay))
          : vehicle.dailyPrice,
        ...(options.ownerView ? { clientDailyPrice: vehicle.dailyPrice } : {}),
        ...(options.ownerView
          ? {}
          : { commissionPerDay: Number(vehicle.commissionPerDay) }),
        insuranceCompany: vehicle.insuranceCompany,
        insuranceExpiresAt: vehicle.insuranceExpiresAt,
        technicalVisitAt: vehicle.technicalVisitAt,
        complianceHold: vehicle.complianceHold,
        insuranceAlertStage: vehicle.insuranceAlertStage,
        technicalVisitAlertStage: vehicle.technicalVisitAlertStage,
        notes: options.ownerView ? null : vehicle.notes,
        ownerId: vehicle.ownerId,
        ownership: isAgencyOwned ? ('agency' as const) : ('owner' as const),
        owner: vehicle.owner
          ? {
              id: vehicle.owner.id,
              fullName: vehicle.owner.user?.fullName ?? null,
              phone: vehicle.owner.phone,
            }
          : null,
      },
      kpis: {
        rentalCount: rentals.length,
        activeRentals,
        daysRented,
        netRevenue,
        ...(options.ownerView ? {} : { grossRevenue }),
        expenseCount: expenseLines.filter((line) => line.isApplied).length,
        totalExpenses,
        purchaseCost: isAgencyOwned ? purchaseCost : 0,
        maintenanceExpenses: maintenanceForBalance,
        agencyMaintenanceExpenses: isAgencyOwned ? 0 : agencyMaintenance,
        otherExpenses: otherOperatingExpenses,
        revenueForBalance,
        saleCount: soldSales.length,
        saleFinalTotal,
        saleAgencyCommission,
        saleOwnerNet: isAgencyOwned ? 0 : saleOwnerNet,
        pendingExpenseCount: pendingExpenses.length + pendingVehicleExpenses.length + pendingComplianceCount,
        pendingExpenseTotal: pendingExpenseTotal + pendingVehicleExpenseTotal + pendingComplianceTotal,
        balance,
        profitPositive: balance > 0,
        profitNegative: balance < 0,
      },
      rentals: rentalLines,
      expenses: expenseLines,
    }
  }
}
