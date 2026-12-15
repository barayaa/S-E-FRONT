import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { DisplayDatePipe } from '../../../../shared/pipes/display-date.pipe';
import { ORGANIZATION_STATUS, PROVISIONING_STATUS } from '../../organizations/organization.model';
import { OrganizationStore } from '../../organizations/organization.store';
import { ProvisioningStore } from '../../provisioning/provisioning.store';
import { PlatformSettingsStore } from '../platform-settings.store';

/** Supervision en lecture seule : état d'environnement par organisation, sans donnée métier. */
@Component({
  selector: 'binov-environments-overview',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, DisplayDatePipe],
  template: `
    <h2>Supervision des environnements</h2>
    <p class="intro">
      Lecture seule. L’état provient du registre de provisionnement ; aucune action n’est possible
      depuis cette page.
    </p>
    @if (organizations.loading() || provisioning.loading()) {
      <p class="muted" role="status">Chargement…</p>
    } @else if (!organizations.organizations().length) {
      <p class="muted">Aucune organisation enregistrée.</p>
    } @else {
      <div class="scroll" tabindex="0" aria-label="Tableau défilant des environnements">
        <table>
          <caption class="sr-only">
            État des environnements par organisation
          </caption>
          <thead>
            <tr>
              <th scope="col">Organisation</th>
              <th scope="col">Statut</th>
              <th scope="col">Environnement</th>
              <th scope="col">Version du schéma</th>
              <th scope="col">Mis à jour</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (org of organizations.organizations(); track org.id) {
              <tr>
                <td>
                  <strong>{{ org.name }}</strong>
                </td>
                <td>
                  <binov-status-badge
                    [label]="orgStatus[org.status].label"
                    [tone]="orgStatus[org.status].tone"
                  />
                </td>
                <td>
                  <binov-status-badge
                    [label]="provStatus[org.provisioning].label"
                    [tone]="provStatus[org.provisioning].tone"
                  />
                </td>
                <td>{{ provisioning.forOrganization(org.id)?.schemaVersion ?? '—' }}</td>
                <td>
                  {{
                    provisioning.forOrganization(org.id)?.updatedAt
                      | displayDate: settings.dateTimeFormat() : settings.settings().timeZone
                  }}
                </td>
                <td>
                  <a
                    class="link"
                    [routerLink]="['/platform-admin/provisionnement/organisation', org.id]"
                    >Consulter</a
                  >
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      h2 {
        font-size: 16px;
        font-weight: 600;
        color: #12284a;
      }
      .intro {
        font-size: 13px;
        color: #5a6a80;
        margin: 6px 0 14px;
      }
      .muted {
        font-size: 12px;
        color: #5a6a80;
      }
      .scroll {
        overflow-x: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        text-align: left;
      }
      th {
        background: #f7f9fc;
        color: #33465f;
        font-size: 12px;
        font-weight: 600;
        padding: 10px 14px;
        border-bottom: 1px solid #dde3ec;
        white-space: nowrap;
      }
      td {
        padding: 12px 14px;
        border-bottom: 1px solid #edf0f5;
        font-size: 13px;
        color: #12284a;
      }
      .link {
        display: inline-flex;
        gap: 6px;
        align-items: center;
        font-size: 12px;
        color: #1f5fd6;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EnvironmentsOverviewComponent {
  readonly organizations = inject(OrganizationStore);
  readonly provisioning = inject(ProvisioningStore);
  readonly settings = inject(PlatformSettingsStore);
  readonly orgStatus = ORGANIZATION_STATUS;
  readonly provStatus = PROVISIONING_STATUS;
}
