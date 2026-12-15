<?php
// Copy Dojo – Konfiguration
// 1. Diese Datei kopieren nach:  ../dojo-config.php  (EINEN Ordner über httpdocs, empfohlen)
//    oder nach:                   config.php         (im Webordner, wird von Git ignoriert)
// 2. Werte eintragen. Diese Datei selbst NICHT mit echten Werten befüllen – sie liegt im öffentlichen Repo.
return [
    // Pflicht: langer Zufallswert, signiert die Anmeldungen. Nie ändern, sonst werden alle abgemeldet.
    // Erzeugen z. B. mit: php -r "echo bin2hex(random_bytes(32));"
    'SESSION_SECRET' => '',

    // Einladungscode: wird beim Anlegen eines Kontos abgefragt. Leer = jeder darf ein Konto anlegen.
    'APP_PASSWORD' => '',

    // Wiederherstellungscode für Admins (Passwort/Name vergessen). Nur du kennst ihn.
    'RESET_CODE' => '',

    // Anthropic-API-Key für den KI-Coach (console.anthropic.com → API Keys).
    'ANTHROPIC_API_KEY' => '',

    // Optional:
    'COACH_MODEL' => 'claude-opus-5-5', // Modell für Bewertungen
    'COACH_EFFORT' => 'low',            // low | medium | high – höher = gründlicher, langsamer, teurer
    'DATA_DIR' => '',                   // leer = automatisch ../dojo-data (außerhalb des Webordners)
    'RATE_LIMIT' => 60,                 // max. Anfragen pro Minute und IP
];
