# ADR 0001 — Une seule application Angular

Statut : accepté par instruction explicite de l'utilisateur, 30 novembre 2026.

## Décision
Une application Angular classique dans src, avec core, shared, layouts et features.
Platform Admin et Tenant Workspace sont des espaces de routes/layouts/habilitations,
pas des applications ou packages. Un build, une installation, un déploiement.
Cette décision remplace la proposition précédemment validée de deux applications et
bibliothèques indépendantes. Aucune modification de la vision SaaS ou du backend.

## Motifs et conséquences
Réduire la configuration et la maintenance pour une petite équipe. Réutilisation par
imports locaux maîtrisés. Les deux espaces évoluent dans la même version livrée.
La séparation de routes ne constitue pas une frontière de sécurité ; les habilitations
et l'isolation définitives restent à Spring Boot.

## Migration
Le squelette Angular 18 et ses configurations sont archivés intégralement. Les seuls
projets supprimés étaient ceux générés lors de l'intervention interrompue. Leurs styles,
composant partagé et configuration utile ont été relocalisés ; les manifests, alias et
scripts de bibliothèques ont été retirés. Aucun Git destructif ni nouveau dépôt.
Cible Angular 22 conservée, mais installation et validation toujours en attente du réseau.
