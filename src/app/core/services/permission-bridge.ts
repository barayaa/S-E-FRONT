/**
 * Traduction des permissions effectives du backend (`ressource:action`, lues dans
 * `/auth/me`) vers le vocabulaire d'affichage du front (`module.M01.read`, `users.manage`…).
 * Sert uniquement à adapter menus et boutons : le backend refuse de toute façon (403)
 * une opération non autorisée. Une permission front est accordée si l'une des
 * permissions backend listées est présente.
 */
const MODULES: Record<
  string,
  Partial<
    Record<
      'read' | 'create' | 'update' | 'delete' | 'validate' | 'export' | 'manage',
      readonly string[]
    >
  >
> = {
  M01: {
    read: ['project:read'],
    create: ['project:create'],
    update: ['project:update', 'project:manage_structure', 'project:manage_team'],
    delete: ['project:delete'],
    validate: ['project:approve'],
    manage: ['project:manage'],
  },
  M02: {
    read: ['logframe:read'],
    create: ['logframe:create'],
    update: ['logframe:update'],
    validate: ['logframe:validate'],
    manage: ['logframe:publish'],
  },
  M03: {
    read: ['indicator:read'],
    create: ['indicator:create'],
    update: ['indicator:update'],
    validate: ['indicator:validate_realisation'],
    export: ['indicator:export'],
  },
  M04: {
    read: ['form:read', 'submission:read', 'submission:read_own'],
    create: ['form:create', 'submission:create'],
    update: ['form:update', 'submission:correct'],
    validate: ['submission:validate', 'form:validate'],
    manage: ['form:publish'],
  },
  M05: {
    read: ['progress:read', 'execution:read'],
    create: ['progress:create'],
    update: ['progress:update'],
    validate: ['progress:validate'],
    manage: ['budget:manage'],
  },
  M06: {
    read: ['dashboard:overview:read', 'report:read'],
    create: ['report:create'],
    export: ['dashboard:export:create'],
    manage: ['report:publish'],
  },
  M07: {
    read: ['evaluation:read'],
    create: ['evaluation:create'],
    update: ['evaluation:update'],
    validate: ['evaluation:approve'],
    export: ['evaluation:export'],
    manage: ['evaluation:publish'],
  },
  M08: {
    read: ['beneficiary:read'],
    create: ['beneficiary:create'],
    update: ['beneficiary:update'],
    validate: ['beneficiary:merge'],
    export: ['beneficiary:export'],
    manage: ['beneficiary:duplicate_resolve'],
  },
  M09: {
    read: ['risk:read'],
    create: ['risk:create'],
    update: ['risk:update', 'risk:assess'],
    validate: ['risk:verify_mitigation'],
    manage: ['risk:close'],
  },
  M11: {
    // Les demandeurs (agent, chef de projet) voient le module pour leurs dépenses.
    read: ['finance:read', 'expense:request', 'expense:justify', 'delivery:record'],
    create: ['journal:write'],
    validate: ['journal:approve'],
    manage: ['finance:settings', 'period:close'],
  },
  M10: {
    read: ['document:read'],
    create: ['document:create'],
    update: ['document:update'],
    validate: ['document:archive'],
    manage: ['document:delete'],
  },
};
const ADMINISTRATION: Record<string, readonly string[]> = {
  'users.read': ['user:read'],
  'users.manage': ['user:manage', 'user:create', 'user:update'],
  'roles.read': ['role:read'],
  'roles.manage': ['role:create', 'role:update', 'role:update_permissions'],
  'settings.read': ['settings:read', 'setting:read'],
  'settings.manage': ['settings:update', 'setting:update'],
  'references.read': ['reference:read'],
  'references.manage': ['reference:manage'],
  'audit.read': ['audit:read'],
  'notifications.manage': ['notification:manage'],
};

/** Droits fins propres à certains écrans, indépendants d'un module entier. */
const FEATURES: Record<string, readonly string[]> = {
  'budget.read': ['budget:read'],
  'logframe.submit': ['logframe:submit'],
  'indicator.measure': ['indicator:create_realisation'],
  'indicator.targets': ['indicator:manage_targets'],
  'indicator.disaggregations': ['indicator:manage_disaggregations'],
  'budget.manage': ['budget:manage'],
  'users.create': ['user:create'],
  'users.update': ['user:update'],
  'users.activate': ['user:activate', 'user:deactivate'],
  'users.unlock': ['user:unlock'],
  'users.assign_role': ['user:assign_role'],
  'users.revoke_role': ['user:revoke_role'],
};

export function toWorkspacePermissions(backend: Iterable<string>): string[] {
  const granted = new Set(backend);
  const out: string[] = [];
  const any = (codes: readonly string[]) => codes.some((code) => granted.has(code));
  for (const [module, actions] of Object.entries(MODULES))
    for (const [action, codes] of Object.entries(actions))
      if (codes && any(codes)) out.push(`module.${module}.${action}`);
  for (const [permission, codes] of Object.entries({ ...ADMINISTRATION, ...FEATURES }))
    if (any(codes)) out.push(permission);
  return out;
}

/** Modules dont l'utilisateur peut au moins consulter les données. */
export function readableModules(backend: Iterable<string>): string[] {
  return toWorkspacePermissions(backend)
    .filter((item) => /^module\.M\d{2}\.read$/.test(item))
    .map((item) => item.split('.')[1]!);
}
