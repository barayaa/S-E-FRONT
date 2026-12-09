# ADR 0002 — Répertoire Organisations partagé avec le dashboard

Statut : accepté dans le périmètre explicitement demandé le 1er décembre 2026.

## Décision

Conserver une application Angular et regrouper les données organisationnelles dans
la fonctionnalité platform-admin/organizations. Un port OrganizationRepository
injectable expose list/create/update ; un adaptateur mémoire fournit les seules
fixtures et écritures de démonstration. OrganizationStore centralise le cache et les
projections exploitées par les pages Organisations et le dashboard du même espace.
Aucun service universel dans core, mock serveur, persistance navigateur ou nouveau package.

## Conséquences

Créations/modifications visibles dans tout l’espace sans jeux de données divergents.
Rechargement = réinitialisation explicite. Les quatre dimensions du cycle de vie sont
séparées et non modifiables par le formulaire. Les futurs contrats et règles Spring Boot
remplaceront les valeurs provisoires ; l’adaptateur HTTP sera fourni au même token.
La pagination locale et la lecture intégrale sont limitées à cette démonstration.
La version de production actuelle reste une démonstration, sans authentification réelle.

Détails des valeurs et limites : `../integration/ORGANIZATIONS.md`.
