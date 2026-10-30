/** Shared error identity across migrated routes and the remaining domain modules. */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: unknown = undefined,
  ) {
    super(message);
    this.name = 'BackendError';
  }
}
