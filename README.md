# YouTube Adsblocker Lab — v0.1.3

Extension expérimentale Chrome / Edge, Manifest V3, sans dépendance ni serveur.

## Installation
Télécharger le ZIP de main, extraire, ouvrir chrome://extensions (ou edge://extensions), activer le mode développeur, puis Charger l'extension non empaquetée en sélectionnant la racine contenant manifest.json. Recharger YouTube. Désactiver les autres bloqueurs pour un test isolé.

## Méthodes indépendantes
- Observation seule par défaut : journal réseau et transitions DOM, aucune action de blocage.
- Détecteurs DOM et réseau activables séparément. Le réseau utilise un bail de 12 secondes renouvelable après des signaux forts ; il peut être décalé par rapport à l'affichage réel.
- Actions lecteur : clic sur bouton Ignorer visible, sourdine, vitesse ×16, saut en fin (risqué). Pour tester isolément, choisir un détecteur et une action.
- Blocage DNR des traceurs : adview, adinteraction, activeview, activeview_ext. Ce n'est pas nécessairement un blocage de la publicité.
- Blocage DNR du flux : association explicite el=adunit (ou pltype=adhost), cpn et host_cpn distincts ; règle de session limitée à l'onglet et à ce CPN, sans bloquer googlevideo.com globalement. Maximum 16 règles par onglet. Si un CPN est ensuite identifié comme hôte, sa règle est retirée. Désactiver cette méthode pour supprimer ses règles. Une requête déjà partie n'est pas bloquée rétroactivement.

## Protocole
1. Observer une publicité complète avec toutes les actions désactivées. Exporter le JSON.
2. Tester DOM + Ignorer, puis DOM + sourdine, puis DOM + accélération, séparément.
3. Désactiver DOM et activer réseau ; tester une action à la fois. Attention au bail de 12 secondes et aux faux positifs.
4. Tester traceurs et flux CPN séparément, sans action lecteur. En cas de blocage de lecture, désactiver la méthode puis recharger.
5. Exporter le JSON après chaque scénario. Les événements blocked sont disponibles en mode extension non empaquetée via onRuleMatchedDebug.

Journal de 1000 événements maximum, en mémoire de session (pas de corps de requête, cookie, URL complète, titre ou identifiant de vidéo). CPN pseudonymisés dans l'export, originaux conservés localement en mémoire de session pour la corrélation. Aucune transmission externe. Les alias sont propres à chaque onglet/navigation. Le journal peut être vidé via le popup. La détection DOM utilise un sondage toutes les 400 ms.

## Tests
node tests/core.test.mjs
Les tests unitaires couvrent la classification, la relation CPN/hôte et les règles. Le comportement sur YouTube en conditions réelles doit être testé dans Chrome/Edge. Les endpoints et classes DOM ne sont pas des API publiques stables.

## Références
https://developer.chrome.com/docs/extensions/reference/api/webRequest
https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest

## v0.1.1 — sortie de publicité
Le bouton Ignorer est recherché même après disparition de la classe ad-showing, dans le lecteur uniquement. Sélecteurs alternatifs, vérification de visibilité et libellés français/anglais dans les conteneurs publicitaires. Jusqu’à 8 tentatives espacées d’au moins une seconde par bouton, alternant clic et séquence de souris synthétique. Le saut temporel est suspendu et la vitesse initiale restaurée lorsque la sortie automatique est disponible. Un clic synthétique peut toujours être refusé par YouTube. Les traceurs et le blocage CPN restent inchangés.

## v0.1.2 — sortie directe
Option indépendante désactivée par défaut : lorsque le bouton Ignorer est visible et que le lecteur est en mode publicitaire, tente son API interne skipAd() dans le monde MAIN. Maximum 3 appels espacés de 1,5 s par bouton ; si le clic automatique est aussi activé, attend 1,2 s avant le premier appel. Aucun appel si l'API est absente. Le journal indique le résultat et l'état vidéo avant tentative. La permission scripting est nécessaire. API non documentée et résultat non garanti. Le journal de test montre aussi des videoplayback sans CPN exploitable : blocage CPN laissé expérimental.

## v0.1.3 — publicités enchaînées
Réinitialisation des compteurs lors d'un changement de média publicitaire (source, durée, retour au début), même si ad-showing reste actif. Réaction sur événements média loadedmetadata, emptied, durationchange, playing, seeked, ended ; délai minimal de nouvelle tentative de saut réduit de 1500 à 500 ms. Le sondage de secours reste à 400 ms. Les sauts sont suspendus pendant un seek et lorsqu'un bouton Ignorer est visible avec une méthode de sortie activée. La latence de chargement côté YouTube ne peut pas être supprimée par ces changements. Configuration validée par l'utilisateur en v0.1.2 : saut en fin + clic automatique.
