---
surface: brainstorm
title: "Unyt et la licence OVN : le wallet d'une NDO"
date: 2026-12-29
lifecycle: brainstorm
project: nondominium
status: open
summary: "Peut-on brancher Unyt maintenant, et qu'est-ce que le wallet d'une NDO ? Quatre formes de wallet, réseaux, KYC, HoloFuel, alliances, et huit questions à trancher."
lang: fr
---

# Unyt et la licence OVN : *le wallet d'une NDO*

> **SoushAI analysis.** Drafted by Soushi's AI assistant, reviewed and posted by @Soushi888.

Peut-on brancher Unyt maintenant, et qu'est-ce que le « wallet » d'une NDO ?
Deuxième passe, le 29 décembre 2026 : elle remplace celle du 19 et reprend la [PR #229](https://github.com/Sensorica/nondominium/pull/229), le [commit UI de Tibi](https://github.com/Sensorica/nondominium-design-system/commit/0985bcf), la [licence OVN](https://github.com/Sensorica/ovn-license/blob/main/LICENSE.md) et le code d'Unyt au commit `01880b0`.

```board-idea
headline: |
  Oui, maintenant, en tranche mince.
  Et le premier wallet d'une NDO ne garde rien.
detail: "Un paiement entre, un Smart Agreement le répartit dans la même exécution (protocole et dépendances d'abord, contributeurs ensuite). Aucune trésorerie à détenir, donc personne à qui la confier. La réserve (la cagnotte de réparation) vient après."
```

## Links {wide}

- [PR #229, module OVN License (brouillon)](https://github.com/Sensorica/nondominium/pull/229) et [la branche de Tibi](https://github.com/Sensorica/nondominium/tree/ovn-license-integration)
- [ovn-license-integration.md](https://github.com/Sensorica/nondominium/blob/ovn-license-integration/documentation/requirements/post-mvp/ovn-license-integration.md) et [unyt-integration.md](https://github.com/Sensorica/nondominium/blob/ovn-license-integration/documentation/requirements/post-mvp/unyt-integration.md)
- [Design system, branche `release-prototype`](https://github.com/Sensorica/nondominium-design-system/tree/release-prototype)
- [LICENSE.md d'Unyt](https://github.com/unytco/unyt-app/blob/01880b0623b73713e991e96d7a3a1520ea9ffae2/LICENSE.md) et [le gabarit lockbox](https://github.com/unytco/smart_agreement_library/blob/main/library/lockbox/execution_code.rhai)

## Où on en est {wide}

```board-stickies
- title: La phase A existe, en brouillon
  body: "La branche de Tibi pose la licence, le steward légal, les grants de stewardship, les reçus de bénéfices et l'export de preuves. Unyt n'y est qu'en commentaires (`ovn_layer12_seams.rs`)."
  so: "Le terrain pour brancher un règlement est là."
  kind: fact
- title: La PR ne peut pas encore porter d'argent
  body: "Build et rustfmt en échec. Les trois trous de la revue du 19 restent (dernier commit le 16) : n'importe qui peut changer le steward d'une autre NDO et détourner ses fonds, ou relier une nouvelle licence."
  so: "f1 à f3 se corrigent avant tout branchement de wallet."
  kind: risk
- title: Tibi a déjà dessiné la destination
  body: "Dans `ndo-ui`, `LicenseStandingPanel` fait choisir « This NDO's treasury », « My agent wallet » ou externe, avec le type `SettlementDestination`."
  so: "L'UI promet une trésorerie de NDO. Il faut décider ce qu'il y a derrière."
  kind: fact
- title: La licence récompense et oblige
  body: "Licence 0.1, §7.1 : tant qu'aucun mécanisme de pool n'existe, les obligations anti-contournement ne s'appliquent pas. Dès qu'il est codé, nul ne peut le retirer ni détourner l'argent pour l'éviter, et le taux ne peut pas être nul."
  so: "Brancher le premier agreement n'est pas qu'une démo : il arme cette clause."
  kind: gotcha
- title: Le taux n'est pas fixé
  body: "Les requirements donnent 1 à 3 % (PARAM-01). Au Lab le 17 novembre, l'exemple dit à l'oral était 5 %. La licence laisse ce choix à la gouvernance."
  so: "Le taux reste un paramètre, jamais une constante."
  kind: fact
```

## Peut-on le faire maintenant ? {wide}

```board-stickies
- title: Même Holochain
  body: "Unyt et Nondominium sont tous deux sur hdk 0.7.1 et hdi 0.8.1 (Cargo.lock des deux dépôts)."
  so: "Aucune montée de version à attendre."
  kind: works
- title: Code public, pas open source au sens OSI
  body: "unyt-app est sous FSL-1.1-ALv2 : tout usage sauf concurrent, et Apache 2.0 deux ans après chaque version. Seul `rave_engine` et la bibliothèque d'agreements sont MIT."
  so: "Embarquer le DNA d'Unyt dans le happ Nondominium se vérifie avec eux, surtout sous une licence OVN."
  kind: gotcha
- title: Une app séparée ne peut presque rien appeler
  body: "Le DNA d'Unyt n'ouvre aux autres que `recv_remote_signal` et `notary_check_closing_summary`. Tout le reste est réservé à l'agent lui-même."
  so: "Pour que Nondominium pilote Unyt, le DNA doit être un rôle du même happ (même clé d'agent)."
  kind: gotcha
- title: Un rôle de plus dans happ.yaml
  body: "`workdir/happ.yaml` a déjà lobby, nondominium, hrea, group et ndo. Un rôle `alliance` avec le DNA publié (v1.0.3) suffit pour un banc d'essai, avec le seed et la preuve d'adhésion de notre réseau Unyt."
  so: "Le banc d'essai tient sans toucher aux zomes de Tibi."
  kind: idea
```

## Qu'est-ce qu'un wallet, ici ? {wide}

Dans Unyt il n'y a pas d'entrée « compte » : le compte est la chaîne d'un agent, chaque écriture porte le solde complet.
Une NDO n'a pas de clé d'agent.
Le « wallet de la NDO » est donc une construction à nous, et voici les quatre possibles.

| Forme | Qui tient l'argent | Ce qui marche | Ce qui coince |
|---|---|---|---|
| **A. Répartiteur** | Personne : entrée et sortie dans la même exécution | Rien à détourner ni à bloquer, la formule est rejouée par les pairs | Pas de réserve ; l'exécuteur peut ne pas exécuter |
| **B. Agent du steward** | Le steward | Disponible tout de suite | Contraire à REQ-OVN-PROTO-08 (aucun individu ne possède les fonds) |
| **C. Fonds verrouillés** (lockbox) | Un agreement, sur la chaîne d'un exécuteur unique | Réserve, dépense tracée | Le gabarit laisse l'exécuteur tout reprendre ; l'exécuteur est nommé dans l'agreement ; sa clé perdue, les fonds restent bloqués |
| **D. Clé dédiée à la NDO** | Celui qui garde la clé (un nœud de la flotte, par exemple) | Une vraie adresse par NDO | Un dépositaire de plus, et une clé à protéger |

```mermaid
%% caption: Forme A, le wallet d'une NDO comme adresse de répartition
flowchart LR
  P[Payeur] -->|parque le paiement| AG[Smart Agreement de la NDO]
  E[Exécuteur] -->|exécute| AG
  AG -->|taux du pool| PR[Protocole et dépendances]
  AG -->|reste| C[Contributeurs]
  AG -. hash du RAVE .-> BR[BenefitReceipt dans Nondominium]
```

```mermaid
%% caption: Forme D, la NDO a sa propre clé, gardée par un nœud
flowchart TB
  P[Payeur] -->|paie l'agent de la NDO| K[Agent Unyt de la NDO<br/>clé sur un nœud de la flotte]
  G[Décision de gouvernance<br/>dans Nondominium] -.->|convention, rien ne l'impose| O[Opérateur du nœud<br/>ou service automatique]
  O -->|signe avec la clé de la NDO| K
  K -->|taux du pool| PR[Protocole et dépendances]
  K -->|sur décision| C[Contributeurs et dépenses]
  K -->|reste en solde| R[Réserve]
```

En D, la réserve et l'adresse viennent tout de suite, mais celui qui tient le nœud peut signer sans décision : les pairs d'Unyt vérifient la signature, pas la gouvernance de Nondominium.

Côté Nondominium, le wallet devient alors une entrée signée : **quel réseau Unyt, quel agreement, quel exécuteur**, reliée à l'identité Layer 0.
C'est ce que `SettlementDestination::NdoTreasury` devrait désigner.

## Ce que le board du 19 disait de travers {wide}

```board-stickies
- title: « Personne ne possède les fonds verrouillés »
  body: "Je retire. Le verrou vit sur la chaîne d'un exécuteur unique, et le gabarit lockbox a un champ `unlock` qui lui renvoie tout."
  so: "Un gabarit à nous pourrait l'interdire, il resterait une dépendance à une personne et à sa clé."
  kind: gotcha
- title: « La trésorerie est la forme naturelle »
  body: "Je retire aussi pour la première tranche. La licence demande que le pool soit prélevé quand l'argent entre ; un répartiteur le fait sans trésorerie."
  so: "La trésorerie devient un second sujet, celui de la réserve."
  kind: gotcha
- title: Ce qui tient toujours
  body: "Un script Unyt ne lit aucun autre DNA : dépendances et rang doivent lui être déposés. Les montants sont des chaînes exactes, pas le `f64` de `BenefitReceipt`."
  so: "Et `unyt-integration.md` suppose encore des appels cross-DNA à réécrire."
  kind: works
```

## Réseaux, KYC et HoloFuel {wide}

Recherche du 29 décembre. Tout est lu dans le code ou sur une page primaire ; aucun réseau, pont ou adhésion n'a été essayé.

```board-stickies
- title: Le KYC ne vise que HoloFuel
  body: "[HoloFuel](https://netzero.zone/holofuel-launch.html) est un réseau Unyt exploité par Net Zero FZC. Pour y entrer : courriel, pièce d'identité et visage chez Didit, code officiel, 18 ans, hors juridictions sanctionnées."
  so: "Un réseau Unyt à nous n'exige rien de cela."
  kind: fact
- title: Une licence à surveiller
  body: "La [licence de Net Zero](https://netzero.zone/parameters) est provisoire : 90 jours à partir du 1er novembre 2026, sauf renouvellement."
  so: "Elle arrive à terme vers le 30 janvier 2027. Ne rien bâtir qui dépende de HoloFuel avant."
  kind: risk
- title: Créer un réseau, c'est cloner le DNA
  body: "Même code, autre `network_seed` et autres propriétés : `progenitor_pubkey` (seul auteur des unités et des règles) et `joining_server_signer` (qui admet les membres). Les deux vides donnent un réseau ouvert, réservé aux tests."
  so: "Une MCC de Sensorica est un DNA cloné avec notre clé."
  kind: works
- title: Le bouton « Create Network » est éteint
  body: "Dans la v1.0.3 le dialogue est désactivé en dur (`network-dashboard.ts:1764`). Il faut notre build, ou installer `unyt.happ` par l'API admin du conducteur."
  so: "La [recette de répétition](https://github.com/unytco/unyt-harvester-example) monte un réseau privé en local."
  kind: gotcha
- title: Les règles expirent
  body: "Un réseau dont les définitions sont périmées refuse toute dépense ; l'outil écrit des fenêtres de 90 jours au plus."
  so: "Prévoir le renouvellement dès le banc d'essai."
  kind: gotcha
- title: Aucun pont supporté vers HoloFuel
  body: "La [documentation](https://unyt.co/docs) présente les ponts entre réseaux, mais le code publié les retire de cette version : les fonctions ne vérifient pas l'appelant. Ce qui reste traverse à 1:1, sans atomicité, par un agent de confiance."
  so: "Aujourd'hui : accepter HoloFuel tel quel, ou un agent de change présent des deux côtés (deux paiements)."
  kind: risk
```

### Ce que hREA apporte à l'interopérabilité

hREA décrit et réconcilie ; Unyt garde les soldes et règle.

| Besoin | Valueflows / hREA |
|---|---|
| Nommer l'unité de chaque réseau | `ResourceSpecification` (`mediumOfExchange`) et `Unit`, avec le hash du DNA |
| Publier une offre et un taux | `Proposal` avec deux `Intent` réciproques |
| Échange entre réseaux | `Agreement`, événements liés par `realizationOf` et `reciprocalRealizationOf` |
| Dû, pas encore payé | `Commitment` ou `Claim`, fermé par `settles` |
| Preuve de paiement | `EconomicEvent` qui porte le hash de l'action Unyt (convention à définir) |

```mermaid
%% caption: hREA comme couche commune entre deux réseaux, le règlement reste dans chacun
flowchart TB
  H[hREA : Agreement et EconomicEvent] --- A[Notre réseau Unyt : unité Sensorica]
  H --- B[HoloFuel Network]
  X[Agent de change, membre des deux] --> A
  X --> B
```

Une limite : hREA admet tout agent et n'exige pas que l'auteur d'un événement soit le fournisseur.
Un événement reste une déclaration tant que l'autre partie ou un reçu Unyt ne le confirme pas.

## Les cinq questions à Unyt, répondues par le code {wide}

Cinq questions à poser à l'équipe Unyt, avec ce que le code permet déjà de répondre. Lu dans [unytco/unyt-app](https://github.com/unytco/unyt-app) au commit `01880b0` ; rien n'a été exécuté.

| Question | Réponse courte | Ce que dit le code | Reste à demander à Unyt |
|---|---|---|---|
| 1. Un agent non humain ? | **Oui sur notre réseau**, pas sur HoloFuel | Un compte est une clé d'agent. L'entrée dépend d'une preuve signée par `joining_server_signer` : la règle est celle de qui signe. HoloFuel exige une pièce d'identité et un visage, qu'une NDO n'a pas. | Un réseau à nous peut-il admettre des agents logiciels sans toucher à votre licence ? |
| 2. Plusieurs identités sur un nœud ? | **Oui avec notre conducteur** | Holochain permet une clé et une installation par agent. L'application Unyt est faite pour un compte. Le coût de centaines de cellules n'est pas mesuré : c'est le vrai risque. | Combien d'agents par conducteur avez-vous essayés ? |
| 3. Exécution sans humain ? | **Oui** | `execute_rave` est un appel signé par l'agent, sans approbation. `AuthorizedExecutor(clé)` ou `Any`. Aucun planificateur intégré, et je n'ai trouvé aucune signature à plusieurs. | Une délégation ou une clé de groupe est-elle prévue ? |
| 4. Accords en cascade ? | **Pas automatique** | Une exécution répartit vers plusieurs clés. Chaque bénéficiaire doit encaisser (`create_collect_from_rave`) puis lancer son propre accord. Entre deux réseaux : pont retiré de cette version. | Un accord peut-il en déclencher un autre dans une version à venir ? |
| 5. Appel direct depuis Nondominium ? | **Oui dans la même hApp**, pas à distance | Seuls `recv_remote_signal` et `notary_check_closing_summary` s'appellent à distance. Il faut le DNA Unyt comme rôle de notre hApp, ou un service qui passe par l'API. Nondominium peut garder le hash du RAVE, sans pouvoir le valider seul. | Quelle voie recommandez-vous, et l'API des zomes est-elle stable ? |

La cascade A vers X vers Y vers Z, avec une clé par NDO (forme D) :

```mermaid
%% caption: Chaque étage de la cascade est un encaissement puis une exécution, par le service qui tient la clé
flowchart TB
  A[Groupe A exécute son accord] -->|allocation| X1[NDO X encaisse]
  X1 --> X2[NDO X exécute son accord]
  X2 -->|allocation| Y1[NDO Y encaisse]
  Y1 --> Y2[NDO Y exécute son accord]
  Y2 -->|allocation| Z[NDO Z encaisse]
```

Deux nuances : les cinq façons d'entrer dans un réseau vivent dans le service d'adhésion, le DNA ne vérifie qu'une signature ; et un paiement reçu ne déclenche rien de lui-même.

## Alliances, méta-alliances et portée de HoloFuel {wide}

Une **Unyt Alliance** est un déploiement : un réseau Holochain à part (le même DNA avec d'autres propriétés), avec ses unités, ses règles, ses accords, ses membres et sa gouvernance.
La [documentation](https://unyt.co/docs) le dit ainsi : « Unyt is a template you customize ».
Dans le code, le DNA s'appelle d'ailleurs `alliance`.

```mermaid
%% caption: Une alliance est un réseau fermé sur lui-même ; les unités et les voies vivent à l'intérieur
flowchart TB
  P[Progéniteur : définit unités et règles] --> A[Alliance : un DHT]
  A --> U[Unités de compte]
  A --> L[Voies, lanes : agents spéciaux et accords datés]
  A --> M[Membres admis par le signataire]
```

| Question | Réponse |
|---|---|
| Utiliser HoloFuel dans notre alliance ? | **Non.** Les soldes de HoloFuel vivent dans le DHT du HoloFuel Network. Nous pouvons créer une unité, pas importer celle-là. Ses [conditions](https://netzero.zone/platform-terms.html) la décrivent comme un crédit utilisable « within the System ». |
| Faire des méta-alliances ? | **Pas comme objet du protocole** : je n'en ai trouvé aucun. La [documentation](https://unyt.co/docs) décrit un réseau partagé où plusieurs projets raccordent leurs unités, avec des tables de conversion, par un agent de pont. Le code publié retire ce pont de cette version. |
| Et sans pont ? | Dans une seule alliance, plusieurs unités et plusieurs voies permettent à des sous-communautés de coexister. Entre alliances, un agent présent des deux côtés fait deux paiements séparés. |
| HoloFuel est-elle universelle ? | **Non.** C'est la monnaie d'une alliance parmi d'autres, faite pour payer des services (l'hébergement d'abord). Net Zero écrit qu'elle n'a pas de marché établi et que personne n'est tenu de l'accepter. Unyt, lui, est générique. |

Conséquence pour les NDOs : deux formes possibles, une alliance par réseau Sensorica avec une unité et des voies par projet, ou une alliance par OVN reliée plus tard.
La première ne dépend que de ce qui est publié (rien n'a été essayé) ; la seconde attend le retour du pont.

## La tranche proposée

| Étape | Contenu | Fini quand |
|---|---|---|
| 0 | Corriger f1, f2, f3 et le build de la PR #229 | CI verte |
| 1 | Banc d'essai : réseau Unyt à nous, DNA en rôle, agreement répartiteur en Rhai | Deux agents, un paiement, les parts exactes, et l'argent repris si personne n'exécute |
| 2 | Entrée `SettlementBinding` ; `BenefitReceipt` qui cite le RAVE | Sweettest à deux agents |
| 3 | UI : remplacer « treasury » par l'agreement dans le panneau de Tibi | Prototype dans le design system |
| 4 | Réserve (forme C ou D) | Après usage réel du répartiteur |

La v0.1 ne dépend d'aucune de ces étapes : elle peut sortir avec la couture en place.
La reprise des fonds (étape 1) repose sur `create_reclaim_balance`, que je n'ai pas encore lu : c'est la première chose à prouver.

## À trancher {wide}

```board-decisions
- q: Quand brancher Unyt ?
  context: "La v0.1 est retenue pour la licence, la Layer 0 et les agents. Le 17 novembre, un placeholder suffisait pour la 0.1."
  options:
    - pick: Banc d'essai maintenant, hors du chemin de la v0.1
      effect: "Les étapes 1 et 2 sont montées dans une branche à part ; la v0.1 sort sans attendre."
    - pick: Dans la v0.1
      effect: "La v0.1 attend le règlement, la licence du DNA Unyt et un réseau de test stable."
    - pick: Après la v0.1
      effect: "Rien ne bouge avant ; les inconnues restent entières."
  lean: 0
  lean_why: "Les inconnues sont techniques et juridiques, un banc d'essai les lève sans rien bloquer."
- q: Quelle forme prend le premier wallet de NDO ?
  context: "Voir le tableau des quatre formes."
  options:
    - pick: A, un répartiteur sans trésorerie
      effect: "Chaque paiement est réparti à l'entrée ; aucune réserve pour l'instant."
    - pick: B, le wallet du steward
      effect: "Le plus court, et il faut récrire REQ-OVN-PROTO-08."
    - pick: C, des fonds verrouillés avec un gabarit sans retrait libre
      effect: "Réserve possible ; il faut concevoir la relève de l'exécuteur avant le premier euro."
    - pick: D, une clé par NDO sur un nœud
      effect: "Une adresse par NDO ; quelqu'un garde les clés."
  lean: 0
  lean_why: "C'est la seule qui respecte « aucun individu ne possède les fonds » sans rien à concevoir en plus."
- q: Qui exécute le répartiteur ?
  context: "Avec un exécuteur nommé, une seule personne peut retarder les paiements. Unyt permet aussi « n'importe qui » quand rien n'est verrouillé."
  options:
    - pick: N'importe quel agent
      effect: "Aucun goulot ; l'agreement doit geler tout ce qui décide du partage."
    - pick: Le steward légal de la NDO
      effect: "Responsabilité claire ; les paiements attendent cette personne."
  lean: 1
  lean_why: "Le steward dépose le classement des dépendances : avec n'importe qui comme exécuteur, il faudrait un oracle dès le banc d'essai."
- q: Comment Nondominium parle à Unyt ?
  context: "D'une app à une autre, presque aucune fonction d'Unyt n'est appelable."
  options:
    - pick: Le DNA Unyt comme rôle du happ Nondominium
      effect: "Une seule clé, une seule UI, mais le DNA exact du réseau est livré avec nous."
    - pick: Deux apps, liées par le hash du RAVE
      effect: "Rien à embarquer ; l'utilisateur paie dans Unyt et rapporte la preuve à la main."
  lean: 0
  lean_why: "Pour le banc d'essai c'est le seul chemin automatique ; le choix pour la production attend la réponse sur la licence."
- q: Quel réseau Unyt pour le banc d'essai ?
  context: "Un réseau Unyt a un progéniteur qui fixe la définition globale et signe les adhésions."
  options:
    - pick: Un réseau de test à nous, sur la flotte Sensorica
      effect: "Nous fixons le taux et les unités ; il faut un progéniteur et un bootstrap."
    - pick: Un réseau existant
      effect: "Moins à opérer ; les règles sont celles d'un autre."
  lean: 0
  lean_why: "Un banc d'essai se casse et se recommence."
- q: Que fait-on de la licence FSL d'Unyt ?
  context: "FSL interdit l'usage concurrent. Nondominium n'est pas un produit commercial, mais il règle des paiements avec leur DNA."
  options:
    - pick: Poser la question à l'équipe Unyt dès maintenant
      effect: "La question part à l'équipe Unyt ; le banc d'essai avance en parallèle, rien n'est publié avant la réponse."
    - pick: Avancer sans demander
      effect: "Plus vite, avec un risque au moment de distribuer le happ."
    - pick: N'utiliser que rave_engine (MIT) dans nos propres zomes
      effect: "Aucune question de licence, mais nous n'avons ni leur monnaie ni leur grand livre."
  lean: 0
  lean_why: "La question coûte un message et décide de la topologie de production."
- q: Quel lien avec HoloFuel pour la première tranche ?
  context: "Aucun pont supporté aujourd'hui ; la licence de Net Zero est provisoire."
  options:
    - pick: Aucun, notre réseau d'abord, et HoloFuel accepté tel quel pour des services
      effect: "Le banc d'essai ne dépend d'aucun tiers ; les deux monnaies restent séparées."
    - pick: Un agent de change entre les deux
      effect: "Il passe le KYC, détient du HoloFuel ; statut légal à vérifier avec Net Zero."
    - pick: Attendre le retour du pont entre réseaux
      effect: "Aucune date annoncée."
  lean: 0
  lean_why: "Le pont n'est pas supporté, et hREA permet déjà de tenir le compte des deux côtés."
- q: Une alliance partagée ou une alliance par OVN ?
  context: "Le pont entre alliances est retiré de la version publiée."
  options:
    - pick: Une seule alliance, avec des voies par projet
      effect: "Les NDOs se paient entre elles dès maintenant ; les règles de base sont communes."
    - pick: Une alliance par OVN
      effect: "Souveraineté complète, mais aucun échange supporté entre elles pour l'instant."
  lean: 0
  lean_why: "La cascade entre NDOs exige qu'elles soient dans le même réseau."
```
