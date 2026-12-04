export const ENVIRONMENTS = ['dev', 'qa', 'prod'] as const;
export const STATUSES = ['planned', 'in-review', 'blocked', 'released'] as const;
export const TEAMS = ['Frontend', 'Backend', 'QA', 'DevOps'] as const;

export type Environment = (typeof ENVIRONMENTS)[number];
export type ReleaseStatus = (typeof STATUSES)[number];
export type Team = (typeof TEAMS)[number];

/** Modelo del dominio de demostración (datos de ejemplo, no de clientes reales). */
export type Release = {
  id: string;
  service: string;
  version: string;
  environment: Environment;
  status: ReleaseStatus;
  teams: Team[];
};

export const STATUS_LABEL: Record<ReleaseStatus, string> = {
  planned: 'Planificado',
  'in-review': 'En revisión',
  blocked: 'Bloqueado',
  released: 'Publicado',
};

export const STATUS_BADGE: Record<ReleaseStatus, string> = {
  planned: 'text-bg-light border',
  'in-review': 'text-bg-warning',
  blocked: 'text-bg-danger',
  released: 'text-bg-success',
};
