import type { StatusTone } from '../../../shared/components/status-badge/status-badge.component';

/** Équipe interne BINOV, distincte des utilisateurs des organisations clientes. Aucun secret n'est modélisé. */
export type BinovRoleId =
  | 'super_admin'
  | 'commercial_admin'
  | 'technical_operator'
  | 'read_only_support';
export type BinovUserState = 'active' | 'inactive';

export interface BinovPermission {
  readonly code: string;
  readonly label: string;
  readonly group: string;
}
export interface BinovRole {
  readonly id: BinovRoleId;
  readonly name: string;
  readonly description: string;
  readonly permissions: readonly string[];
}

export const BINOV_PERMISSIONS: readonly BinovPermission[] = [
  { code: 'organizations.read', label: 'Consulter les organisations', group: 'Organisations' },
  {
    code: 'organizations.manage',
    label: 'Créer, modifier et changer le cycle de vie',
    group: 'Organisations',
  },
  { code: 'licenses.read', label: 'Consulter les licences', group: 'Licences et catalogue' },
  {
    code: 'licenses.manage',
    label: 'Préparer et émettre les licences',
    group: 'Licences et catalogue',
  },
  {
    code: 'catalog.manage',
    label: 'Gérer le catalogue des modules',
    group: 'Licences et catalogue',
  },
  { code: 'provisioning.read', label: 'Consulter le provisionnement', group: 'Exploitation' },
  {
    code: 'provisioning.run',
    label: 'Lancer et relancer le provisionnement',
    group: 'Exploitation',
  },
  {
    code: 'invitations.manage',
    label: 'Inviter et activer les administrateurs clients',
    group: 'Exploitation',
  },
  { code: 'audit.read', label: 'Consulter le journal d’audit', group: 'Supervision' },
  {
    code: 'settings.manage',
    label: 'Modifier les paramètres de la plateforme',
    group: 'Supervision',
  },
  { code: 'users.read', label: 'Consulter les utilisateurs BINOV', group: 'Équipe BINOV' },
  { code: 'users.manage', label: 'Gérer les utilisateurs et leurs rôles', group: 'Équipe BINOV' },
];
const ALL = BINOV_PERMISSIONS.map((item) => item.code);
export const BINOV_ROLES: readonly BinovRole[] = [
  {
    id: 'super_admin',
    name: 'Super administrateur',
    description: 'Responsabilité complète de la console centrale et de l’équipe BINOV.',
    permissions: ALL,
  },
  {
    id: 'commercial_admin',
    name: 'Administrateur commercial',
    description: 'Suit les organisations, licences, catalogue et invitations.',
    permissions: [
      'organizations.read',
      'organizations.manage',
      'licenses.read',
      'licenses.manage',
      'catalog.manage',
      'invitations.manage',
      'audit.read',
      'users.read',
    ],
  },
  {
    id: 'technical_operator',
    name: 'Opérateur technique',
    description: 'Prépare et supervise les environnements des organisations.',
    permissions: [
      'organizations.read',
      'licenses.read',
      'provisioning.read',
      'provisioning.run',
      'audit.read',
      'users.read',
    ],
  },
  {
    id: 'read_only_support',
    name: 'Support lecture seule',
    description: 'Consulte l’état central sans pouvoir le modifier.',
    permissions: ['organizations.read', 'licenses.read', 'provisioning.read', 'audit.read'],
  },
];
export const BINOV_ROLE_RULE =
  'Aucun rôle BINOV ne donne un accès implicite aux données métier des organisations clientes.';
export const roleName = (id: BinovRoleId): string =>
  BINOV_ROLES.find((role) => role.id === id)?.name ?? id;

export type BinovUserAction = 'create' | 'update' | 'deactivate' | 'activate' | 'roles';
export interface BinovUserEvent {
  readonly id: string;
  readonly userId: string;
  readonly date: string;
  readonly action: BinovUserAction;
  readonly actorId: string;
  readonly actorName: string;
  readonly title: string;
  readonly reason: string;
  readonly before?: Readonly<Record<string, string>>;
  readonly after?: Readonly<Record<string, string>>;
}
export interface BinovUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly roleIds: readonly BinovRoleId[];
  readonly state: BinovUserState;
  readonly revision: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly invitedAt: string | null;
  readonly history: readonly BinovUserEvent[];
}
export interface BinovUserInput {
  readonly name: string;
  readonly email: string;
  readonly roleIds: readonly BinovRoleId[];
}
export interface BinovUserCommand {
  readonly action: 'deactivate' | 'activate' | 'roles';
  readonly expectedRevision: number;
  readonly reason: string;
  readonly roleIds?: readonly BinovRoleId[];
}

export const BINOV_USER_STATE: Record<
  BinovUserState,
  { readonly label: string; readonly tone: StatusTone }
> = {
  active: { label: 'Actif', tone: 'success' },
  inactive: { label: 'Désactivé', tone: 'neutral' },
};
export function userPermissions(user: Pick<BinovUser, 'roleIds'>): readonly string[] {
  return [
    ...new Set(
      BINOV_ROLES.filter((role) => user.roleIds.includes(role.id)).flatMap(
        (role) => role.permissions,
      ),
    ),
  ];
}
