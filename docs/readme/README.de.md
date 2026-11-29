# Loupe: kostenloser Krypto-Wallet-Tracker mit Scam-Token-Check und Freigaben-Prüfung

<div align="center">

[English](../../README.md) · [Español](README.es.md) · [Français](README.fr.md) · **Deutsch** · [Português](README.pt.md) · [Русский](README.ru.md) · [Türkçe](README.tr.md) · [العربية](README.ar.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [فارسی](README.fa.md)

</div>

<p align="center"><img src="../images/loupe-hero.png" alt="Loupe: Dashboard: alles auf einen Blick" width="900"></p>

> Sieh, was wirklich in einer Krypto-Wallet steckt, und erkenne Scam-Token und riskante Freigaben, bevor sie dich Geld kosten. Nur lesend: keine Seed-Phrase, kein Konto.

**Loupe** ist eine kostenlose, private Desktop-App für Windows, mit der du jede öffentliche Krypto-Wallet beobachten kannst (Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain und Solana). Sie zeigt, was eine Wallet enthält, warnt vor Scam-Token (Honeypots, gefälschte Token, kaum Liquidität), listet Token-Freigaben auf, mit denen ein Betrüger eine Wallet leeren könnte, und prüft eine Adresse in einer öffentlichen Datenbank gemeldeter Betrugsfälle, bevor du Geld sendest. Loupe ist ein **rein lesender Wallet-Tracker**: Du fügst nur eine öffentliche Adresse ein, es gibt also keine Seed-Phrase, keinen privaten Schlüssel und keinen „Wallet verbinden“-Button.

## Warum Loupe

- **Nur lesend und privat.** Keine Seed-Phrase, kein privater Schlüssel, kein Konto. Deine Wallet-Liste bleibt auf deinem Computer.
- **Eingebauter Betrugsschutz.** Token-Check, Freigaben-Check (Allowances) und Prüfung von Betrugsadressen, verständlich erklärt.
- **Gemacht zum Beobachten.** Folge Walen, Freunden, eigenen Wallets oder verdächtigen Adressen und erhalte Desktop-Hinweise bei Änderungen.
- **Kostenlos, ohne Werbung, in 10 Sprachen.** Die App aktualisiert sich über ihren eigenen Server.

## Funktionen

- Beobachte jede Wallet auf Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain und Solana: Gesamtwert, jeder Token und sein Anteil am Portfolio.
- Betrugs- und Risiko-Check für jeden Token: Honeypots, nicht verkaufbare Token, hohe Steuern, sehr geringe Liquidität, brandneue Pools, gefährliche Vertragsrechte.
- **Freigaben-Check:** Sieh, welche Apps die Token einer Wallet ausgeben dürfen, riskante und unbegrenzte zuerst, mit Direktlink zu Revoke.cash.
- **Adressprüfung vor dem Senden:** fragt eine öffentliche Datenbank gemeldeter Betrugsadressen ab (Phishing, Diebstahl, Honeypots, Mixer, Sanktionen).
- **Token-Checker:** Füge die Adresse eines Token-Vertrags ein und erhalte vor dem Kauf einen Sicherheitsbericht.
- Aktivitätsfeed und Desktop-Hinweise bei Käufen, Verkäufen, großen Bewegungen und neuen riskanten Token, mit Tray-Symbol für die Überwachung im Hintergrund.
- **Privatsphäre-Modus:** Alle Beträge mit einem Klick unscharf machen (Strg+Umschalt+H), z. B. fürs Teilen des Bildschirms.
- **App-Sperre:** optionale PIN, automatische Sperre bei Inaktivität und Button „Jetzt sperren“.
- Wallet-Listen aus CSV oder Text importieren, Liste oder Bestände als CSV exportieren und Backups speichern oder wiederherstellen.
- Dunkles und helles Design, Rechts-nach-links-Schrift und 10 Sprachen: English, Español, Français, Deutsch, Português, Русский, Türkçe, العربية, 简体中文, 日本語.
- Updates direkt in der App von unserem eigenen Server, per digitaler Signatur geprüft.

## Rundgang mit Screenshots

Alle Bildschirme der App mit nummerierten Markierungen. Die Screenshots zeigen erfundene Beispiel-Wallets und -Guthaben aus der Vorschauversion.

### 1. In Sekunden starten

![In Sekunden starten - Loupe](../images/loupe-empty-watchlist-example-wallets.png)

1. Eine Wallet-Adresse hinzufügen
2. Zwei Beispiel-Wallets laden, um Loupe in Aktion zu sehen
3. Eine ganze Liste auf einmal importieren

### 2. Dashboard: alles auf einen Blick

![Dashboard: alles auf einen Blick - Loupe](../images/loupe-crypto-portfolio-dashboard.png)

1. Gesamtwert aller beobachteten Wallets
2. Veränderung in den letzten 7 Tagen
3. Wie viele riskante Token gefunden wurden
4. Zeitraum des Diagramms wechseln
5. Deine größten Bestände über alle Wallets
6. Neueste Käufe, Verkäufe und neue Risiken
7. Privatsphäre-Button: alle Beträge unscharf
8. Menü: Dashboard, Beobachtungsliste, Aktivität, Token-Checker

### 3. Beobachtungsliste: alle deine Wallets

![Beobachtungsliste: alle deine Wallets - Loupe](../images/loupe-wallet-watchlist.png)

1. Liste als CSV-Datei exportieren
2. Eine Adressliste importieren
3. Alle Wallets jetzt aktualisieren
4. Neue Adresse hinzufügen
5. Wallet-Karte: für Details anklicken
6. Anzahl riskanter Token in dieser Wallet

### 4. Wallet hinzufügen

![Wallet hinzufügen - Loupe](../images/loupe-add-wallet-address.png)

1. Öffentliche Adresse einfügen (Ethereum-Typ 0x… oder Solana)
2. Einen Namen vergeben (optional)
3. Beobachten starten: keine Verbindung, keine Signatur

### 5. Viele Wallets auf einmal importieren

![Viele Wallets auf einmal importieren - Loupe](../images/loupe-import-wallet-addresses-csv.png)

1. Eine Adresse pro Zeile einfügen, Name optional
2. Oder eine CSV- bzw. Textdatei wählen
3. Zeigt, wie viele gültige Adressen gefunden wurden
4. Alle mit einem Klick hinzufügen

### 6. Wallet-Details: was wirklich drinsteckt

![Wallet-Details: was wirklich drinsteckt - Loupe](../images/loupe-wallet-holdings-scam-token-warnings.png)

1. Zurück zur Liste
2. Gesamtwert der Wallet
3. Anzahl riskanter Token
4. Bestände als CSV exportieren
5. Sicherheitsurteil je Token (Unauffällig, Vorsicht, Gefahr)
6. Liquidität: wie viel Geld den Token in den Pools stützt

### 7. Freigaben: wer die Token dieser Wallet ausgeben darf

![Freigaben: wer die Token dieser Wallet ausgeben darf - Loupe](../images/loupe-token-approvals-checker-revoke.png)

1. Netzwerk wählen
2. Freigaben prüfen
3. Riskante Freigaben stehen zuerst
4. Verständlicher Grund, warum es riskant wirkt
5. Unauffällige Freigaben bleiben eingeklappt
6. Revoke.cash öffnen, um eine Freigabe mit der eigenen Wallet zu entfernen
7. Was Freigaben sind, in einem Satz

### 8. Token-Checker: ist dieser Token ein Scam?

![Token-Checker: ist dieser Token ein Scam? - Loupe](../images/loupe-token-safety-checker-honeypot.png)

1. Netzwerk wählen
2. Adresse des Token-Vertrags einfügen
3. Prüfung starten
4. Zum Adress-Checker wechseln
5. Steuern und Kernfakten (99 % Verkaufssteuer heißt: kaum verkaufbar)
6. Ergebnisse in verständlicher Sprache

### 9. Adress-Checker: ist es sicher, dorthin Geld zu senden?

![Adress-Checker: ist es sicher, dorthin Geld zu senden? - Loupe](../images/loupe-scam-address-checker.png)

1. Reiter „Adresse“ öffnen
2. Adresse einfügen, an die du Geld senden willst
3. Prüfung starten
4. Das Urteil einer öffentlichen Betrugsdatenbank
5. Warum sie gemeldet wurde

### 10. Aktivität: was sich geändert hat

![Aktivität: was sich geändert hat - Loupe](../images/loupe-wallet-activity-feed.png)

1. Filter: alle, Käufe, Verkäufe oder Risiken
2. Eine Wallet oder alle anzeigen
3. Ein neuer riskanter Token ist aufgetaucht
4. Geschätzt aus Saldoänderungen zwischen Aktualisierungen

### 11. Einstellungen: Sprache, Daten und Hinweise

![Einstellungen: Sprache, Daten und Hinweise - Loupe](../images/loupe-settings-alerts-data-sources.png)

1. Sprache (10 verfügbar)
2. Dunkles oder helles Design
3. Verbindung zu den Datenservern testen
4. Wie oft Wallets im Hintergrund neu gelesen werden
5. Desktop-Benachrichtigungen
6. Im Tray weiterlaufen, damit Hinweise funktionieren

### 12. Sperre, Backup und Updates

![Sperre, Backup und Updates - Loupe](../images/loupe-app-lock-backup-updates.png)

1. App nach Inaktivität automatisch sperren
2. Sperre entfernen
3. Backup-Datei speichern
4. Aus Backup-Datei wiederherstellen
5. Jetzt nach Updates suchen
6. Automatisch nach Updates suchen

### 13. PIN-Sperre

![PIN-Sperre - Loupe](../images/loupe-pin-lock-screen.png)

1. PIN eingeben
2. Entsperren

### 14. Privatsphäre-Modus: Guthaben ausblenden

![Privatsphäre-Modus: Guthaben ausblenden - Loupe](../images/loupe-privacy-mode-hide-balances.png)

1. Beträge aus- oder einblenden (Strg+Umschalt+H)
2. Beträge sind unscharf
3. Jetzt sperren (wenn eine PIN gesetzt ist)
4. Auch die Bestände sind unscharf

### 15. Updates direkt in der App

![Updates direkt in der App - Loupe](../images/loupe-in-app-update-bar.png)

1. Neue Version installieren (per Signatur geprüft)
2. Später

### 16. 10 Sprachen, Rechts-nach-links-Schrift, helles und dunkles Design

Arabisch (rechts nach links), Japanisch, Deutsch und das helle Design. Ebenfalls verfügbar: English, Español, Français, Português, Русский, Türkçe und 简体中文.

<p align="center"><img src="../images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="../images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="../images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="../images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## Download und Installation

1. Öffne das [neueste Release](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest) und lade das Windows-Installationsprogramm herunter (die Datei auf `-setup.exe`).
2. Führe sie aus. Da die App neu und noch nicht von einem Herausgeber signiert ist, kann Windows „Der Computer wurde durch Windows geschützt“ anzeigen: Wähle **Weitere Informationen** und dann **Trotzdem ausführen**.
3. Öffne Loupe, klicke **Adresse hinzufügen** (oder **Mit Beispiel-Wallets ausprobieren**) und füge eine öffentliche Adresse ein.
4. Neue Versionen kommen in der App an: Oben erscheint eine Leiste, klicke **Jetzt aktualisieren**.

Windows ist die offiziell gebaute Version. macOS und Linux lassen sich aus dem Quellcode bauen (siehe unten).

## Datenschutz und Sicherheit

- Loupe hat kein Konto, keine Werbung und kein Tracking.
- Es fragt nie nach Seed-Phrase oder privatem Schlüssel und kann kein Geld bewegen.
- Die verfolgten Adressen gehen nur an die öffentlichen Datendienste, die zum Lesen nötig sind (Loupe-Server, Blockscout, DexScreener, GoPlus, RugCheck und Solana-RPC). Der Loupe-Server führt kein Protokoll der Adressen.
- Wallet-Liste, Einstellungen und PIN (verschleiert gespeichert) bleiben auf deinem Computer. API-Schlüssel sind nie in Backups enthalten.
- Updates kommen von unserem eigenen Server und werden nur installiert, wenn die digitale Signatur stimmt.

## Häufige Fragen

### Was ist Loupe?

Loupe ist ein kostenloser, rein lesender Krypto-Wallet-Tracker und Scam-Checker für Windows. Du fügst öffentliche Adressen ein und siehst Guthaben, riskante Token, Token-Freigaben und Aktivität. Deine Seed-Phrase wird nie gebraucht.

### Wie prüfe ich, ob ein Krypto-Token ein Scam ist?

Öffne den **Token-Checker**, wähle das Netzwerk, füge die Adresse des Token-Vertrags ein und klicke **Prüfen**. Loupe sucht nach Honeypots, sehr hohen Kauf- oder Verkaufssteuern, winziger Liquidität, brandneuen Pools, versteckten Besitzern und weiteren Warnzeichen und erklärt jedes Ergebnis verständlich.

### Wie sehe ich, welche Apps meine Token ausgeben dürfen (Token-Freigaben)?

Öffne die Wallet in deiner Beobachtungsliste und nutze die Karte **Freigaben**. Loupe listet die Apps, die Token bewegen dürfen, riskante und unbegrenzte zuerst. Zum Entfernen nutze den Revoke.cash-Link mit deiner eigenen Wallet, denn Loupe kann nur lesen.

### Wie prüfe ich, ob eine Adresse sicher ist, bevor ich Krypto sende?

Öffne den **Token-Checker**, wechsle zum Reiter **Adresse**, füge die Adresse ein und klicke **Adresse prüfen**. Loupe fragt eine öffentliche Datenbank gemeldeter Betrugsadressen ab. Nicht gelistet zu sein beweist nicht, dass eine Adresse sicher ist.

### Kann ich eine Wallet beobachten, ohne sie zu verbinden oder die Seed-Phrase zu teilen?

Ja. Loupe ist ein reines Beobachtungswerkzeug: Es braucht nur die öffentliche Adresse, die jeder in einem Block-Explorer nachschlagen kann.

### Welche Netzwerke werden unterstützt?

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain und Solana. Sie stützen sich auf kostenlose öffentliche Dienste, daher kann ein Netzwerk zeitweise langsam oder nicht erreichbar sein. Dann zeigt Loupe „Einige Daten konnten nicht geladen werden“ statt einer falschen Summe.

### Ist Loupe kostenlos? Gibt es Werbung?

Es ist kostenlos und ohne Werbung. Der Quellcode ist in diesem Repository öffentlich.

### Ist es sicher, meine Wallet-Adresse in die App einzufügen?

Wallet-Adressen sind auf Blockchains öffentlich. Loupe sendet sie nur an die genannten Datendienste, um Guthaben zu lesen, und der Loupe-Server führt kein Protokoll. Wenn dir Privatsphäre sehr wichtig ist, nutze ein VPN.

## Unterstützte Netzwerke

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain, Solana.

## Wichtiger Hinweis

Sicherheitsergebnisse stammen aus automatischen Prüfungen und öffentlichen Datenbanken (GoPlus, DexScreener, RugCheck, Blockscout). Sie können falsch oder verspätet sein und sind keine Finanzberatung. Recherchiere immer selbst.

## Aus dem Quellcode starten

Du brauchst [Node.js](https://nodejs.org) 20 oder neuer, [Rust](https://www.rust-lang.org/tools/install) und eine C++-Toolchain (unter Windows: Visual Studio Build Tools).

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

Mehr: [docs/UPDATES.md](../UPDATES.md) erklärt Releases und Updates vom eigenen Server, [docs/SERVER.md](../SERVER.md) den optionalen lesenden Datenserver.
