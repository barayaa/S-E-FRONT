import type { NavigationGroup } from '../shared/components/sidebar/sidebar.component';
export const PLATFORM_NAVIGATION: readonly NavigationGroup[] = [
  {
    label: 'Vue générale',
    items: [{ label: 'Tableau de bord', path: '/platform-admin', icon: 'grid', exact: true }],
  },
  {
    label: 'Gestion commerciale',
    items: [
      { label: 'Organisations', path: '/platform-admin/organisations', icon: 'building' },
      { label: 'Licences', path: '/platform-admin/licences', icon: 'key' },
      { label: 'Catalogue des modules', path: '/platform-admin/catalogue', icon: 'layers' },
    ],
  },
  {
    label: 'Administration technique',
    items: [
      { label: 'Provisionnement', path: '/platform-admin/provisionnement', icon: 'server' },
      { label: 'Invitations', path: '/platform-admin/invitations', icon: 'mail' },
      { label: 'Utilisateurs BINOV', path: '/platform-admin/utilisateurs', icon: 'users' },
      { label: 'Journal d’audit', path: '/platform-admin/audit', icon: 'clock' },
      { label: 'Notifications', path: '/platform-admin/notifications', icon: 'bell' },
    ],
  },
  {
    label: 'Configuration',
    items: [{ label: 'Paramètres', path: '/platform-admin/parametres', icon: 'settings' }],
  },
];
