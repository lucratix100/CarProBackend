import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.show': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'auth.password_resets.update': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'invitations.invitations.show': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'invitations.invitations.accept': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.profile.features': { paramsTuple?: []; params?: {} }
    'profile.profile.change_password': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.vapid_public_key': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.status': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.subscribe': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.unsubscribe': { paramsTuple?: []; params?: {} }
    'agencies.agencies.index': { paramsTuple?: []; params?: {} }
    'agencies.agencies.store': { paramsTuple?: []; params?: {} }
    'agencies.agencies.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.logo_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.pending_logo_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.approve_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.reject_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.signature_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.pending_signature_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.approve_signature': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.reject_signature': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.invite_admin': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.resend_admin_invitation': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'adminId': ParamValue} }
    'agencies.agencies.reactivate_admin': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'adminId': ParamValue} }
    'agencies.agencies.revoke_admin': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'adminId': ParamValue} }
    'marketplace_publications.marketplace_publications.index': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.boost_index': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.agencies': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.bulk_approve': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace_publications.marketplace_publications.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.set_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.unpublish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.approve_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.reject_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reports.marketplace_report.index': { paramsTuple?: []; params?: {} }
    'marketplace_reviews.marketplace_review.index': { paramsTuple?: []; params?: {} }
    'marketplace_reviews.marketplace_review.hide': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reviews.marketplace_review.publish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reviews.marketplace_review.moderation_photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'partner_applications.partner_applications.index': { paramsTuple?: []; params?: {} }
    'partner_applications.partner_applications.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'partner_applications.partner_applications.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.admin_index': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.store': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.admin_image_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.upload_image': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.destroy_image': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_accounts.marketplace_accounts.index': { paramsTuple?: []; params?: {} }
    'marketplace_accounts.marketplace_accounts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_accounts.marketplace_accounts.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'platform_analytics.platform_analytics.overview': { paramsTuple?: []; params?: {} }
    'platform_analytics.platform_analytics.summary': { paramsTuple?: []; params?: {} }
    'platform_analytics.platform_analytics.stats': { paramsTuple?: []; params?: {} }
    'owners.owners.index': { paramsTuple?: []; params?: {} }
    'owners.owners.store': { paramsTuple?: []; params?: {} }
    'owners.owners.statement': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.email_statement': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.account': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.resend_invitation': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marques.marques.index': { paramsTuple?: []; params?: {} }
    'marques.marques.store': { paramsTuple?: []; params?: {} }
    'marques.marques.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'modeles.modeles.index': { paramsTuple?: []; params?: {} }
    'modeles.modeles.store': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.index': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.store': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.expenses': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.summary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.position': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.quote': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.upload_photos': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'vehicles.vehicles.destroy_photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'vehicles.vehicles.submit_marketplace': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.unpublish_marketplace': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.request_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.cancel_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.index': { paramsTuple?: []; params?: {} }
    'vehicle_expenses.vehicle_expenses.store': { paramsTuple?: []; params?: {} }
    'vehicle_expenses.vehicle_expenses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.index': { paramsTuple?: []; params?: {} }
    'clients.clients.store': { paramsTuple?: []; params?: {} }
    'clients.clients.scan_identity': { paramsTuple?: []; params?: {} }
    'clients.clients.lookup': { paramsTuple?: []; params?: {} }
    'clients.clients.upload_license': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.license_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'side': ParamValue} }
    'clients.clients.upload_id_card': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.id_card_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.index': { paramsTuple?: []; params?: {} }
    'rentals.rentals.store': { paramsTuple?: []; params?: {} }
    'rentals.rentals.contract': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.extend': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.deposit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'rentals.rental_inspections.signature': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'inspectionId': ParamValue} }
    'rentals.rental_inspections.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
    'rentals.rentals.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.index': { paramsTuple?: []; params?: {} }
    'sales.vehicle_sales.store': { paramsTuple?: []; params?: {} }
    'sales.vehicle_sales.accept': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.mark_sold': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.index': { paramsTuple?: []; params?: {} }
    'invoices.invoices.store': { paramsTuple?: []; params?: {} }
    'invoices.invoice_payments.index': { paramsTuple: [ParamValue]; params: {'invoiceId': ParamValue} }
    'invoices.invoice_payments.store': { paramsTuple: [ParamValue]; params: {'invoiceId': ParamValue} }
    'invoices.invoice_payments.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'invoiceId': ParamValue,'paymentId': ParamValue} }
    'invoices.invoices.pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.index': { paramsTuple?: []; params?: {} }
    'maintenances.maintenances.store': { paramsTuple?: []; params?: {} }
    'maintenances.maintenances.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.index': { paramsTuple?: []; params?: {} }
    'complianceDocuments.compliance_documents.store': { paramsTuple?: []; params?: {} }
    'complianceDocuments.compliance_documents.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.settings.show': { paramsTuple?: []; params?: {} }
    'settings.settings.update': { paramsTuple?: []; params?: {} }
    'settings.settings.monthly_statements': { paramsTuple?: []; params?: {} }
    'settings.settings.upload_logo': { paramsTuple?: []; params?: {} }
    'settings.settings.destroy_logo': { paramsTuple?: []; params?: {} }
    'settings.settings.logo_file': { paramsTuple?: []; params?: {} }
    'settings.settings.pending_logo_file': { paramsTuple?: []; params?: {} }
    'settings.settings.upload_signature': { paramsTuple?: []; params?: {} }
    'settings.settings.destroy_signature': { paramsTuple?: []; params?: {} }
    'settings.settings.signature_file': { paramsTuple?: []; params?: {} }
    'settings.settings.pending_signature_file': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.index': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.unread_count': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.mark_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin_notifications.admin_notifications.mark_all_read': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.index': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.unread_count': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.mark_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'super_notifications.admin_notifications.mark_all_read': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.catalog': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.index': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.store': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.index': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.store': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.resend_invitation': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.resend_password_email': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff_collaborators.my_permissions': { paramsTuple?: []; params?: {} }
    'validations.validations.settings': { paramsTuple?: []; params?: {} }
    'validations.validations.update_settings': { paramsTuple?: []; params?: {} }
    'validations.validations.index': { paramsTuple?: []; params?: {} }
    'validations.validations.pending_count': { paramsTuple?: []; params?: {} }
    'validations.validations.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'validations.validations.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'activity_logs.activity_logs.index': { paramsTuple?: []; params?: {} }
    'activity_logs.activity_logs.for_entity': { paramsTuple: [ParamValue,ParamValue]; params: {'entityType': ParamValue,'entityId': ParamValue} }
    'owner_portal.owner_portal.dashboard': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.logo_file': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.vehicles': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.vehicle_expenses': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_summary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_position': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.rentals': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.rental_inspection_pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.revenues': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.statements': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.statement_pdf': { paramsTuple: [ParamValue]; params: {'period': ParamValue} }
    'owner_portal.owner_portal.notifications': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.notifications_unread_count': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.mark_notification_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.mark_all_notifications_read': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.cities': { paramsTuple?: []; params?: {} }
    'marketplace.homepage_banners.index': { paramsTuple?: []; params?: {} }
    'marketplace.homepage_banners.image_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.vehicles': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.availability': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.quote': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_places.search': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_places.reverse': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace.marketplace_catalog.agency_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.for_vehicle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace.marketplace_report.store': { paramsTuple?: []; params?: {} }
    'marketplace.partner_applications.agencies': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.sync': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.sms_code': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.me': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.update_profile': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.destroy': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.logout': { paramsTuple?: []; params?: {} }
    'marketplace.partner_applications.store': { paramsTuple?: []; params?: {} }
    'marketplace.partner_applications.mine': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_bookings.inspection_pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_bookings.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_sales.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_sales.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_sales.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_sales.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_favorite.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.ids': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.update_notify': { paramsTuple: [ParamValue]; params: {'vehicleId': ParamValue} }
    'marketplace.marketplace_favorite.destroy': { paramsTuple: [ParamValue]; params: {'vehicleId': ParamValue} }
    'marketplace.marketplace_interest.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_interest.ids': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.show': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.claim': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.discount': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_interest.store': { paramsTuple?: []; params?: {} }
    'marketplace_interests.marketplace_interest.agency_index': { paramsTuple?: []; params?: {} }
    'cities.index': { paramsTuple?: []; params?: {} }
    'vehicle_types.index': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'auth.password_resets.show': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'invitations.invitations.show': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.profile.features': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.vapid_public_key': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.status': { paramsTuple?: []; params?: {} }
    'agencies.agencies.index': { paramsTuple?: []; params?: {} }
    'agencies.agencies.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.logo_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.pending_logo_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.signature_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.pending_signature_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.index': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.boost_index': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.agencies': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace_publications.marketplace_publications.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reports.marketplace_report.index': { paramsTuple?: []; params?: {} }
    'marketplace_reviews.marketplace_review.index': { paramsTuple?: []; params?: {} }
    'marketplace_reviews.marketplace_review.moderation_photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'partner_applications.partner_applications.index': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.admin_index': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.admin_image_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_accounts.marketplace_accounts.index': { paramsTuple?: []; params?: {} }
    'marketplace_accounts.marketplace_accounts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'platform_analytics.platform_analytics.overview': { paramsTuple?: []; params?: {} }
    'platform_analytics.platform_analytics.summary': { paramsTuple?: []; params?: {} }
    'platform_analytics.platform_analytics.stats': { paramsTuple?: []; params?: {} }
    'owners.owners.index': { paramsTuple?: []; params?: {} }
    'owners.owners.statement': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.account': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marques.marques.index': { paramsTuple?: []; params?: {} }
    'marques.marques.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'modeles.modeles.index': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.index': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.expenses': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.summary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.position': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.quote': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'vehicles.vehicles.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.index': { paramsTuple?: []; params?: {} }
    'vehicle_expenses.vehicle_expenses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.index': { paramsTuple?: []; params?: {} }
    'clients.clients.lookup': { paramsTuple?: []; params?: {} }
    'clients.clients.license_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'side': ParamValue} }
    'clients.clients.id_card_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.index': { paramsTuple?: []; params?: {} }
    'rentals.rentals.contract': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'rentals.rental_inspections.signature': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'inspectionId': ParamValue} }
    'rentals.rentals.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.index': { paramsTuple?: []; params?: {} }
    'sales.vehicle_sales.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.index': { paramsTuple?: []; params?: {} }
    'invoices.invoice_payments.index': { paramsTuple: [ParamValue]; params: {'invoiceId': ParamValue} }
    'invoices.invoices.pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.index': { paramsTuple?: []; params?: {} }
    'maintenances.maintenances.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.index': { paramsTuple?: []; params?: {} }
    'complianceDocuments.compliance_documents.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.settings.show': { paramsTuple?: []; params?: {} }
    'settings.settings.monthly_statements': { paramsTuple?: []; params?: {} }
    'settings.settings.logo_file': { paramsTuple?: []; params?: {} }
    'settings.settings.pending_logo_file': { paramsTuple?: []; params?: {} }
    'settings.settings.signature_file': { paramsTuple?: []; params?: {} }
    'settings.settings.pending_signature_file': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.index': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.unread_count': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.index': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.unread_count': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.catalog': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.index': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.index': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff_collaborators.my_permissions': { paramsTuple?: []; params?: {} }
    'validations.validations.settings': { paramsTuple?: []; params?: {} }
    'validations.validations.index': { paramsTuple?: []; params?: {} }
    'validations.validations.pending_count': { paramsTuple?: []; params?: {} }
    'activity_logs.activity_logs.index': { paramsTuple?: []; params?: {} }
    'activity_logs.activity_logs.for_entity': { paramsTuple: [ParamValue,ParamValue]; params: {'entityType': ParamValue,'entityId': ParamValue} }
    'owner_portal.owner_portal.dashboard': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.logo_file': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.vehicles': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.vehicle_expenses': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_summary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_position': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.rentals': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.rental_inspection_pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.revenues': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.statements': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.statement_pdf': { paramsTuple: [ParamValue]; params: {'period': ParamValue} }
    'owner_portal.owner_portal.notifications': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.notifications_unread_count': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.cities': { paramsTuple?: []; params?: {} }
    'marketplace.homepage_banners.index': { paramsTuple?: []; params?: {} }
    'marketplace.homepage_banners.image_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.vehicles': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.availability': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.quote': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_places.search': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_places.reverse': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace.marketplace_catalog.agency_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.for_vehicle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace.partner_applications.agencies': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.me': { paramsTuple?: []; params?: {} }
    'marketplace.partner_applications.mine': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_bookings.inspection_pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_sales.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_sales.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_favorite.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.ids': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_interest.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_interest.ids': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.show': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.discount': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_interests.marketplace_interest.agency_index': { paramsTuple?: []; params?: {} }
    'cities.index': { paramsTuple?: []; params?: {} }
    'vehicle_types.index': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'auth.password_resets.show': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'invitations.invitations.show': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.profile.features': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.vapid_public_key': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.status': { paramsTuple?: []; params?: {} }
    'agencies.agencies.index': { paramsTuple?: []; params?: {} }
    'agencies.agencies.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.logo_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.pending_logo_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.signature_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.pending_signature_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.index': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.boost_index': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.agencies': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace_publications.marketplace_publications.history': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reports.marketplace_report.index': { paramsTuple?: []; params?: {} }
    'marketplace_reviews.marketplace_review.index': { paramsTuple?: []; params?: {} }
    'marketplace_reviews.marketplace_review.moderation_photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'partner_applications.partner_applications.index': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.admin_index': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.admin_image_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.admin_show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_accounts.marketplace_accounts.index': { paramsTuple?: []; params?: {} }
    'marketplace_accounts.marketplace_accounts.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'platform_analytics.platform_analytics.overview': { paramsTuple?: []; params?: {} }
    'platform_analytics.platform_analytics.summary': { paramsTuple?: []; params?: {} }
    'platform_analytics.platform_analytics.stats': { paramsTuple?: []; params?: {} }
    'owners.owners.index': { paramsTuple?: []; params?: {} }
    'owners.owners.statement': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.account': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marques.marques.index': { paramsTuple?: []; params?: {} }
    'marques.marques.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'modeles.modeles.index': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.index': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.expenses': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.summary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.position': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.quote': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'vehicles.vehicles.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.index': { paramsTuple?: []; params?: {} }
    'vehicle_expenses.vehicle_expenses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.index': { paramsTuple?: []; params?: {} }
    'clients.clients.lookup': { paramsTuple?: []; params?: {} }
    'clients.clients.license_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'side': ParamValue} }
    'clients.clients.id_card_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.index': { paramsTuple?: []; params?: {} }
    'rentals.rentals.contract': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'rentals.rental_inspections.signature': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'inspectionId': ParamValue} }
    'rentals.rentals.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.index': { paramsTuple?: []; params?: {} }
    'sales.vehicle_sales.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.index': { paramsTuple?: []; params?: {} }
    'invoices.invoice_payments.index': { paramsTuple: [ParamValue]; params: {'invoiceId': ParamValue} }
    'invoices.invoices.pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.index': { paramsTuple?: []; params?: {} }
    'maintenances.maintenances.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.index': { paramsTuple?: []; params?: {} }
    'complianceDocuments.compliance_documents.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.settings.show': { paramsTuple?: []; params?: {} }
    'settings.settings.monthly_statements': { paramsTuple?: []; params?: {} }
    'settings.settings.logo_file': { paramsTuple?: []; params?: {} }
    'settings.settings.pending_logo_file': { paramsTuple?: []; params?: {} }
    'settings.settings.signature_file': { paramsTuple?: []; params?: {} }
    'settings.settings.pending_signature_file': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.index': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.unread_count': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.index': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.unread_count': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.catalog': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.index': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.index': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff_collaborators.my_permissions': { paramsTuple?: []; params?: {} }
    'validations.validations.settings': { paramsTuple?: []; params?: {} }
    'validations.validations.index': { paramsTuple?: []; params?: {} }
    'validations.validations.pending_count': { paramsTuple?: []; params?: {} }
    'activity_logs.activity_logs.index': { paramsTuple?: []; params?: {} }
    'activity_logs.activity_logs.for_entity': { paramsTuple: [ParamValue,ParamValue]; params: {'entityType': ParamValue,'entityId': ParamValue} }
    'owner_portal.owner_portal.dashboard': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.logo_file': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.vehicles': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.vehicle_expenses': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_summary': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_position': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle_photo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.vehicle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.rentals': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.rental_inspection_pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.revenues': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.statements': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.statement_pdf': { paramsTuple: [ParamValue]; params: {'period': ParamValue} }
    'owner_portal.owner_portal.notifications': { paramsTuple?: []; params?: {} }
    'owner_portal.owner_portal.notifications_unread_count': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.cities': { paramsTuple?: []; params?: {} }
    'marketplace.homepage_banners.index': { paramsTuple?: []; params?: {} }
    'marketplace.homepage_banners.image_file': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.vehicles': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.availability': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_catalog.quote': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_places.search': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_places.reverse': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_catalog.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace.marketplace_catalog.agency_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.for_vehicle': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.photo_file': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'marketplace.partner_applications.agencies': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.me': { paramsTuple?: []; params?: {} }
    'marketplace.partner_applications.mine': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_bookings.inspection_pdf': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_sales.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_sales.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_favorite.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.ids': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_interest.index': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_interest.ids': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.show': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.discount': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_interests.marketplace_interest.agency_index': { paramsTuple?: []; params?: {} }
    'cities.index': { paramsTuple?: []; params?: {} }
    'vehicle_types.index': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.store': { paramsTuple?: []; params?: {} }
    'auth.password_resets.update': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'invitations.invitations.accept': { paramsTuple: [ParamValue]; params: {'token': ParamValue} }
    'profile.profile.change_password': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'push.push_subscriptions.subscribe': { paramsTuple?: []; params?: {} }
    'agencies.agencies.store': { paramsTuple?: []; params?: {} }
    'agencies.agencies.approve_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.reject_logo': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.approve_signature': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.reject_signature': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.invite_admin': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.resend_admin_invitation': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'adminId': ParamValue} }
    'agencies.agencies.reactivate_admin': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'adminId': ParamValue} }
    'marketplace_publications.marketplace_publications.bulk_approve': { paramsTuple?: []; params?: {} }
    'marketplace_publications.marketplace_publications.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.set_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.unpublish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.approve_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_publications.marketplace_publications.reject_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reviews.marketplace_review.hide': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_reviews.marketplace_review.publish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'partner_applications.partner_applications.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'partner_applications.partner_applications.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.store': { paramsTuple?: []; params?: {} }
    'homepage_banners.homepage_banners.upload_image': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.store': { paramsTuple?: []; params?: {} }
    'owners.owners.email_statement': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.resend_invitation': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marques.marques.store': { paramsTuple?: []; params?: {} }
    'modeles.modeles.store': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.store': { paramsTuple?: []; params?: {} }
    'vehicles.vehicles.upload_photos': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.submit_marketplace': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.unpublish_marketplace': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.request_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.cancel_boost': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.store': { paramsTuple?: []; params?: {} }
    'clients.clients.store': { paramsTuple?: []; params?: {} }
    'clients.clients.scan_identity': { paramsTuple?: []; params?: {} }
    'clients.clients.upload_license': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.upload_id_card': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.store': { paramsTuple?: []; params?: {} }
    'rentals.rentals.extend': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.deposit': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.store': { paramsTuple?: []; params?: {} }
    'sales.vehicle_sales.accept': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'sales.vehicle_sales.mark_sold': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.store': { paramsTuple?: []; params?: {} }
    'invoices.invoice_payments.store': { paramsTuple: [ParamValue]; params: {'invoiceId': ParamValue} }
    'maintenances.maintenances.store': { paramsTuple?: []; params?: {} }
    'complianceDocuments.compliance_documents.store': { paramsTuple?: []; params?: {} }
    'settings.settings.upload_logo': { paramsTuple?: []; params?: {} }
    'settings.settings.upload_signature': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.mark_all_read': { paramsTuple?: []; params?: {} }
    'super_notifications.admin_notifications.mark_all_read': { paramsTuple?: []; params?: {} }
    'staff.staff_roles.store': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.store': { paramsTuple?: []; params?: {} }
    'staff.staff_collaborators.resend_invitation': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.resend_password_email': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'validations.validations.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'validations.validations.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.mark_all_notifications_read': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_report.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.sync': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.sms_code': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.logout': { paramsTuple?: []; params?: {} }
    'marketplace.partner_applications.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_bookings.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_review.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_sales.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_sales.cancel': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_favorite.store': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_referrals.claim': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_interest.store': { paramsTuple?: []; params?: {} }
  }
  DELETE: {
    'push.push_subscriptions.unsubscribe': { paramsTuple?: []; params?: {} }
    'agencies.agencies.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'agencies.agencies.revoke_admin': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'adminId': ParamValue} }
    'homepage_banners.homepage_banners.destroy_image': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.destroy_photo': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'photoId': ParamValue} }
    'vehicles.vehicles.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rental_inspections.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'id': ParamValue,'kind': ParamValue} }
    'rentals.rentals.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoice_payments.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'invoiceId': ParamValue,'paymentId': ParamValue} }
    'invoices.invoices.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.settings.destroy_logo': { paramsTuple?: []; params?: {} }
    'settings.settings.destroy_signature': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_auth.destroy': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.destroy': { paramsTuple: [ParamValue]; params: {'vehicleId': ParamValue} }
  }
  PATCH: {
    'agencies.agencies.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'homepage_banners.homepage_banners.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace_accounts.marketplace_accounts.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owners.owners.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicles.vehicles.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'vehicle_expenses.vehicle_expenses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'clients.clients.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'rentals.rentals.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'invoices.invoices.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'maintenances.maintenances.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'complianceDocuments.compliance_documents.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'settings.settings.update': { paramsTuple?: []; params?: {} }
    'admin_notifications.admin_notifications.mark_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'super_notifications.admin_notifications.mark_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_roles.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'staff.staff_collaborators.update_status': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'owner_portal.owner_portal.mark_notification_read': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'marketplace.marketplace_auth.update_profile': { paramsTuple?: []; params?: {} }
    'marketplace.marketplace_favorite.update_notify': { paramsTuple: [ParamValue]; params: {'vehicleId': ParamValue} }
  }
  PUT: {
    'validations.validations.update_settings': { paramsTuple?: []; params?: {} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}