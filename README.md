# Loupe: free crypto wallet tracker with scam token and approval checker

<div align="center">

**English** · [Español](docs/readme/README.es.md) · [Français](docs/readme/README.fr.md) · [Deutsch](docs/readme/README.de.md) · [Português](docs/readme/README.pt.md) · [Русский](docs/readme/README.ru.md) · [Türkçe](docs/readme/README.tr.md) · [العربية](docs/readme/README.ar.md) · [简体中文](docs/readme/README.zh.md) · [日本語](docs/readme/README.ja.md) · [فارسی](docs/readme/README.fa.md)

</div>

<p align="center"><img src="docs/images/loupe-hero.png" alt="Loupe: Dashboard: everything at a glance" width="900"></p>

> See what is really in any crypto wallet, and spot scam tokens and risky approvals before they cost you money. Read-only: no seed phrase, no account.

**Loupe** is a free, private desktop app for Windows that lets you watch any public crypto wallet (Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain and Solana). It shows what a wallet holds, warns you about scam tokens (honeypots, fake tokens, almost no liquidity), lists the token approvals that could let a scammer drain a wallet, and checks an address against a public database of reported scams before you send money. It is a **read-only, watch-only wallet tracker**: you only paste a public address, so there is no seed phrase, no private key and no "connect wallet" button. Think of it as a free wallet tracker, scam token scanner and token approval checker in one desktop app, with no sign-up.

## Why Loupe

- **Read-only and private.** No seed phrase, no private key, no account. Your list of wallets stays on your own computer.
- **Built-in scam protection.** Token safety checks, token approval (allowance) checks and a scam address check, explained in plain language.
- **Made for watching wallets.** Follow whales, friends, your own wallets or suspicious addresses, and get desktop alerts when something changes.
- **Free, no ads, 10 languages.** The app updates itself from its own server.

## Features

- Watch any wallet on Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain and Solana: total value, every token and its share of the portfolio.
- Token scam and risk check for every holding: honeypots, unsellable tokens, high taxes, very low liquidity, brand-new pools, dangerous contract powers.
- **Token approvals check:** see which apps can spend a wallet's tokens, with risky and unlimited approvals first and a one-click link to Revoke.cash.
- **Address check before you send money:** asks a public database of reported scam addresses (phishing, theft, honeypots, mixers, sanctions).
- **Token checker:** paste any token contract address and get a safety report before you buy.
- Activity feed and desktop alerts for buys, sells, big moves and new risky tokens, with a tray icon so it keeps watching in the background.
- **Privacy mode:** blur every amount with one click (Ctrl+Shift+H) for screen sharing.
- **App lock:** optional PIN, automatic lock after inactivity and a Lock now button.
- Import wallet lists from CSV or text, export your list or any wallet's holdings to CSV, and save or restore a backup file.
- Dark and light themes, right-to-left support, and 10 languages: English, Español, Français, Deutsch, Português, Русский, Türkçe, العربية, 简体中文, 日本語.
- Updates inside the app from our own update server, checked with a digital signature.

## Screenshot tour

Every screen of the app, with numbered markers. The screenshots use made-up sample wallets and balances, taken in the preview version of the app.

### 1. Start in seconds

![Start in seconds - Loupe](docs/images/loupe-empty-watchlist-example-wallets.png)

1. Add one wallet address
2. Load two example wallets to see Loupe working
3. Import a whole list at once

### 2. Dashboard: everything at a glance

![Dashboard: everything at a glance - Loupe](docs/images/loupe-crypto-portfolio-dashboard.png)

1. Total value of all the wallets you follow
2. Change over the last 7 days
3. How many risky tokens were found
4. Switch the time range of the chart
5. Your biggest holdings across all wallets
6. Latest buys, sells and new risks
7. Privacy button: blur all amounts
8. Menu: Dashboard, Watchlist, Activity, Token Checker

### 3. Watchlist: all your wallets

![Watchlist: all your wallets - Loupe](docs/images/loupe-wallet-watchlist.png)

1. Export the list to a CSV file
2. Import a list of addresses
3. Refresh every wallet now
4. Add a new wallet address
5. A wallet card: click it for details
6. Number of risky tokens in that wallet

### 4. Add a wallet

![Add a wallet - Loupe](docs/images/loupe-add-wallet-address.png)

