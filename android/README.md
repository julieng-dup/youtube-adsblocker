# Ads Lab Android — POC 0.1.0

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
Le workflow exécute aussi 14 tests purs Java, construit et vérifie la signature de l'APK.
Les tests ne simulent pas YouTube : le fonctionnement effectif doit être validé sur appareil.
