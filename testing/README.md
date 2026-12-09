# Vérifications

`npm run test:structure` utilise node:test sans dépendance externe : unicité de l'application,
frontières d'import, fichiers de routes lazy, cohérence des tokens et environnements.
`npm test` lance ensuite les tests Angular avec Vitest/jsdom ; installation préalable requise.
`setup-dom.ts` fournit matchMedia à jsdom pour les breakpoints NG-ZORRO.
Aucun test E2E n'est configuré et Playwright n'est pas installé à cette étape.
Les contrôles structurels ne prouvent ni le rendu navigateur ni la sécurité backend.