1. Paste a public address (Ethereum-style 0x… or Solana)
2. Give it a name (optional)
3. Start tracking: no connection or signature needed

### 5. Import many wallets at once

![Import many wallets at once - Loupe](docs/images/loupe-import-wallet-addresses-csv.png)

1. Paste one address per line, with an optional name
2. Or choose a CSV or text file
3. Shows how many valid addresses were found
4. Add them all with one click

### 6. Wallet details: what it really holds

![Wallet details: what it really holds - Loupe](docs/images/loupe-wallet-holdings-scam-token-warnings.png)

1. Back to the list
2. Total value of the wallet
3. Number of risky tokens
4. Export the holdings to CSV
5. Safety verdict for every token (Looks OK, Caution, Danger)
6. Liquidity: how much money backs the token in trading pools

### 7. Token approvals: who can spend this wallet's tokens

![Token approvals: who can spend this wallet's tokens - Loupe](docs/images/loupe-token-approvals-checker-revoke.png)

1. Choose the network
2. Check approvals
3. Risky approvals are listed first
4. A plain-language reason why it looks risky
5. Approvals that look normal stay folded
6. Open Revoke.cash to remove an approval with your own wallet
7. What approvals are, in one sentence

### 8. Token checker: is this token a scam?

![Token checker: is this token a scam? - Loupe](docs/images/loupe-token-safety-checker-honeypot.png)

1. Pick the network
2. Paste the token contract address
3. Run the check
4. Switch to the address checker
5. Taxes and key facts (a 99% sell tax means you can hardly sell)
6. Findings in plain language

### 9. Address checker: is it safe to send money there?

![Address checker: is it safe to send money there? - Loupe](docs/images/loupe-scam-address-checker.png)

1. Open the Address tab
2. Paste the address you want to send money to
3. Run the check
4. The verdict from a public scam database
5. Why it was reported

### 10. Activity: what changed

![Activity: what changed - Loupe](docs/images/loupe-wallet-activity-feed.png)

1. Filter: all, buys, sells or risky
2. Show one wallet or all of them
3. A new risky token appeared
4. Estimated from balance changes between refreshes

### 11. Settings: language, data and alerts

![Settings: language, data and alerts - Loupe](docs/images/loupe-settings-alerts-data-sources.png)

1. Language (10 available)
2. Dark or light theme
3. Test the connection to the data servers
4. How often wallets are re-read in the background
5. Desktop notifications
6. Keep running in the tray so alerts keep working

### 12. Lock, backup and updates

![Lock, backup and updates - Loupe](docs/images/loupe-app-lock-backup-updates.png)

1. Lock the app automatically after inactivity
2. Remove the lock
3. Save a backup file
4. Restore from a backup file
5. Check for updates now
6. Check for updates automatically

### 13. PIN lock

![PIN lock - Loupe](docs/images/loupe-pin-lock-screen.png)

1. Enter your PIN
2. Unlock

### 14. Privacy mode: hide balances

![Privacy mode: hide balances - Loupe](docs/images/loupe-privacy-mode-hide-balances.png)

1. Hide or show amounts (Ctrl+Shift+H)
2. Amounts are blurred
3. Lock now (when a PIN is set)
4. Holdings are blurred too

### 15. Updates from inside the app

![Updates from inside the app - Loupe](docs/images/loupe-in-app-update-bar.png)

1. Install the new version (checked with a signature)
2. Postpone

### 16. 10 languages, right-to-left support, light and dark themes

Arabic (right-to-left), Japanese, German and the light theme. Also available: English, Español, Français, Português, Русский, Türkçe and 简体中文.

<p align="center"><img src="docs/images/loupe-arabic-rtl-dashboard.png" alt="Loupe Arabic" width="48%"> <img src="docs/images/loupe-japanese-dashboard.png" alt="Loupe 日本語" width="48%"> <img src="docs/images/loupe-german-dashboard.png" alt="Loupe Deutsch" width="48%"> <img src="docs/images/loupe-light-theme-dashboard.png" alt="Loupe Light" width="48%"></p>

## Download and install

1. Open the [latest release](https://github.com/loupebyte/loupe-wallet-tracker/releases/latest) and download the Windows installer (the file ending in `-setup.exe`).
2. Run it. Because the app is new and not yet code-signed by a publisher, Windows may show a "Windows protected your PC" screen: choose **More info**, then **Run anyway**.
3. Open Loupe, press **Add address** (or **Try with example wallets**) and paste a public wallet address.
4. Later versions arrive inside the app: a bar appears at the top, press **Update now**.

Windows is the officially built version. macOS and Linux can be built from the source code (see below).

## Privacy and security

- Loupe has no account, no ads and no tracking.
- It never asks for a seed phrase or private key and cannot move money.
- The addresses you follow are sent only to the public data services needed to read them (the Loupe server, Blockscout, DexScreener, GoPlus, RugCheck and Solana RPC). The Loupe server keeps no log of addresses.
- Your wallet list, settings and PIN (stored scrambled) stay on your computer. API keys are never included in backups.
- App updates are downloaded from our own server and only installed if the digital signature matches.

## Frequently asked questions

### What is Loupe?

Loupe is a free, read-only crypto wallet tracker and scam checker for Windows. You paste public wallet addresses and it shows balances, risky tokens, token approvals and activity. It never needs your seed phrase.

### How do I check if a crypto token is a scam?

Open **Token Checker**, pick the network, paste the token contract address and press **Check**. Loupe looks for honeypots, very high buy or sell taxes, tiny liquidity, brand-new pools, hidden owners and other warning signs, and explains each finding in plain language.

### How can I see which apps can spend my tokens (token approvals)?

Open the wallet in your watchlist and use the **Approvals** card. Loupe lists the apps that were allowed to move the wallet's tokens, risky and unlimited approvals first. To remove one, use the Revoke.cash link with your own wallet, because Loupe itself can only read.

### How do I check if an address is safe before sending crypto?

Open **Token Checker**, switch to the **Address** tab, paste the address and press **Check address**. Loupe asks a public database of reported scam addresses whether it has been flagged. Not being listed does not prove an address is safe.

### Can I track a wallet without connecting it or sharing a seed phrase?

Yes. Loupe is a watch-only tool: it only needs the public address, which anyone can look up on a block explorer.

### Which networks are supported?

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain and Solana. These networks rely on free public data services, so one network can occasionally be slow or unavailable. In that case Loupe says "Some data couldn't load" instead of showing a wrong total.

### Is Loupe free? Does it have ads?

It is free and has no ads. The source code is public in this repository.

### Is it safe to paste my wallet address into the app?

Wallet addresses are public on blockchains. Loupe sends them only to the data services listed above to read the balances, and the Loupe server keeps no log. If you are very privacy-conscious, use a VPN.

### What is a watch-only wallet?

A watch-only wallet lets you view the balances and activity of an address using only its public address. It cannot send funds, because it never has a private key or seed phrase. Loupe works this way.

### How is Loupe different from Revoke.cash, Etherscan or Zerion?

Loupe is a free desktop app that puts a watch-only wallet tracker, a scam token scanner, a token approval checker and a scam address check in one place, with no sign-up and no wallet connection. Revoke.cash and the Etherscan approval checker are web tools that can also remove approvals once you connect your own wallet; Loupe only reads, so it links to Revoke.cash for that last step. Portfolio services such as Zerion run in the browser or in their own apps, while Loupe keeps your list of wallets on your own computer.

### Can Loupe revoke approvals or recover stolen funds?

No. Loupe only reads public data, so it can show risky approvals and scam tokens but it cannot change anything on the blockchain. To remove an approval, use Revoke.cash with your own wallet. If you think a wallet was compromised, move what is left to a new wallet and revoke the old approvals.

## Supported networks

Ethereum, Base, Arbitrum, Optimism, Polygon, BNB Chain, Solana.

## Important note

Safety results come from automatic checks and public databases (GoPlus, DexScreener, RugCheck, Blockscout). They can be wrong or late, and they are not financial advice. Always do your own research.

## Run it from the source code

You need [Node.js](https://nodejs.org) 20 or newer, [Rust](https://www.rust-lang.org/tools/install) and a C++ build toolchain (on Windows: Visual Studio Build Tools).

```bash
npm install
npm run check        # types, lint and all automatic tests
npm run tauri dev    # opens the app in development mode
npm run tauri build  # builds the installer
```

More: [docs/UPDATES.md](docs/UPDATES.md) explains releases and updates from your own server, and [docs/SERVER.md](docs/SERVER.md) the optional read-only data server.
