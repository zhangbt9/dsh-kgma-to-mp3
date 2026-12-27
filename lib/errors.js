/** Errors surfaced by the KGMA → MP3 conversion core. */
export class KgmaError extends Error {
  /** @param {string} code @param {string} message @param {number} [status] */
  constructor(code, message, status = 422) {
    super(message)
    this.name = 'KgmaError'
    this.code = code
    this.status = status
  }
}
