import type { BinovRoleId, BinovUser, BinovUserCommand, BinovUserInput } from './binov-user.model';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isActiveSuperAdmin = (user: BinovUser): boolean =>
  user.state === 'active' && user.roleIds.includes('super_admin');
export const normalizeText = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr').trim();

export function userInputIssues(
  input: BinovUserInput,
  users: readonly BinovUser[],
  editedId?: string,
): readonly string[] {
  const issues: string[] = [];
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 120)
    issues.push('Le nom doit comporter de 2 à 120 caractères.');
  if (!EMAIL_PATTERN.test(email) || email.length > 160)
    issues.push('L’email professionnel est invalide.');
  if (users.some((item) => item.id !== editedId && item.email === email))
    issues.push('Un utilisateur BINOV utilise déjà cet email.');
  if (!input.roleIds.length) issues.push('Attribuez au moins un rôle.');
  return issues;
}
/** Règles de sécurité locales ; le backend reste l'autorité pour les droits réels. */
export function userCommandIssues(
  user: BinovUser,
  users: readonly BinovUser[],
  command: BinovUserCommand,
  actor: BinovUser | undefined,
): readonly string[] {
  const issues: string[] = [];
  const reason = command.reason.trim();
  if (user.revision !== command.expectedRevision)
    issues.push('La fiche a changé. Actualisez avant de confirmer.');
  if (reason.length < 1 || reason.length > 500)
    issues.push('Le motif est requis (1 à 500 caractères).');
  if (!actor || !isActiveSuperAdmin(actor))
    issues.push('Seul un Super administrateur actif peut effectuer cette opération.');
  if (command.action === 'activate' && user.state === 'active')
    issues.push('Cet utilisateur est déjà actif.');
  if (command.action === 'deactivate' && user.state === 'inactive')
    issues.push('Cet utilisateur est déjà désactivé.');
  const others = users.filter((item) => item.id !== user.id && isActiveSuperAdmin(item)).length;
  if (command.action === 'deactivate' && isActiveSuperAdmin(user) && !others)
    issues.push('Le dernier Super administrateur actif ne peut pas être désactivé.');
  if (command.action === 'roles') {
    const roles: readonly BinovRoleId[] = command.roleIds ?? [];
    if (!roles.length) issues.push('Un utilisateur doit conserver au moins un rôle.');
    if (
      user.state === 'active' &&
      user.roleIds.includes('super_admin') &&
      !roles.includes('super_admin') &&
      !others
    )
      issues.push('Le rôle du dernier Super administrateur ne peut pas être retiré.');
    if (roles.length === user.roleIds.length && roles.every((role) => user.roleIds.includes(role)))
      issues.push('Aucun changement de rôle à enregistrer.');
  }
  return issues;
}
