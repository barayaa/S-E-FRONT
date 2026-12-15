import { computed, signal, type Signal, type WritableSignal } from '@angular/core';

/** Tailles proposées partout ; la première sert de seuil d'affichage de la pagination. */
export const PAGE_SIZES: readonly number[] = [5, 10, 15, 20, 25, 30, 50, 100];

// Clé v2 : la taille par défaut est passée de 10 à 5 ; l'ancienne valeur retenue est ignorée.
const STORAGE_KEY = 'binov.pageSize.v2';
const DEFAULT_SIZE = 5;

function storedSize(): number {
  try {
    const value = Number(globalThis.localStorage?.getItem(STORAGE_KEY));
    return PAGE_SIZES.includes(value) ? value : DEFAULT_SIZE;
  } catch {
    return DEFAULT_SIZE;
  }
}

/**
 * Taille de page commune à toute l'application : choisie une fois, retenue pour tous les
 * tableaux et d'une session à l'autre.
 */
export const pageSize: WritableSignal<number> = signal(storedSize());

export function rememberPageSize(size: number): void {
  pageSize.set(size);
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, String(size));
  } catch {
    // Stockage indisponible (navigation privée) : la taille vaut pour la session.
  }
}

/** Ce que le pied de tableau lit et pilote, que la pagination soit locale ou serveur. */
export interface PagerState {
  readonly page: Signal<number>;
  readonly size: Signal<number>;
  readonly total: Signal<number>;
  setPage(page: number): void;
  setSize(size: number): void;
}

export interface Pager<T> extends PagerState {
  /** Lignes de la page affichée. */
  readonly items: Signal<readonly T[]>;
}

/**
 * Pagination locale d'une liste déjà chargée. La source est lue paresseusement : le pager peut
 * être déclaré avant les signaux qu'il découpe.
 */
export function paginate<T>(source: () => readonly T[]): Pager<T> {
  const requested = signal(1);
  const all = computed(() => source());
  const total = computed(() => all().length);

  // Une liste qui rétrécit (filtre, suppression) ramène sur une page existante.
  const page = computed(() => {
    const pages = Math.max(1, Math.ceil(total() / pageSize()));
    return Math.min(requested(), pages);
  });

  const items = computed(() => {
    const start = (page() - 1) * pageSize();
    return all().slice(start, start + pageSize());
  });

  return {
    page,
    size: pageSize,
    total,
    items,
    setPage: (value) => requested.set(value),
    setSize: (value) => {
      rememberPageSize(value);
      requested.set(1);
    },
  };
}

/**
 * Pagination faite par le serveur : la page (comptée à partir de 1) et le total viennent de la
 * réponse ; changer de page ou de taille relance le chargement.
 */
export function serverPager(
  page: WritableSignal<number>,
  total: Signal<number>,
  load: () => void,
): PagerState {
  return {
    page,
    size: pageSize,
    total,
    setPage: (value) => {
      page.set(value);
      load();
    },
    setSize: (value) => {
      rememberPageSize(value);
      page.set(1);
      load();
    },
  };
}
