export const ADMIN_PERMISSIONS = [
  { code: 'users.read', label: 'Consulter les utilisateurs', group: 'Utilisateurs' },
  {
    code: 'users.manage',
    label: 'Administrer les utilisateurs et invitations',
    group: 'Utilisateurs',
  },
  { code: 'roles.read', label: 'Consulter les habilitations', group: 'Habilitations' },
  { code: 'roles.manage', label: 'Administrer les rôles', group: 'Habilitations' },
  {
    code: 'references.read',
    label: 'Consulter la structure et les référentiels',
    group: 'Référentiels',
  },
  {
    code: 'references.manage',
    label: 'Administrer la structure et les référentiels',
    group: 'Référentiels',
  },
  { code: 'settings.read', label: 'Consulter les paramètres et la licence', group: 'Organisation' },
  {
    code: 'settings.manage',
    label: 'Modifier les préférences de l’organisation',
    group: 'Organisation',
  },
  { code: 'audit.read', label: 'Consulter le journal interne', group: 'Organisation' },
] as const;
export const MODULE_PERMISSION_ACTIONS = [
  { code: 'read', label: 'Consulter' },
  { code: 'create', label: 'Créer' },
  { code: 'update', label: 'Modifier' },
  { code: 'validate', label: 'Valider' },
  { code: 'export', label: 'Exporter' },
  { code: 'manage', label: 'Administrer' },
] as const;
export interface TenantRole {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly builtIn: boolean;
  readonly permissions: readonly string[];
}
export interface TenantUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly jobTitle: string;
  readonly departmentId: string;
  readonly projectIds: readonly string[];
  readonly roleIds: readonly string[];
  readonly status: 'active' | 'inactive' | 'invited';
  readonly invitation: {
    readonly status: 'pending' | 'accepted' | 'revoked';
    readonly expiresAt: string;
    readonly sentAt: string;
  } | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}
export interface UserInformation {
  readonly name: string;
  readonly email: string;
  readonly jobTitle: string;
  readonly departmentId: string;
  readonly projectIds: readonly string[];
  readonly roleIds: readonly string[];
}
export const REFERENCE_TYPES = [
  { code: 'department', label: 'Départements' },
  { code: 'service', label: 'Services' },
  { code: 'team', label: 'Équipes' },
  { code: 'office', label: 'Bureaux et antennes' },
  { code: 'country', label: 'Pays' },
  { code: 'region', label: 'Régions' },
  { code: 'commune', label: 'Communes' },
  { code: 'district', label: 'Départements (géographie)' },
  { code: 'village', label: 'Villages' },
  { code: 'sector', label: 'Secteurs d’intervention' },
  { code: 'unit', label: 'Unités de mesure' },
  { code: 'indicator_type', label: 'Types d’indicateurs' },
  { code: 'funding', label: 'Sources de financement' },
  { code: 'partner', label: 'Partenaires' },
] as const;
export type ReferenceType = (typeof REFERENCE_TYPES)[number]['code'];
export const REFERENCE_PARENT_TYPES: Partial<Record<ReferenceType, ReferenceType>> = {
  service: 'department',
  team: 'service',
  region: 'country',
  commune: 'region',
};
export interface TenantReference {
  readonly id: string;
  readonly type: ReferenceType;
  readonly code: string;
  readonly name: string;
  readonly parentId: string;
  readonly description: string;
  readonly active: boolean;
}
export interface TenantSettings {
  readonly logoDataUrl: string;
  readonly displayName: string;
  readonly primaryColor: string;
  readonly timezone: string;
  readonly dateFormat: 'dd/MM/yyyy' | 'yyyy-MM-dd';
  readonly digest: boolean;
}
export interface TenantProfile {
  readonly phone: string;
  readonly emailNotifications: boolean;
  readonly compactTables: boolean;
}
export interface TenantAuditEvent {
  readonly id: string;
  readonly date: string;
  readonly actor: string;
  readonly targetId: string;
  readonly category: 'users' | 'roles' | 'references' | 'settings' | 'profile';
  readonly action: string;
  readonly target: string;
  readonly before: string;
  readonly after: string;
}
export interface TenantNotification {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly date: string;
  readonly read: boolean;
  readonly path: string;
}
export interface TenantAdministration {
  readonly tenantId: string;
  readonly users: readonly TenantUser[];
  readonly roles: readonly TenantRole[];
  readonly references: readonly TenantReference[];
  readonly settings: TenantSettings;
  readonly profile: TenantProfile;
  readonly audit: readonly TenantAuditEvent[];
  readonly notifications: readonly TenantNotification[];
}
export type UserAction = 'activate' | 'deactivate' | 'resend' | 'revoke' | 'accept';
export class TenantValidationError extends Error {}
