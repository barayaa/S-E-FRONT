/** Contrat d'authentification du backend S&E (`com.ong.se.identity.api.dto`). */
export interface LoginRequest {
  readonly email: string;
  readonly password: string;
  readonly deviceInfo?: { readonly deviceId?: string; readonly label?: string };
  readonly mfaCode?: string;
}
export interface TokenResponse {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly tokenType: string;
  /** Durée de vie de l'access token, en secondes. */
  readonly expiresIn: number;
  readonly user: {
    readonly id: string;
    readonly fullName: string;
    readonly roles: readonly string[];
  };
}
export interface RoleAssignment {
  readonly code: string;
  readonly name: string;
  readonly organizationId: string | null;
  readonly projectId: string | null;
  readonly regionId: string | null;
  readonly departmentId: string | null;
  readonly communeId: string | null;
  readonly villageId: string | null;
  readonly assignedAt: string;
}
export interface MeResponse {
  readonly id: string;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string | null;
  readonly active: boolean;
  readonly mustChangePassword: boolean;
  readonly lastLoginAt: string | null;
  readonly passwordChangedAt: string | null;
  /** Organisation courante (B1) ; absente sur un serveur plus ancien. */
  readonly organization?: {
    readonly id: string;
    readonly code: string | null;
    readonly name: string;
  } | null;
  readonly roles: readonly RoleAssignment[];
  /** Permissions effectives au format `ressource:action` (ex. `dashboard:project:read`). */
  readonly permissions: readonly string[];
}
export interface SessionView {
  readonly id: string;
  readonly deviceId: string | null;
  readonly ip: string | null;
  readonly userAgent: string | null;
  readonly createdAt: string;
  readonly lastSeenAt: string | null;
  readonly expiresAt: string;
  readonly current: boolean;
}
