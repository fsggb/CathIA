---
# Fiche de connaissances ChatGDB (format : ScoutHub/docs/projet-chatgdb.md, §5).
# ChatGDB lit ce fichier pour répondre aux questions sur les applications de ce dépôt.
depot: fsggb/CathIA
maj: 2026-12-12
---

# CathIA : conception 3D pour le froissartage

Site : https://fsggb.github.io/CathIA/ . Application web de conception 3D pour le froissartage (construction scoute en bois) : traverses, tenons, mi-bois, filets ; mise en plan cotée avec nomenclatures ; bibliothèques de modèles ; montage pas à pas.

- Les projets de chaque utilisateur sont enregistrés dans son propre Google Drive (accès limité aux fichiers créés par CathIA).
- Une version Google Apps Script existe en parallèle ; la version GitHub Pages est recommandée (chargement plus rapide).

*À compléter : étapes pas à pas, questions fréquentes, particularités pour les scouts.*

ChatGDB pilote CathIA par `window.cathia` (commandes `piece.*`, `assemblage.*`, `modele.*`, `plan.*`, `controle.*`…, liste complète avec `api_commandes`) ; CathIA n'a plus d'assistant intégré.
