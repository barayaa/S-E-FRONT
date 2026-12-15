import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { VULNERABILITIES } from '../../beneficiaries/beneficiary-api.model';
import type {
  DossierActivity,
  DossierBeneficiaries,
} from '../component-synthesis/component-dossier.model';
import { count, pct } from '../synthesis-data';

/**
 * Bénéficiaires d'une composante, en chiffres agrégés (jamais nominatifs) :
 * total unique, répartition femmes / hommes, vulnérabilités et nombre par activité.
 */
@Component({
  selector: 'binov-dossier-beneficiaries',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dossier-beneficiaries.component.html',
  styleUrl: './dossier-beneficiaries.scss',
})
export class DossierBeneficiariesComponent {
  readonly data = input.required<DossierBeneficiaries>();
  readonly activities = input.required<readonly DossierActivity[]>();

  readonly count = count;
  readonly pct = pct;

  /** Part des femmes parmi les bénéficiaires dont le sexe est connu. */
  readonly womenRate = computed(() => {
    const { women, men } = this.data();
    return women + men ? (women / (women + men)) * 100 : 0;
  });

  /** Vulnérabilités déclarées, « aucune » exclue ; largeur relative au plus grand groupe. */
  readonly vulnerabilities = computed(() => {
    const rows = this.data().vulnerability.filter((v) => v.key !== 'NONE');
    const max = Math.max(...rows.map((v) => v.value), 1);
    return rows.map((v) => ({
      label: VULNERABILITIES[v.key as keyof typeof VULNERABILITIES] ?? v.key,
      value: v.value,
      width: (v.value / max) * 100,
    }));
  });

  /** Activités qui ont servi des bénéficiaires, de la plus grande à la plus petite. */
  readonly perActivity = computed(() => {
    const rows = this.activities()
      .filter((a) => a.beneficiaries > 0)
      .sort((a, b) => b.beneficiaries - a.beneficiaries);
    const max = Math.max(...rows.map((a) => a.beneficiaries), 1);
    return rows.map((a) => ({ ...a, width: (a.beneficiaries / max) * 100 }));
  });
}
