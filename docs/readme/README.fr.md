# Loupe : suivi de portefeuilles crypto gratuit avec détecteur de jetons arnaque et contrôle des autorisations

<div align="center">

[English](../../README.md) · [Español](README.es.md) · **Français** · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md) · [Türkçe](README.tr.md) · [العربية](README.ar.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [فارسی](README.fa.md)

</div>

<p align="center"><img src="../images/loupe-hero.png" alt="Loupe: Tableau de bord : tout d'un coup d'œil" width="900"></p>

> Voyez ce que contient vraiment n'importe quel portefeuille crypto et repérez les jetons arnaque et les autorisations risquées avant de perdre de l'argent. Lecture seule : ni phrase secrète, ni compte.

**Loupe** est une application de bureau gratuite et privée pour Windows qui permet de surveiller n'importe quel portefeuille crypto public (Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain et Solana). Elle montre ce que contient le portefeuille, signale les jetons arnaque (honeypots, faux jetons, quasi aucune liquidité), liste les autorisations de jetons qui pourraient permettre à un escroc de le vider et vérifie une adresse dans une base publique d'arnaques signalées avant un envoi d'argent. C'est un **suivi de portefeuille en lecture seule** : vous collez uniquement une adresse publique, donc aucune phrase secrète, aucune clé privée, aucun bouton « connecter le portefeuille ».

## Pourquoi Loupe

- **Lecture seule et privé.** Pas de phrase secrète, pas de clé privée, pas de compte. Votre liste de portefeuilles reste sur votre ordinateur.
- **Protection anti-arnaque intégrée.** Contrôle des jetons, des autorisations (allowances) et des adresses frauduleuses, expliqués simplement.
- **Conçu pour surveiller des portefeuilles.** Suivez des baleines, des amis, vos propres portefeuilles ou des adresses suspectes et recevez des alertes sur le bureau.
- **Gratuit, sans publicité, en 10 langues.** L'application se met à jour depuis son propre serveur.

## Fonctionnalités

- Surveillez n'importe quel portefeuille sur Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain et Solana : valeur totale, chaque jeton et sa part du portefeuille.
- Contrôle d'arnaque et de risque pour chaque jeton : honeypots, jetons invendables, taxes élevées, liquidité très faible, pools tout neufs, pouvoirs dangereux du contrat.
- **Contrôle des autorisations :** voyez quelles applications peuvent dépenser les jetons d'un portefeuille, les risquées et illimitées en premier, avec un lien direct vers Revoke.cash.
- **Vérification d'adresse avant d'envoyer de l'argent :** interroge une base publique d'adresses frauduleuses signalées (phishing, vol, honeypots, mixeurs, sanctions).
- **Vérificateur de jetons :** collez l'adresse d'un contrat de jeton et obtenez un rapport de sécurité avant d'acheter.
- Fil d'activité et alertes sur le bureau pour achats, ventes, gros mouvements et nouveaux jetons risqués, avec icône dans la zone de notification pour surveiller en arrière-plan.
- **Mode confidentialité :** floutez tous les montants en un clic (Ctrl+Maj+H) pour partager l'écran.
- **Verrouillage de l'application :** code PIN facultatif, verrouillage automatique après inactivité et bouton Verrouiller maintenant.
- Importez des listes de portefeuilles depuis un CSV ou du texte, exportez votre liste ou les avoirs d'un portefeuille en CSV, sauvegardez et restaurez un fichier de sauvegarde.
- Thèmes sombre et clair, prise en charge de l'écriture de droite à gauche et 10 langues : English, Español, Français, Deutsch, Português, Русский, Türkçe, العربية, 简体中文, 日本語.
- Mises à jour dans l'application depuis notre propre serveur, vérifiées par signature numérique.

## Visite en captures d'écran

Tous les écrans de l'application, avec des repères numérotés. Les captures utilisent des portefeuilles et des soldes d'exemple inventés, prises dans la version d'aperçu.

### 1. Démarrez en quelques secondes

![Démarrez en quelques secondes - Loupe](../images/loupe-empty-watchlist-example-wallets.png)

1. Ajoutez une adresse de portefeuille
2. Chargez deux portefeuilles d'exemple pour voir Loupe fonctionner
3. Importez toute une liste d'un coup

### 2. Tableau de bord : tout d'un coup d'œil

![Tableau de bord : tout d'un coup d'œil - Loupe](../images/loupe-crypto-portfolio-dashboard.png)

1. Valeur totale de tous les portefeuilles suivis
2. Variation sur les 7 derniers jours
3. Nombre de jetons risqués trouvés
4. Changez la période du graphique
5. Vos plus grosses positions tous portefeuilles confondus
6. Derniers achats, ventes et nouveaux risques
7. Bouton confidentialité : floute tous les montants
8. Menu : Tableau de bord, Liste de suivi, Activité, Vérificateur

### 3. Liste de suivi : tous vos portefeuilles

![Liste de suivi : tous vos portefeuilles - Loupe](../images/loupe-wallet-watchlist.png)

1. Exportez la liste dans un fichier CSV
2. Importez une liste d'adresses
3. Actualisez tous les portefeuilles maintenant
4. Ajoutez une nouvelle adresse
5. Une carte de portefeuille : cliquez pour les détails
6. Nombre de jetons risqués dans ce portefeuille

### 4. Ajouter un portefeuille

![Ajouter un portefeuille - Loupe](../images/loupe-add-wallet-address.png)

1. Collez une adresse publique (type Ethereum 0x… ou Solana)
2. Donnez-lui un nom (facultatif)
3. Commencez le suivi : aucune connexion ni signature

### 5. Importer beaucoup de portefeuilles d'un coup

![Importer beaucoup de portefeuilles d'un coup - Loupe](../images/loupe-import-wallet-addresses-csv.png)

1. Collez une adresse par ligne, avec un nom facultatif
2. Ou choisissez un fichier CSV ou texte
3. Indique combien d'adresses valides ont été trouvées
4. Ajoutez-les toutes en un clic

### 6. Détail du portefeuille : ce qu'il contient vraiment

![Détail du portefeuille : ce qu'il contient vraiment - Loupe](../images/loupe-wallet-holdings-scam-token-warnings.png)

1. Retour à la liste
2. Valeur totale du portefeuille
3. Nombre de jetons risqués
4. Exportez les avoirs en CSV
5. Verdict de sécurité de chaque jeton (Semble sûr, Prudence, Danger)
6. Liquidité : l'argent qui soutient le jeton dans les pools

### 7. Autorisations : qui peut dépenser les jetons de ce portefeuille

![Autorisations : qui peut dépenser les jetons de ce portefeuille - Loupe](../images/loupe-token-approvals-checker-revoke.png)

1. Choisissez le réseau
2. Vérifier les autorisations
3. Les autorisations risquées sont listées en premier
4. Une raison claire pour laquelle c'est risqué
5. Les autorisations d'apparence normale restent repliées
6. Ouvrez Revoke.cash pour retirer une autorisation avec votre propre portefeuille
7. Ce que sont les autorisations, en une phrase

### 8. Vérificateur de jetons : ce jeton est-il une arnaque ?

![Vérificateur de jetons : ce jeton est-il une arnaque ? - Loupe](../images/loupe-token-safety-checker-honeypot.png)

1. Choisissez le réseau
2. Collez l'adresse du contrat du jeton
3. Lancez la vérification
4. Passez au vérificateur d'adresses
5. Taxes et faits clés (une taxe de vente de 99 % empêche presque de vendre)
6. Constats expliqués simplement

### 9. Vérificateur d'adresses : puis-je envoyer de l'argent là ?

![Vérificateur d'adresses : puis-je envoyer de l'argent là ? - Loupe](../images/loupe-scam-address-checker.png)

1. Ouvrez l'onglet Adresse
2. Collez l'adresse à laquelle vous voulez envoyer de l'argent
3. Lancez la vérification
4. Le verdict d'une base publique d'arnaques
5. Pourquoi elle a été signalée

### 10. Activité : ce qui a changé

![Activité : ce qui a changé - Loupe](../images/loupe-wallet-activity-feed.png)

1. Filtre : tout, achats, ventes ou risques
2. Affichez un portefeuille ou tous
3. Un nouveau jeton risqué est apparu
4. Estimé d'après les variations de solde entre deux actualisations

### 11. Réglages : langue, données et alertes

![Réglages : langue, données et alertes - Loupe](../images/loupe-settings-alerts-data-sources.png)

1. Langue (10 disponibles)
2. Thème sombre ou clair
3. Testez la connexion aux serveurs de données
4. Fréquence de relecture des portefeuilles en arrière-plan
5. Notifications du bureau
6. Rester dans la zone de notification pour que les alertes fonctionnent

### 12. Verrouillage, sauvegarde et mises à jour

![Verrouillage, sauvegarde et mises à jour - Loupe](../images/loupe-app-lock-backup-updates.png)

1. Verrouiller l'application automatiquement après inactivité
2. Retirer le verrouillage
3. Enregistrer un fichier de sauvegarde
4. Restaurer depuis une sauvegarde
5. Rechercher des mises à jour maintenant
6. Rechercher les mises à jour automatiquement

### 13. Verrouillage par PIN

![Verrouillage par PIN - Loupe](../images/loupe-pin-lock-screen.png)

1. Saisissez votre PIN
2. Déverrouiller

### 14. Mode confidentialité : masquer les soldes

![Mode confidentialité : masquer les soldes - Loupe](../images/loupe-privacy-mode-hide-balances.png)

1. Masquer ou afficher les montants (Ctrl+Maj+H)
2. Les montants sont floutés
3. Verrouiller maintenant (si un PIN est défini)
4. Les avoirs sont floutés aussi

### 15. Mises à jour depuis l'application

![Mises à jour depuis l'application - Loupe](../images/loupe-in-app-update-bar.png)

1. Installer la nouvelle version (vérifiée par signature)
2. Reporter

### 16. 10 langues, écriture de droite à gauche, thèmes clair et sombre

Arabe (de droite à gauche), japonais, allemand et le thème clair. Aussi disponibles : English, Español, Français, Português, Русский, Türkçe et 简体中文.

<p align="center"><img src="../images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="../images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="../images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="../images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## Téléchargement et installation

1. Ouvrez la [dernière version](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest) et téléchargez l'installateur Windows (le fichier finissant par `-setup.exe`).
2. Lancez-le. L'application étant nouvelle et pas encore signée par un éditeur, Windows peut afficher « Windows a protégé votre PC » : choisissez **Informations complémentaires**, puis **Exécuter quand même**.
3. Ouvrez Loupe, appuyez sur **Ajouter une adresse** (ou **Essayer avec des portefeuilles d'exemple**) et collez une adresse publique.
4. Les versions suivantes arrivent dans l'application : une barre apparaît en haut, appuyez sur **Mettre à jour**.

Windows est la version compilée officiellement. macOS et Linux peuvent être compilés depuis le code source (voir ci-dessous).

## Confidentialité et sécurité

- Loupe n'a ni compte, ni publicité, ni suivi.
- Elle ne demande jamais de phrase secrète ni de clé privée et ne peut pas déplacer d'argent.
- Les adresses suivies sont envoyées uniquement aux services de données publics nécessaires à leur lecture (le serveur Loupe, Blockscout, DexScreener, GoPlus, RugCheck et Solana RPC). Le serveur Loupe ne conserve aucun journal des adresses.
- Votre liste de portefeuilles, vos réglages et votre PIN (stocké brouillé) restent sur votre ordinateur. Les clés API ne figurent jamais dans les sauvegardes.
- Les mises à jour sont téléchargées depuis notre propre serveur et installées seulement si la signature numérique correspond.

## Questions fréquentes

### Qu'est-ce que Loupe ?

Loupe est un suivi de portefeuilles crypto gratuit, en lecture seule, et un détecteur d'arnaques pour Windows. Vous collez des adresses publiques et il affiche soldes, jetons risqués, autorisations de jetons et activité. Il n'a jamais besoin de votre phrase secrète.

### Comment savoir si un jeton crypto est une arnaque ?

Ouvrez **Vérificateur de jetons**, choisissez le réseau, collez l'adresse du contrat du jeton et appuyez sur **Vérifier**. Loupe cherche les honeypots, les taxes d'achat ou de vente très élevées, une liquidité minuscule, les pools tout neufs, les propriétaires cachés et d'autres signaux d'alerte, et explique chaque constat simplement.

### Comment voir quelles applications peuvent dépenser mes jetons (autorisations) ?

Ouvrez le portefeuille dans votre liste et utilisez la carte **Autorisations**. Loupe liste les applications autorisées à déplacer les jetons, les risquées et illimitées en premier. Pour en retirer une, utilisez le lien Revoke.cash avec votre propre portefeuille, car Loupe ne fait que lire.

### Comment vérifier qu'une adresse est sûre avant d'envoyer des cryptos ?

Ouvrez **Vérificateur de jetons**, passez à l'onglet **Adresse**, collez l'adresse et appuyez sur **Vérifier l'adresse**. Loupe interroge une base publique d'adresses frauduleuses signalées. Ne pas y figurer ne prouve pas qu'une adresse est sûre.

### Puis-je suivre un portefeuille sans le connecter ni partager de phrase secrète ?

Oui. Loupe est un outil d'observation : il n'a besoin que de l'adresse publique, que chacun peut consulter dans un explorateur de blocs.

### Quels réseaux sont pris en charge ?

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain et Solana. Ils reposent sur des services publics gratuits : un réseau peut parfois être lent ou indisponible. Loupe indique alors « Certaines données n'ont pas pu être chargées » au lieu d'afficher un total faux.

### Loupe est-il gratuit ? A-t-il des publicités ?

Il est gratuit et sans publicité. Le code source est public dans ce dépôt.

### Est-il sûr de coller mon adresse de portefeuille dans l'application ?

Les adresses sont publiques sur les blockchains. Loupe ne les envoie qu'aux services de données cités pour lire les soldes, et le serveur Loupe ne garde aucun journal. Si la confidentialité vous préoccupe beaucoup, utilisez un VPN.

## Réseaux pris en charge

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain, Solana.

## Remarque importante

Les résultats de sécurité proviennent de contrôles automatiques et de bases publiques (GoPlus, DexScreener, RugCheck, Blockscout). Ils peuvent être faux ou tardifs et ne constituent pas un conseil financier. Faites toujours vos propres recherches.

## Le lancer depuis le code source

Il vous faut [Node.js](https://nodejs.org) 20 ou plus récent, [Rust](https://www.rust-lang.org/tools/install) et une chaîne de compilation C++ (sous Windows : Visual Studio Build Tools).

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

Plus : [docs/UPDATES.md](../UPDATES.md) explique les versions et les mises à jour depuis votre propre serveur, et [docs/SERVER.md](../SERVER.md) le serveur de données optionnel en lecture seule.
