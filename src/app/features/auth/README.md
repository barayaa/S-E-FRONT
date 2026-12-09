# Authentification — démonstration locale

Connexion et récupération simulées dans `login/`. L'e-mail et le mot de passe ne sont
ni transmis ni persistés ; les champs sont vidés après soumission. Une adresse fictive
valide et un mot de passe de test non vide suffisent. La récupération n'envoie aucun e-mail.

`DemoSessionService` conserve uniquement un booléen en mémoire ; `demoAccessGuard`
contrôle le parcours de présentation et ne sécurise aucune donnée réelle. Un rechargement
complet réinitialise la démonstration. Les mécanismes de session, renouvellement,
authentification et transport du tenant restent à définir avec Spring Boot.
