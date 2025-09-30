/**
 * Helper functions for client entity management
 */

/**
 * Determines if a client entity is a company or individual person
 * @param razonSocial - The razon_social field from the cliente table
 * @returns 'EMPRESA' if it's a company, 'PERSONA' if it's an individual
 */
export function getEntityType(razonSocial: string | null): 'EMPRESA' | 'PERSONA' {
  return razonSocial ? 'EMPRESA' : 'PERSONA'
}

/**
 * Checks if a client entity is a company
 * @param razonSocial - The razon_social field from the cliente table
 * @returns true if it's a company (has razon_social)
 */
export function isCompany(razonSocial: string | null): boolean {
  return razonSocial !== null
}

/**
 * Checks if a client entity is an individual person
 * @param razonSocial - The razon_social field from the cliente table
 * @returns true if it's a person (no razon_social)
 */
export function isPerson(razonSocial: string | null): boolean {
  return razonSocial === null
}

/**
 * Gets the appropriate client type label for display
 * @param clientType - The client_type field value
 * @returns Localized client type string
 */
export function getClientTypeLabel(clientType: string | null): string {
  switch (clientType) {
    case 'Recurrente':
      return 'Recurrente'
    case 'On-demand':
      return 'On-demand'
    default:
      return 'Recurrente' // Default value
  }
}

/**
 * Gets the appropriate status label for display
 * @param activo - The activo field value
 * @returns Localized status string
 */
export function getStatusLabel(activo: boolean): 'Activo' | 'Inactivo' {
  return activo ? 'Activo' : 'Inactivo'
}