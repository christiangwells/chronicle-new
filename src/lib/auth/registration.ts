/** Registration is closed unless it's explicitly turned on, so a forgotten setting is a safe one. */
export function isRegistrationAllowed(): boolean {
  return process.env.ALLOW_REGISTRATION === 'true'
}
