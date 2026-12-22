import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Les sessions back-office créées avant l’expiration à 30 jours n’avaient
 * pas de date de fin : on leur en donne une (création + 30 jours).
 * Les plus anciennes expirent donc tout de suite.
 */
export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
      await db.rawQuery(
        `UPDATE auth_access_tokens
            SET expires_at = created_at + interval '30 days'
          WHERE expires_at IS NULL`
      )
      await db.rawQuery(
        `UPDATE client_auth_access_tokens
            SET expires_at = created_at + interval '30 days'
          WHERE expires_at IS NULL`
      )
    })
  }

  async down() {
    // Rien à annuler : remettre des sessions sans fin n’a pas de sens.
  }
}
