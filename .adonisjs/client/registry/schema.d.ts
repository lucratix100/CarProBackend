/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractResponse } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'auth.access_tokens.store': {
    methods: ["POST"]
    pattern: '/api/v1/auth/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.password_resets.store': {
    methods: ["POST"]
    pattern: '/api/v1/auth/forgot-password'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').forgotPasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').forgotPasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_resets_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_resets_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'auth.password_resets.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/auth/reset-password/:token'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { token: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_resets_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_resets_controller').default['show']>>>
    }
  }
  'auth.password_resets.update': {
    methods: ["POST"]
    pattern: '/api/v1/auth/reset-password/:token'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').resetPasswordValidator)>>
      paramsTuple: [ParamValue]
      params: { token: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user').resetPasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/password_resets_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/password_resets_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'invitations.invitations.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/invitations/:token'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { token: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invitations_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invitations_controller').default['show']>>>
    }
  }
  'invitations.invitations.accept': {
    methods: ["POST"]
    pattern: '/api/v1/invitations/:token/accept'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').acceptInvitationValidator)>>
      paramsTuple: [ParamValue]
      params: { token: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/user').acceptInvitationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invitations_controller').default['accept']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invitations_controller').default['accept']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'profile.profile.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/profile'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['show']>>>
    }
  }
  'profile.profile.features': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/account/features'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['features']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['features']>>>
    }
  }
  'profile.profile.change_password': {
    methods: ["POST"]
    pattern: '/api/v1/account/change-password'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').changePasswordValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').changePasswordValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['changePassword']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/profile_controller').default['changePassword']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'profile.access_tokens.destroy': {
    methods: ["POST"]
    pattern: '/api/v1/account/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/access_tokens_controller').default['destroy']>>>
    }
  }
  'push.push_subscriptions.vapid_public_key': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/push/vapid-public-key'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['vapidPublicKey']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['vapidPublicKey']>>>
    }
  }
  'push.push_subscriptions.status': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/push/status'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['status']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['status']>>>
    }
  }
  'push.push_subscriptions.subscribe': {
    methods: ["POST"]
    pattern: '/api/v1/push/subscribe'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/push_subscription').pushSubscribeValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/push_subscription').pushSubscribeValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['subscribe']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['subscribe']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'push.push_subscriptions.unsubscribe': {
    methods: ["DELETE"]
    pattern: '/api/v1/push/subscribe'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/push_subscription').pushUnsubscribeValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/push_subscription').pushUnsubscribeValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['unsubscribe']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/push_subscriptions_controller').default['unsubscribe']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/agencies'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['index']>>>
    }
  }
  'agencies.agencies.store': {
    methods: ["POST"]
    pattern: '/api/v1/agencies'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/agency').createAgencyValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/agency').createAgencyValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/agencies/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['show']>>>
    }
  }
  'agencies.agencies.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/agencies/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/agency').updateAgencyValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/agency').updateAgencyValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/agencies/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/agency').deleteAgencyValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/agency').deleteAgencyValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.logo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/agencies/:id/logo'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['logoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['logoFile']>>>
    }
  }
  'agencies.agencies.pending_logo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/agencies/:id/logo/pending'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['pendingLogoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['pendingLogoFile']>>>
    }
  }
  'agencies.agencies.approve_logo': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/logo/approve'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['approveLogo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['approveLogo']>>>
    }
  }
  'agencies.agencies.reject_logo': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/logo/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/agency').rejectAgencyLogoValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/agency').rejectAgencyLogoValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['rejectLogo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['rejectLogo']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.signature_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/agencies/:id/signature'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['signatureFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['signatureFile']>>>
    }
  }
  'agencies.agencies.pending_signature_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/agencies/:id/signature/pending'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['pendingSignatureFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['pendingSignatureFile']>>>
    }
  }
  'agencies.agencies.approve_signature': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/signature/approve'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['approveSignature']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['approveSignature']>>>
    }
  }
  'agencies.agencies.reject_signature': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/signature/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/agency').rejectAgencySignatureValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/agency').rejectAgencySignatureValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['rejectSignature']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['rejectSignature']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.invite_admin': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/admins'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/agency').inviteAgencyAdminValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/agency').inviteAgencyAdminValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['inviteAdmin']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['inviteAdmin']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'agencies.agencies.resend_admin_invitation': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/admins/:adminId/resend-invitation'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; adminId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['resendAdminInvitation']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['resendAdminInvitation']>>>
    }
  }
  'agencies.agencies.reactivate_admin': {
    methods: ["POST"]
    pattern: '/api/v1/agencies/:id/admins/:adminId/reactivate'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; adminId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['reactivateAdmin']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['reactivateAdmin']>>>
    }
  }
  'agencies.agencies.revoke_admin': {
    methods: ["DELETE"]
    pattern: '/api/v1/agencies/:id/admins/:adminId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; adminId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['revokeAdmin']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/agencies_controller').default['revokeAdmin']>>>
    }
  }
  'marketplace_publications.marketplace_publications.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-publications'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace_publication').listMarketplacePublicationsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_publications.marketplace_publications.boost_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-publications/boosts'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace_boost').listMarketplaceBoostsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['boostIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['boostIndex']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_publications.marketplace_publications.agencies': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-publications/agencies'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['agencies']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['agencies']>>>
    }
  }
  'marketplace_publications.marketplace_publications.bulk_approve': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/bulk-approve'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_publication').bulkApproveMarketplacePublicationsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_publication').bulkApproveMarketplacePublicationsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['bulkApprove']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['bulkApprove']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_publications.marketplace_publications.photo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-publications/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['photoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['photoFile']>>>
    }
  }
  'marketplace_publications.marketplace_publications.history': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-publications/:id/history'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['history']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['history']>>>
    }
  }
  'marketplace_publications.marketplace_publications.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-publications/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['show']>>>
    }
  }
  'marketplace_publications.marketplace_publications.approve': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/:id/approve'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_publication').approveMarketplacePublicationValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_publication').approveMarketplacePublicationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['approve']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['approve']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_publications.marketplace_publications.set_cover': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/:id/cover'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_publication').setCoverMarketplacePublicationValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_publication').setCoverMarketplacePublicationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['setCover']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['setCover']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_publications.marketplace_publications.reject': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/:id/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_publication').rejectMarketplacePublicationValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_publication').rejectMarketplacePublicationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['reject']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['reject']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_publications.marketplace_publications.unpublish': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/:id/unpublish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['unpublish']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['unpublish']>>>
    }
  }
  'marketplace_publications.marketplace_publications.approve_boost': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/:id/boost/approve'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['approveBoost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['approveBoost']>>>
    }
  }
  'marketplace_publications.marketplace_publications.reject_boost': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-publications/:id/boost/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_boost').rejectMarketplaceBoostValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_boost').rejectMarketplaceBoostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['rejectBoost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_publications_controller').default['rejectBoost']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_reports.marketplace_report.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-reports'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace_publication').listMarketplaceReportsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_report_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_report_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_reviews.marketplace_review.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-reviews'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace').listReviewsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_reviews.marketplace_review.hide': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-reviews/:id/hide'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['hide']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['hide']>>>
    }
  }
  'marketplace_reviews.marketplace_review.publish': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace-reviews/:id/publish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['publish']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['publish']>>>
    }
  }
  'marketplace_reviews.marketplace_review.moderation_photo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-reviews/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['moderationPhotoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['moderationPhotoFile']>>>
    }
  }
  'partner_applications.partner_applications.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/partner-applications'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/partner_application').listPartnerApplicationsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'partner_applications.partner_applications.approve': {
    methods: ["POST"]
    pattern: '/api/v1/partner-applications/:id/approve'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/partner_application').approveOwnerApplicationValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/partner_application').approveOwnerApplicationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['approve']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['approve']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'partner_applications.partner_applications.reject': {
    methods: ["POST"]
    pattern: '/api/v1/partner-applications/:id/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/partner_application').rejectPartnerApplicationValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/partner_application').rejectPartnerApplicationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['reject']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['reject']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'homepage_banners.homepage_banners.admin_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/homepage-banners'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['adminIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['adminIndex']>>>
    }
  }
  'homepage_banners.homepage_banners.store': {
    methods: ["POST"]
    pattern: '/api/v1/homepage-banners'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/homepage_banner').createHomepageBannerValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/homepage_banner').createHomepageBannerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'homepage_banners.homepage_banners.admin_image_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/homepage-banners/:id/image'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['adminImageFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['adminImageFile']>>>
    }
  }
  'homepage_banners.homepage_banners.upload_image': {
    methods: ["POST"]
    pattern: '/api/v1/homepage-banners/:id/image'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['uploadImage']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['uploadImage']>>>
    }
  }
  'homepage_banners.homepage_banners.destroy_image': {
    methods: ["DELETE"]
    pattern: '/api/v1/homepage-banners/:id/image'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['destroyImage']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['destroyImage']>>>
    }
  }
  'homepage_banners.homepage_banners.admin_show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/homepage-banners/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['adminShow']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['adminShow']>>>
    }
  }
  'homepage_banners.homepage_banners.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/homepage-banners/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/homepage_banner').updateHomepageBannerValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/homepage_banner').updateHomepageBannerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'homepage_banners.homepage_banners.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/homepage-banners/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['destroy']>>>
    }
  }
  'marketplace_accounts.marketplace_accounts.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-accounts'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace_account').listMarketplaceAccountsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_accounts_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_accounts_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_accounts.marketplace_accounts.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-accounts/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_accounts_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_accounts_controller').default['show']>>>
    }
  }
  'marketplace_accounts.marketplace_accounts.update_status': {
    methods: ["PATCH"]
    pattern: '/api/v1/marketplace-accounts/:id/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_account').updateMarketplaceAccountStatusValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_account').updateMarketplaceAccountStatusValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_accounts_controller').default['updateStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_accounts_controller').default['updateStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'platform_analytics.platform_analytics.overview': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/platform-analytics/overview'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/platform_analytics_controller').default['overview']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/platform_analytics_controller').default['overview']>>>
    }
  }
  'platform_analytics.platform_analytics.summary': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/platform-analytics/summary'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/platform_analytics_controller').default['summary']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/platform_analytics_controller').default['summary']>>>
    }
  }
  'platform_analytics.platform_analytics.stats': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/platform-analytics/stats'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/platform_analytics_controller').default['stats']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/platform_analytics_controller').default['stats']>>>
    }
  }
  'owners.owners.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owners'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['index']>>>
    }
  }
  'owners.owners.store': {
    methods: ["POST"]
    pattern: '/api/v1/owners'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/owner').createOwnerValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/owner').createOwnerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'owners.owners.statement': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owners/:id/statement'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['statement']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['statement']>>>
    }
  }
  'owners.owners.email_statement': {
    methods: ["POST"]
    pattern: '/api/v1/owners/:id/statement/email'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['emailStatement']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['emailStatement']>>>
    }
  }
  'owners.owners.account': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owners/:id/account'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['account']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['account']>>>
    }
  }
  'owners.owners.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owners/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['show']>>>
    }
  }
  'owners.owners.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/owners/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/owner').updateOwnerValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/owner').updateOwnerValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'owners.owners.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/owners/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['destroy']>>>
    }
  }
  'owners.owners.resend_invitation': {
    methods: ["POST"]
    pattern: '/api/v1/owners/:id/resend-invitation'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['resendInvitation']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owners_controller').default['resendInvitation']>>>
    }
  }
  'marques.marques.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marques'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marques_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marques_controller').default['index']>>>
    }
  }
  'marques.marques.store': {
    methods: ["POST"]
    pattern: '/api/v1/marques'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marque').createMarqueValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marque').createMarqueValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marques_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marques_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marques.marques.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marques/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marques_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marques_controller').default['show']>>>
    }
  }
  'modeles.modeles.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/modeles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/modeles_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/modeles_controller').default['index']>>>
    }
  }
  'modeles.modeles.store': {
    methods: ["POST"]
    pattern: '/api/v1/modeles'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marque').createModeleValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marque').createModeleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/modeles_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/modeles_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicles.vehicles.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['index']>>>
    }
  }
  'vehicles.vehicles.store': {
    methods: ["POST"]
    pattern: '/api/v1/vehicles'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle').createVehicleValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle').createVehicleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicles.vehicles.expenses': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles/:id/expenses'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['expenses']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['expenses']>>>
    }
  }
  'vehicles.vehicles.summary': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles/:id/summary'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['summary']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['summary']>>>
    }
  }
  'vehicles.vehicles.position': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles/:id/position'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['position']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['position']>>>
    }
  }
  'vehicles.vehicles.quote': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles/:id/quote'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace').quoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['quote']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['quote']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicles.vehicles.upload_photos': {
    methods: ["POST"]
    pattern: '/api/v1/vehicles/:id/photos'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['uploadPhotos']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['uploadPhotos']>>>
    }
  }
  'vehicles.vehicles.photo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['photoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['photoFile']>>>
    }
  }
  'vehicles.vehicles.destroy_photo': {
    methods: ["DELETE"]
    pattern: '/api/v1/vehicles/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['destroyPhoto']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['destroyPhoto']>>>
    }
  }
  'vehicles.vehicles.submit_marketplace': {
    methods: ["POST"]
    pattern: '/api/v1/vehicles/:id/marketplace/submit'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['submitMarketplace']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['submitMarketplace']>>>
    }
  }
  'vehicles.vehicles.unpublish_marketplace': {
    methods: ["POST"]
    pattern: '/api/v1/vehicles/:id/marketplace/unpublish'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['unpublishMarketplace']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['unpublishMarketplace']>>>
    }
  }
  'vehicles.vehicles.request_boost': {
    methods: ["POST"]
    pattern: '/api/v1/vehicles/:id/marketplace/boost'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace_boost').requestMarketplaceBoostValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace_boost').requestMarketplaceBoostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['requestBoost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['requestBoost']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicles.vehicles.cancel_boost': {
    methods: ["POST"]
    pattern: '/api/v1/vehicles/:id/marketplace/boost/cancel'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['cancelBoost']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['cancelBoost']>>>
    }
  }
  'vehicles.vehicles.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicles/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['show']>>>
    }
  }
  'vehicles.vehicles.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/vehicles/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle').updateVehicleValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle').updateVehicleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicles.vehicles.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/vehicles/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicles_controller').default['destroy']>>>
    }
  }
  'vehicle_expenses.vehicle_expenses.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicle-expenses'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['index']>>>
    }
  }
  'vehicle_expenses.vehicle_expenses.store': {
    methods: ["POST"]
    pattern: '/api/v1/vehicle-expenses'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle_expense').createVehicleExpenseValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle_expense').createVehicleExpenseValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicle_expenses.vehicle_expenses.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicle-expenses/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['show']>>>
    }
  }
  'vehicle_expenses.vehicle_expenses.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/vehicle-expenses/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle_expense').updateVehicleExpenseValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle_expense').updateVehicleExpenseValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'vehicle_expenses.vehicle_expenses.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/vehicle-expenses/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_expenses_controller').default['destroy']>>>
    }
  }
  'clients.clients.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/clients'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['index']>>>
    }
  }
  'clients.clients.store': {
    methods: ["POST"]
    pattern: '/api/v1/clients'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/client').createClientValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/client').createClientValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'clients.clients.scan_identity': {
    methods: ["POST"]
    pattern: '/api/v1/clients/scan-identity'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['scanIdentity']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['scanIdentity']>>>
    }
  }
  'clients.clients.lookup': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/clients/lookup'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['lookup']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['lookup']>>>
    }
  }
  'clients.clients.upload_license': {
    methods: ["POST"]
    pattern: '/api/v1/clients/:id/license'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['uploadLicense']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['uploadLicense']>>>
    }
  }
  'clients.clients.license_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/clients/:id/license/:side'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; side: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['licenseFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['licenseFile']>>>
    }
  }
  'clients.clients.upload_id_card': {
    methods: ["POST"]
    pattern: '/api/v1/clients/:id/id-card'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['uploadIdCard']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['uploadIdCard']>>>
    }
  }
  'clients.clients.id_card_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/clients/:id/id-card'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['idCardFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['idCardFile']>>>
    }
  }
  'clients.clients.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/clients/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['show']>>>
    }
  }
  'clients.clients.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/clients/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/client').updateClientValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/client').updateClientValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'clients.clients.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/clients/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/clients_controller').default['destroy']>>>
    }
  }
  'rentals.rentals.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['index']>>>
    }
  }
  'rentals.rentals.store': {
    methods: ["POST"]
    pattern: '/api/v1/rentals'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').createRentalValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').createRentalValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'rentals.rentals.contract': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals/:id/contract'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['contract']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['contract']>>>
    }
  }
  'rentals.rentals.extend': {
    methods: ["POST"]
    pattern: '/api/v1/rentals/:id/extend'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').extendRentalValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').extendRentalValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['extend']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['extend']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'rentals.rentals.approve': {
    methods: ["POST"]
    pattern: '/api/v1/rentals/:id/approve'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['approve']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['approve']>>>
    }
  }
  'rentals.rentals.reject': {
    methods: ["POST"]
    pattern: '/api/v1/rentals/:id/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').rejectRentalValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').rejectRentalValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['reject']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['reject']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'rentals.rentals.deposit': {
    methods: ["POST"]
    pattern: '/api/v1/rentals/:id/deposit'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').rentalDepositStatusValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').rentalDepositStatusValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['deposit']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['deposit']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'rentals.rental_inspections.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals/:id/inspections'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['show']>>>
    }
  }
  'rentals.rental_inspections.store': {
    methods: ["POST"]
    pattern: '/api/v1/rentals/:id/inspections'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').rentalInspectionValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').rentalInspectionValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'rentals.rental_inspections.pdf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals/:id/inspections/pdf'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['pdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['pdf']>>>
    }
  }
  'rentals.rental_inspections.photo': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals/:id/inspections/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['photo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['photo']>>>
    }
  }
  'rentals.rental_inspections.signature': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals/:id/inspections/:inspectionId/signature'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; inspectionId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['signature']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['signature']>>>
    }
  }
  'rentals.rental_inspections.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/rentals/:id/inspections/:kind'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; kind: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rental_inspections_controller').default['destroy']>>>
    }
  }
  'rentals.rentals.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/rentals/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['show']>>>
    }
  }
  'rentals.rentals.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/rentals/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').updateRentalValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').updateRentalValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'rentals.rentals.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/rentals/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').cancelRentalValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').cancelRentalValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/rentals_controller').default['destroy']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'sales.vehicle_sales.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sales'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/vehicle_sale').listVehicleSalesValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'sales.vehicle_sales.store': {
    methods: ["POST"]
    pattern: '/api/v1/sales'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle_sale').createVehicleSaleValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle_sale').createVehicleSaleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'sales.vehicle_sales.accept': {
    methods: ["POST"]
    pattern: '/api/v1/sales/:id/accept'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['accept']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['accept']>>>
    }
  }
  'sales.vehicle_sales.reject': {
    methods: ["POST"]
    pattern: '/api/v1/sales/:id/reject'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle_sale').rejectVehicleSaleValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle_sale').rejectVehicleSaleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['reject']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['reject']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'sales.vehicle_sales.mark_sold': {
    methods: ["POST"]
    pattern: '/api/v1/sales/:id/mark-sold'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle_sale').markSoldVehicleSaleValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle_sale').markSoldVehicleSaleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['markSold']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['markSold']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'sales.vehicle_sales.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/sales/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_sales_controller').default['show']>>>
    }
  }
  'invoices.invoices.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/invoices'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['index']>>>
    }
  }
  'invoices.invoices.store': {
    methods: ["POST"]
    pattern: '/api/v1/invoices'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/invoice').createInvoiceValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/invoice').createInvoiceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'invoices.invoice_payments.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/invoices/:invoiceId/payments'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { invoiceId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoice_payments_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoice_payments_controller').default['index']>>>
    }
  }
  'invoices.invoice_payments.store': {
    methods: ["POST"]
    pattern: '/api/v1/invoices/:invoiceId/payments'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/payment').createPaymentValidator)>>
      paramsTuple: [ParamValue]
      params: { invoiceId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/payment').createPaymentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoice_payments_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoice_payments_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'invoices.invoice_payments.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/invoices/:invoiceId/payments/:paymentId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { invoiceId: ParamValue; paymentId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoice_payments_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoice_payments_controller').default['destroy']>>>
    }
  }
  'invoices.invoices.pdf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/invoices/:id/pdf'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['pdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['pdf']>>>
    }
  }
  'invoices.invoices.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/invoices/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['show']>>>
    }
  }
  'invoices.invoices.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/invoices/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/invoice').updateInvoiceValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/invoice').updateInvoiceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'invoices.invoices.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/invoices/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/invoices_controller').default['destroy']>>>
    }
  }
  'maintenances.maintenances.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/maintenances'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['index']>>>
    }
  }
  'maintenances.maintenances.store': {
    methods: ["POST"]
    pattern: '/api/v1/maintenances'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/maintenance').createMaintenanceValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/maintenance').createMaintenanceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'maintenances.maintenances.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/maintenances/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['show']>>>
    }
  }
  'maintenances.maintenances.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/maintenances/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/maintenance').updateMaintenanceValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/maintenance').updateMaintenanceValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'maintenances.maintenances.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/maintenances/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/maintenances_controller').default['destroy']>>>
    }
  }
  'complianceDocuments.compliance_documents.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/compliance-documents'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['index']>>>
    }
  }
  'complianceDocuments.compliance_documents.store': {
    methods: ["POST"]
    pattern: '/api/v1/compliance-documents'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/compliance_document').createComplianceDocumentValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/compliance_document').createComplianceDocumentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'complianceDocuments.compliance_documents.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/compliance-documents/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['show']>>>
    }
  }
  'complianceDocuments.compliance_documents.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/compliance-documents/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/compliance_document').updateComplianceDocumentValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/compliance_document').updateComplianceDocumentValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'complianceDocuments.compliance_documents.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/compliance-documents/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/compliance_documents_controller').default['destroy']>>>
    }
  }
  'settings.settings.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/settings'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['show']>>>
    }
  }
  'settings.settings.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/settings'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/setting').updateSettingsValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/setting').updateSettingsValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'settings.settings.monthly_statements': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/settings/monthly-statements'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['monthlyStatements']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['monthlyStatements']>>>
    }
  }
  'settings.settings.upload_logo': {
    methods: ["POST"]
    pattern: '/api/v1/settings/logo'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['uploadLogo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['uploadLogo']>>>
    }
  }
  'settings.settings.destroy_logo': {
    methods: ["DELETE"]
    pattern: '/api/v1/settings/logo'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['destroyLogo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['destroyLogo']>>>
    }
  }
  'settings.settings.logo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/settings/logo'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['logoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['logoFile']>>>
    }
  }
  'settings.settings.pending_logo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/settings/logo/pending'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['pendingLogoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['pendingLogoFile']>>>
    }
  }
  'settings.settings.upload_signature': {
    methods: ["POST"]
    pattern: '/api/v1/settings/signature'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['uploadSignature']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['uploadSignature']>>>
    }
  }
  'settings.settings.destroy_signature': {
    methods: ["DELETE"]
    pattern: '/api/v1/settings/signature'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['destroySignature']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['destroySignature']>>>
    }
  }
  'settings.settings.signature_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/settings/signature'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['signatureFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['signatureFile']>>>
    }
  }
  'settings.settings.pending_signature_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/settings/signature/pending'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['pendingSignatureFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/settings_controller').default['pendingSignatureFile']>>>
    }
  }
  'admin_notifications.admin_notifications.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin-notifications'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['index']>>>
    }
  }
  'admin_notifications.admin_notifications.unread_count': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/admin-notifications/unread-count'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['unreadCount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['unreadCount']>>>
    }
  }
  'admin_notifications.admin_notifications.mark_read': {
    methods: ["PATCH"]
    pattern: '/api/v1/admin-notifications/:id/read'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markRead']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markRead']>>>
    }
  }
  'admin_notifications.admin_notifications.mark_all_read': {
    methods: ["POST"]
    pattern: '/api/v1/admin-notifications/read-all'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markAllRead']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markAllRead']>>>
    }
  }
  'super_notifications.admin_notifications.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/super-notifications'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['index']>>>
    }
  }
  'super_notifications.admin_notifications.unread_count': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/super-notifications/unread-count'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['unreadCount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['unreadCount']>>>
    }
  }
  'super_notifications.admin_notifications.mark_read': {
    methods: ["PATCH"]
    pattern: '/api/v1/super-notifications/:id/read'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markRead']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markRead']>>>
    }
  }
  'super_notifications.admin_notifications.mark_all_read': {
    methods: ["POST"]
    pattern: '/api/v1/super-notifications/read-all'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markAllRead']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/admin_notifications_controller').default['markAllRead']>>>
    }
  }
  'staff.staff_roles.catalog': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/staff/permissions/catalog'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['catalog']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['catalog']>>>
    }
  }
  'staff.staff_roles.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/staff/roles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['index']>>>
    }
  }
  'staff.staff_roles.store': {
    methods: ["POST"]
    pattern: '/api/v1/staff/roles'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff').createStaffRoleValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/staff').createStaffRoleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.staff_roles.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/staff/roles/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff').updateStaffRoleValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/staff').updateStaffRoleValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_roles_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.staff_collaborators.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/staff/collaborators'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['index']>>>
    }
  }
  'staff.staff_collaborators.store': {
    methods: ["POST"]
    pattern: '/api/v1/staff/collaborators'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff').inviteStaffValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/staff').inviteStaffValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.staff_collaborators.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/staff/collaborators/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['show']>>>
    }
  }
  'staff.staff_collaborators.update': {
    methods: ["PATCH"]
    pattern: '/api/v1/staff/collaborators/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff').updateStaffValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/staff').updateStaffValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.staff_collaborators.update_status': {
    methods: ["PATCH"]
    pattern: '/api/v1/staff/collaborators/:id/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/staff').updateStaffStatusValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/staff').updateStaffStatusValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['updateStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['updateStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'staff.staff_collaborators.resend_invitation': {
    methods: ["POST"]
    pattern: '/api/v1/staff/collaborators/:id/resend-invitation'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['resendInvitation']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['resendInvitation']>>>
    }
  }
  'staff.staff_collaborators.resend_password_email': {
    methods: ["POST"]
    pattern: '/api/v1/staff/collaborators/:id/resend-password-email'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['resendPasswordEmail']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['resendPasswordEmail']>>>
    }
  }
  'staff_collaborators.my_permissions': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/me/permissions'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['myPermissions']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/staff_collaborators_controller').default['myPermissions']>>>
    }
  }
  'validations.validations.settings': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/validations/settings'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['settings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['settings']>>>
    }
  }
  'validations.validations.update_settings': {
    methods: ["PUT"]
    pattern: '/api/v1/validations/settings'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['updateSettings']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['updateSettings']>>>
    }
  }
  'validations.validations.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/validations/requests'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['index']>>>
    }
  }
  'validations.validations.pending_count': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/validations/requests/pending-count'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['pendingCount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['pendingCount']>>>
    }
  }
  'validations.validations.approve': {
    methods: ["POST"]
    pattern: '/api/v1/validations/requests/:id/approve'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['approve']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['approve']>>>
    }
  }
  'validations.validations.reject': {
    methods: ["POST"]
    pattern: '/api/v1/validations/requests/:id/reject'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['reject']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/validations_controller').default['reject']>>>
    }
  }
  'activity_logs.activity_logs.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/activity-logs'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/activity_log').activityLogsIndexValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['index']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'activity_logs.activity_logs.for_entity': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/activity-logs/entity/:entityType/:entityId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { entityType: ParamValue; entityId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['forEntity']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/activity_logs_controller').default['forEntity']>>>
    }
  }
  'owner_portal.owner_portal.dashboard': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/dashboard'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['dashboard']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['dashboard']>>>
    }
  }
  'owner_portal.owner_portal.logo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/logo'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['logoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['logoFile']>>>
    }
  }
  'owner_portal.owner_portal.vehicles': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/vehicles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicles']>>>
    }
  }
  'owner_portal.owner_portal.vehicle_expenses': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/vehicles/:id/expenses'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicleExpenses']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicleExpenses']>>>
    }
  }
  'owner_portal.owner_portal.vehicle_summary': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/vehicles/:id/summary'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicleSummary']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicleSummary']>>>
    }
  }
  'owner_portal.owner_portal.vehicle_position': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/vehicles/:id/position'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehiclePosition']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehiclePosition']>>>
    }
  }
  'owner_portal.owner_portal.vehicle_photo': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/vehicles/:id/photo'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehiclePhoto']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehiclePhoto']>>>
    }
  }
  'owner_portal.owner_portal.vehicle': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/vehicles/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['vehicle']>>>
    }
  }
  'owner_portal.owner_portal.rentals': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/rentals'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['rentals']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['rentals']>>>
    }
  }
  'owner_portal.owner_portal.rental_inspection_pdf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/rentals/:id/inspection'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['rentalInspectionPdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['rentalInspectionPdf']>>>
    }
  }
  'owner_portal.owner_portal.revenues': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/revenues'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['revenues']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['revenues']>>>
    }
  }
  'owner_portal.owner_portal.statements': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/statements'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['statements']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['statements']>>>
    }
  }
  'owner_portal.owner_portal.statement_pdf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/statements/:period'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { period: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['statementPdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['statementPdf']>>>
    }
  }
  'owner_portal.owner_portal.notifications': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/notifications'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['notifications']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['notifications']>>>
    }
  }
  'owner_portal.owner_portal.notifications_unread_count': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/owner/notifications/unread-count'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['notificationsUnreadCount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['notificationsUnreadCount']>>>
    }
  }
  'owner_portal.owner_portal.mark_notification_read': {
    methods: ["PATCH"]
    pattern: '/api/v1/owner/notifications/:id/read'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['markNotificationRead']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['markNotificationRead']>>>
    }
  }
  'owner_portal.owner_portal.mark_all_notifications_read': {
    methods: ["POST"]
    pattern: '/api/v1/owner/notifications/read-all'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['markAllNotificationsRead']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/owner_portal_controller').default['markAllNotificationsRead']>>>
    }
  }
  'marketplace.marketplace_catalog.cities': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/cities'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['cities']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['cities']>>>
    }
  }
  'marketplace.homepage_banners.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/banners'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['index']>>>
    }
  }
  'marketplace.homepage_banners.image_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/banners/:id/image'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['imageFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/homepage_banners_controller').default['imageFile']>>>
    }
  }
  'marketplace.marketplace_catalog.vehicles': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['vehicles']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['vehicles']>>>
    }
  }
  'marketplace.marketplace_catalog.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['show']>>>
    }
  }
  'marketplace.marketplace_catalog.availability': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles/:id/availability'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['availability']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['availability']>>>
    }
  }
  'marketplace.marketplace_catalog.quote': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles/:id/quote'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace').quoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['quote']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['quote']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_places.search': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/places/search'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_places_controller').default['search']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_places_controller').default['search']>>>
    }
  }
  'marketplace.marketplace_places.reverse': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/places/reverse'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_places_controller').default['reverse']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_places_controller').default['reverse']>>>
    }
  }
  'marketplace.marketplace_catalog.photo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['photoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['photoFile']>>>
    }
  }
  'marketplace.marketplace_catalog.agency_logo': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/agencies/:id/logo'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['agencyLogo']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_catalog_controller').default['agencyLogo']>>>
    }
  }
  'marketplace.marketplace_review.for_vehicle': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles/:id/reviews'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['forVehicle']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['forVehicle']>>>
    }
  }
  'marketplace.marketplace_review.photo_file': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/reviews/:id/photos/:photoId'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { id: ParamValue; photoId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['photoFile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['photoFile']>>>
    }
  }
  'marketplace.marketplace_report.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/reports'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceReportValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceReportValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_report_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_report_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.partner_applications.agencies': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/partner-agencies'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['agencies']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['agencies']>>>
    }
  }
  'marketplace.marketplace_auth.sync': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/auth/sync'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceSyncValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceSyncValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['sync']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['sync']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_auth.sms_code': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/auth/sms-code'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceSmsCodeValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceSmsCodeValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['smsCode']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['smsCode']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_auth.me': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['me']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['me']>>>
    }
  }
  'marketplace.marketplace_auth.update_profile': {
    methods: ["PATCH"]
    pattern: '/api/v1/marketplace/me'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceProfileValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceProfileValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['updateProfile']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['updateProfile']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_auth.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/marketplace/me'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['destroy']>>>
    }
  }
  'marketplace.marketplace_auth.logout': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['logout']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_auth_controller').default['logout']>>>
    }
  }
  'marketplace.partner_applications.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/partner-applications'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/partner_application').createPartnerApplicationValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/partner_application').createPartnerApplicationValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.partner_applications.mine': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/partner-applications/mine'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['mine']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/partner_applications_controller').default['mine']>>>
    }
  }
  'marketplace.marketplace_bookings.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/bookings'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['index']>>>
    }
  }
  'marketplace.marketplace_bookings.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/bookings'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').marketplaceBookingValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').marketplaceBookingValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_bookings.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/bookings/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['show']>>>
    }
  }
  'marketplace.marketplace_bookings.inspection_pdf': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/bookings/:id/inspection'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['inspectionPdf']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['inspectionPdf']>>>
    }
  }
  'marketplace.marketplace_bookings.cancel': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/bookings/:id/cancel'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/rental').cancelMarketplaceBookingValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/rental').cancelMarketplaceBookingValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_bookings_controller').default['cancel']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_review.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/bookings/:id/reviews'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceReviewValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceReviewValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_review_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_sales.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/sales'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['index']>>>
    }
  }
  'marketplace.marketplace_sales.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/sales'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/vehicle_sale').marketplaceSaleOfferValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/vehicle_sale').marketplaceSaleOfferValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_sales.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/sales/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['show']>>>
    }
  }
  'marketplace.marketplace_sales.cancel': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/sales/:id/cancel'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['cancel']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_sales_controller').default['cancel']>>>
    }
  }
  'marketplace.marketplace_favorite.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/favorites'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['index']>>>
    }
  }
  'marketplace.marketplace_favorite.ids': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/favorites/ids'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['ids']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['ids']>>>
    }
  }
  'marketplace.marketplace_favorite.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/favorites'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceFavoriteValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceFavoriteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_favorite.update_notify': {
    methods: ["PATCH"]
    pattern: '/api/v1/marketplace/favorites/:vehicleId'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceFavoriteNotifyValidator)>>
      paramsTuple: [ParamValue]
      params: { vehicleId: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceFavoriteNotifyValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['updateNotify']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['updateNotify']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_favorite.destroy': {
    methods: ["DELETE"]
    pattern: '/api/v1/marketplace/favorites/:vehicleId'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { vehicleId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_favorite_controller').default['destroy']>>>
    }
  }
  'marketplace.marketplace_interest.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/interests'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['index']>>>
    }
  }
  'marketplace.marketplace_interest.ids': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/interests/ids'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['ids']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['ids']>>>
    }
  }
  'marketplace.marketplace_referrals.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/referral'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_referrals_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_referrals_controller').default['show']>>>
    }
  }
  'marketplace.marketplace_referrals.claim': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/referral/claim'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').referralClaimValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').referralClaimValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_referrals_controller').default['claim']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_referrals_controller').default['claim']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_referrals.discount': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace/vehicles/:id/discount'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQueryForGet<InferInput<(typeof import('#validators/marketplace').quoteValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_referrals_controller').default['discount']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_referrals_controller').default['discount']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace.marketplace_interest.store': {
    methods: ["POST"]
    pattern: '/api/v1/marketplace/interests'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/marketplace').marketplaceInterestValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/marketplace').marketplaceInterestValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'marketplace_interests.marketplace_interest.agency_index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/marketplace-interests'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['agencyIndex']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/marketplace_interest_controller').default['agencyIndex']>>>
    }
  }
  'cities.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/cities'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/cities_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/cities_controller').default['index']>>>
    }
  }
  'vehicle_types.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/v1/vehicle-types'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/vehicle_types_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/vehicle_types_controller').default['index']>>>
    }
  }
}
