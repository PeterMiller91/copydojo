# Copy Dojo – Copywriting-Trainer

24-Wochen-Lehrplan, KI-Coach, Wochentests, Erklärvideos, Nutzerkonten mit Admin-Verwaltung.
Läuft auf jedem Plesk-Webspace mit **PHP 7.4 oder neuer** (empfohlen PHP 8.x) – ohne Datenbank, ohne Composer, ohne Build-Schritt.

## Dateien

| Datei | Zweck |
|---|---|
| `index.html`, `app.js`, `data.js`, `video.js` | Die App (Frontend) |
| `api.php` | Backend: Konten, Fortschritt, Nutzerverwaltung, KI-Coach |
| `config.example.php` | Vorlage für die Konfiguration (ohne echte Werte) |
| `.htaccess` | Schutzregeln |

Daten (Konten, Fortschritt) liegen als Dateien in `dojo-data/` **einen Ordner über `httpdocs`** – also nicht im Web erreichbar und von Deployments unberührt.

## Einrichtung in Plesk (einmalig, ca. 10 Minuten)

1. **Git verbinden:** Plesk → *Websites & Domains* → deine Domain → **Git**
   - Repository-URL: `https://github.com/PeterMiller91/copydojo.git`
   - Branch: `main`
   - Bereitstellungsmodus: **Automatisch**, Zielverzeichnis: `/httpdocs`
2. **Konfiguration anlegen:** Plesk → *Dateien* → in den Ordner **über** `httpdocs` wechseln (Domain-Hauptordner)
   - neue Datei `dojo-config.php` anlegen
   - Inhalt von `config.example.php` hineinkopieren und die Werte eintragen:
     - `SESSION_SECRET`: langer Zufallswert (mind. 32 Zeichen)
     - `APP_PASSWORD`: Einladungscode für neue Konten
     - `RESET_CODE`: Wiederherstellungscode für Admins
     - `ANTHROPIC_API_KEY`: Key von console.anthropic.com
3. **PHP prüfen:** *PHP-Einstellungen* → PHP 8.x wählen. Die Erweiterungen `curl` und `mbstring` sind standardmäßig aktiv.
4. **Test:** `https://DEINE-DOMAIN/api.php?r=status` öffnen. Alle Werte sollten `true` sein und `storage` „außerhalb des Webordners“ zeigen.
5. **Admin werden:** App öffnen → *Konto anlegen* mit dem Einladungscode. **Das erste Konto wird automatisch Admin.**
6. **Nutzer hinzufügen:** Als Admin unter *Nutzer* → „Neuen Nutzer anlegen“. Du bekommst ein Übergangspasswort zum Weitergeben; beim ersten Login vergibt die Person ein eigenes. Alternativ registrieren sich Nutzer selbst mit dem Einladungscode.

## Updates einspielen

Code auf GitHub ändern bzw. pushen → in Plesk unter **Git** auf **„Pull updates“** klicken (oder in Plesk den Webhook für automatisches Deployment bei GitHub hinterlegen). Konfiguration und Daten bleiben dabei erhalten.

## Wichtig

- Das Repo ist **öffentlich**: niemals echte Keys oder Codes in Dateien des Repos schreiben – nur in `../dojo-config.php` auf dem Server.
- **Backup:** Ordner `dojo-data` (neben `httpdocs`) regelmäßig sichern, z. B. mit der Plesk-Sicherung.
- Passwort/Name vergessen: auf der Login-Seite „Passwort vergessen?“ mit dem `RESET_CODE`.
- KI-Kosten: Jede Bewertung läuft über deinen Anthropic-Account (Modell und Gründlichkeit in der Konfiguration: `COACH_MODEL`, `COACH_EFFORT`).
