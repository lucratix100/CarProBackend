/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  FRONTEND_URL: Env.schema.string({ format: 'url', tld: false }),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  // Database
  DB_CONNECTION: Env.schema.enum(['sqlite', 'postgres'] as const),
  DB_HOST: Env.schema.string.optional({ format: 'host' }),
  DB_PORT: Env.schema.number.optional(),
  DB_USER: Env.schema.string.optional(),
  DB_PASSWORD: Env.schema.string.optional(),
  DB_DATABASE: Env.schema.string.optional(),

  // Owner mandate terms
  TERMS_VERSION: Env.schema.string.optional(),

  // Mail / Hostinger SMTP
  MAIL_MAILER: Env.schema.enum(['smtp'] as const),
  MAIL_FROM_NAME: Env.schema.string(),
  MAIL_FROM_ADDRESS: Env.schema.string(),
  SMTP_HOST: Env.schema.string({ format: 'host' }),
  SMTP_PORT: Env.schema.number(),
  SMTP_USERNAME: Env.schema.string(),
  SMTP_PASSWORD: Env.schema.secret(),
  SMTP_SECURE: Env.schema.boolean(),

  // Marketplace (web-client Better Auth sync)
  MARKETPLACE_SYNC_SECRET: Env.schema.string.optional(),
  WEB_CLIENT_URL: Env.schema.string.optional({ format: 'url', tld: false }),

  // SMS (API SMS Senegal d'Orange) — optionnel ; sans clés, les codes sont écrits dans les logs
  ORANGE_SMS_CLIENT_ID: Env.schema.string.optional(),
  ORANGE_SMS_CLIENT_SECRET: Env.schema.string.optional(),

  // Web Push (PWA) — optionnel ; sans clés, subscribe/send sont désactivés
  VAPID_PUBLIC_KEY: Env.schema.string.optional(),
  VAPID_PRIVATE_KEY: Env.schema.string.optional(),
  VAPID_SUBJECT: Env.schema.string.optional(),

  // Analytics externe — trafic web ; métriques métier restent en DB
  PLAUSIBLE_DOMAIN: Env.schema.string.optional(),
  PLAUSIBLE_DASHBOARD_URL: Env.schema.string.optional(),
  GA_MEASUREMENT_ID: Env.schema.string.optional(),
  GA_DASHBOARD_URL: Env.schema.string.optional(),
  GOOGLE_TAG_ID: Env.schema.string.optional(),
  // GA4 Data API (stats inline /super/trafic) — Property ID numérique, pas le G-…
  GA_PROPERTY_ID: Env.schema.string.optional(),
  // JSON service account (sinon fallback DOCUMENT_AI_CREDENTIALS)
  GA_CREDENTIALS: Env.schema.string.optional(),

  // Google Document AI — lecture des pièces. Sans ces clés, le scan reste sur Tesseract.
  DOCUMENT_AI_PROJECT_ID: Env.schema.string.optional(),
  DOCUMENT_AI_LOCATION: Env.schema.string.optional(),
  DOCUMENT_AI_PROCESSOR_ID: Env.schema.string.optional(),
  DOCUMENT_AI_CREDENTIALS: Env.schema.string.optional(),

  // Suivi GPS via un serveur Traccar — désactivé tant que TRACCAR_ENABLED n’est pas à true.
  // TRACCAR_URL : racine du serveur (ex. https://gps.exemple.com). TRACCAR_TOKEN : jeton
  // d’accès Traccar (Préférences → Jeton) d’un compte qui voit les traceurs des agences.
  TRACCAR_ENABLED: Env.schema.boolean.optional(),
  TRACCAR_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  TRACCAR_TOKEN: Env.schema.secret.optional(),
})
