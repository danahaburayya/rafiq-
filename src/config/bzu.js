// BZU access configuration.
// IMPORTANT: Do not add a guessed email domain. Confirm the official student
// email domain and verification policy with Birzeit University before release.
export const BZU_CONFIG = {
  universityName: 'Birzeit University',
  shortName: 'BZU',
  allowedStudentEmailDomains: [], // e.g. add the officially confirmed domain here
  authenticationConfigured: false,
  productionAccessEnabled: false,
};
export function isAllowedBzuEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  return BZU_CONFIG.allowedStudentEmailDomains.some(domain =>
    value.endsWith(`@${String(domain).replace(/^@/, '').toLowerCase()}`)
  );
}
