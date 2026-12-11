# Ads Lab Android — POC 0.2.0

Application auxiliaire pour YouTube officiel, sans root ni modification de l'APK YouTube. Aucun accès Internet déclaré. Branche isolée android-poc ; extension Chrome inchangée.

## Installation
Dans Actions, ouvrir le dernier workflow Android POC APK terminé avec succès, télécharger ads-lab-android-poc, extraire app-debug.apk et installer sur Android 8+. APK signé debug, pas de publication Play Store. Autoriser l'installation depuis la source utilisée ; Android peut demander d'autoriser les paramètres restreints de cette application avant d'activer son service d'accessibilité. Les clés de debug des runners peuvent différer d'une compilation à l'autre : une désinstallation (perte des réglages) peut être nécessaire.

## Protocole
1. Activer Ads Lab — YouTube dans Accessibilité. Laisser les méthodes désactivées et observer une publicité.
2. Activer seulement Clic automatique sur Ignorer. Vérifier une puis deux publicités.
3. Activer Diagnostic des commandes média et autoriser l'accès aux notifications pour lister les sessions média. Aucun contenu de notification lu. Examiner la durée, la position et les actions annoncées.
4. Si les données correspondent bien à la publicité et non à la vidéo principale, essayer Saut en fin, puis Accélération ×4 séparément. Ces commandes peuvent être ignorées ou affecter la vidéo principale : arrêter si c'est le cas.
5. Le journal est local, borné à 24 000 caractères, copiable et effaçable. Pas de titres, URL, contenu de notification, texte arbitraire ou capture d'écran conservés.

Le filtre de paquet est com.google.android.youtube, et la fenêtre active est contrôlée avant chaque action. Les labels FR/EN et certains ID hypothétiques sont reconnus. Le clic est borné et réessayé. Les commandes média sont expérimentales et désactivées par défaut. Pas de coupure du volume global, pas de VPN, pas de root, pas de gestes globaux.

## Compilation
JDK 17, Gradle 8.9, Android SDK 35. Depuis android : gradle assembleDebug.
Le workflow exécute aussi 32 tests purs Java, construit et vérifie la signature de l'APK.
Les tests ne simulent pas YouTube : le fonctionnement effectif doit être validé sur appareil.

## Facebook expérimental (0.2.0)
Activer séparément Ads Lab — Facebook dans Accessibilité. Package com.facebook.katana seulement. Commencer par Diagnostic Reels et publicités, puis tester séparément Ignorer les interruptions, Fermer les bandeaux et Balayer les Reels sponsorisés. Le balayage exige une signature Reels, un marqueur publicitaire et aucun indice d'encart ou ambiguïté ; limité à un geste par classification continue. Les fermetures génériques ne sont cherchées que dans un petit conteneur associé à un marqueur publicitaire ou à un ID de bandeau. Labels FR/EN et indices de classe heuristiques non validés sur appareil. Pas de clic sur CTA, pas de swipe aveugle sur tout le fil, pas de patch/root. La session média Facebook est observée en lecture seule. Pas de texte libre, titre, capture, coordonnées ou identifiant utilisateur dans le journal. YouTube reste inchangé.
Sources : https://github.com/AB69D/yt-autoskip ; https://github.com/NikLeberg/AdAid ; https://github.com/ByRafaelSystem/FBadsRemoverPro ; https://github.com/cyberlog101238/ReelCount ; https://developer.android.com/reference/android/accessibilityservice/AccessibilityService
