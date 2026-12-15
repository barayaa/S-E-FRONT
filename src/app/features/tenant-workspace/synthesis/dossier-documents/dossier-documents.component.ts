import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { paginate } from '../../../../shared/table/paginate';
import { TablePagerComponent } from '../../../../shared/table/table-pager/table-pager.component';
import { PageSizeComponent } from '../../../../shared/table/page-size/page-size.component';
import { DocumentApiService } from '../../documents/document-api.service';
import type { SynthesisNode } from '../../home/project-synthesis/project-synthesis.component';
import { DOCUMENT_SOURCES, type ActivityRow, type SynthesisDocument } from '../synthesis-data';

/** Documents d'une composante (pièces, devis, preuves), rangés par sous-composante, paginés. */
@Component({
  selector: 'binov-dossier-documents',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablePagerComponent, PageSizeComponent],
  templateUrl: './dossier-documents.component.html',
  styleUrl: './dossier-documents.scss',
})
export class DossierDocumentsComponent {
  private readonly documentApi = inject(DocumentApiService);

  readonly component = input.required<SynthesisNode>();
  readonly documents = input.required<readonly SynthesisDocument[]>();
  readonly activities = input.required<readonly ActivityRow[]>();

  readonly documentSources = DOCUMENT_SOURCES;

  /** Documents à plat, groupés par sous-composante, avec le code de leur activité. */
  readonly documentPager = paginate(() => {
    const docs = this.documents();
    return this.component().children.flatMap((sub) =>
      docs
        .filter((doc) => doc.subcomponentId === sub.id)
        .map((doc) => ({
          doc,
          activity: this.activities().find((a) => a.id === doc.activityId)?.code ?? '',
          title: `${sub.code} · ${sub.name}`,
        })),
    );
  });

  /** Titre de sous-composante en tête de page et à chaque changement. */
  showDocTitle(index: number): boolean {
    const rows = this.documentPager.items();
    return index === 0 || rows[index - 1]!.title !== rows[index]!.title;
  }

  openDocument(document: SynthesisDocument): void {
    this.documentApi.link(document.id, 'preview').subscribe((url) => window.open(url, '_blank'));
  }
}
