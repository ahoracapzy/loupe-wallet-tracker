#!/usr/bin/env python3
"""Builds README.md (English) and docs/readme/README.<lang>.md from scripts/readme/<lang>.py.

Run:  python scripts/build-readmes.py
Edit the texts in scripts/readme/*.py (not the generated files), then run this again.
Screenshots live in docs/images (the numbered markers are drawn on them).
"""
import importlib.util
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / "readme"
ORDER = ["en", "es", "fr", "de", "pt", "ru", "tr", "ar", "zh", "ja", "fa"]  # English first, Persian last

IMAGES = [
    ("empty", "loupe-empty-watchlist-example-wallets.png"),
    ("dashboard", "loupe-crypto-portfolio-dashboard.png"),
    ("watchlist", "loupe-wallet-watchlist.png"),
    ("add", "loupe-add-wallet-address.png"),
    ("import", "loupe-import-wallet-addresses-csv.png"),
    ("wallet", "loupe-wallet-holdings-scam-token-warnings.png"),
    ("approvals", "loupe-token-approvals-checker-revoke.png"),
    ("token", "loupe-token-safety-checker-honeypot.png"),
    ("address", "loupe-scam-address-checker.png"),
    ("activity", "loupe-wallet-activity-feed.png"),
    ("settings", "loupe-settings-alerts-data-sources.png"),
    ("security", "loupe-app-lock-backup-updates.png"),
    ("lock", "loupe-pin-lock-screen.png"),
    ("privacy", "loupe-privacy-mode-hide-balances.png"),
    ("update", "loupe-in-app-update-bar.png"),
]
LANG_IMAGES = [
    ("loupe-arabic-rtl-dashboard.png", "Arabic"),
    ("loupe-japanese-dashboard.png", "日本語"),
    ("loupe-german-dashboard.png", "Deutsch"),
    ("loupe-light-theme-dashboard.png", "Light"),
]


def load(code):
    spec = importlib.util.spec_from_file_location(f"readme_{code}", SRC / f"{code}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.D


def build(code, data, all_data):
    nested = code != "en"
    img = "../images/" if nested else "docs/images/"
    docs = "../" if nested else "docs/"
    links = []
    for other in ORDER:
        name = all_data[other]["name"]
        if other == code:
            links.append(f"**{name}**")
        else:
            target = ("../../README.md" if other == "en" else f"README.{other}.md") if nested else ("README.md" if other == "en" else f"docs/readme/README.{other}.md")
            links.append(f"[{name}]({target})")
    d = data
    out = []
    out.append(f"# {d['h1']}\n")
    out.append("<div align=\"center\">\n\n" + " · ".join(links) + "\n\n</div>\n")
    out.append(f"<p align=\"center\"><img src=\"{img}loupe-hero.png\" alt=\"Loupe: {d['tour']['dashboard'][0]}\" width=\"900\"></p>\n")
    body = []
    body.append(f"> {d['tag']}\n")
    body.append(d["intro"] + "\n")
    body.append(f"## {d['why_h']}\n")
    body += [f"- {x}" for x in d["why"]]
    body.append("")
    body.append(f"## {d['feat_h']}\n")
    body += [f"- {x}" for x in d["feats"]]
    body.append("")
    body.append(f"## {d['tour_h']}\n")
    body.append(d["tour_p"] + "\n")
    for i, (key, file) in enumerate(IMAGES, start=1):
        title, items = d["tour"][key]
        body.append(f"### {i}. {title}\n")
        body.append(f"![{title} - Loupe]({img}{file})\n")
        body += [f"{n}. {text}" for n, text in enumerate(items, start=1)]
        body.append("")
    body.append(f"### {len(IMAGES) + 1}. {d['langs_h']}\n")
    body.append(d["langs_p"] + "\n")
    body.append("<p align=\"center\">" + " ".join(f"<img src=\"{img}{f}\" alt=\"Loupe {label}\" width=\"48%\">" for f, label in LANG_IMAGES) + "</p>\n")
    body.append(f"## {d['install_h']}\n")
    body += [f"{n}. {text}" for n, text in enumerate(d["install"], start=1)]
    body.append("\n" + d["install_note"] + "\n")
    body.append(f"## {d['privacy_h']}\n")
    body += [f"- {x}" for x in d["privacy"]]
    body.append("")
    body.append(f"## {d['faq_h']}\n")
    for q, a in d["faq"]:
        body.append(f"### {q}\n")
        body.append(a + "\n")
    for q, a in d.get("faq_extra", []):
        body.append(f"### {q}\n")
        body.append(a + "\n")
    body.append(f"## {d['nets_h']}\n")
    body.append(d["nets"] + "\n")
    body.append(f"## {d['disc_h']}\n")
    body.append(d["disc"] + "\n")
    body.append(f"## {d['src_h']}\n")
    body.append(d["src_p"] + "\n")
    body.append("```bash\nnpm install\nnpm run check        # types, lint and all automatic tests\nnpm run tauri dev    # opens the app in development mode\nnpm run tauri build  # builds the installer\n```\n")
    body.append(d["src_more"].replace("{docs}", docs) + "\n")
    text = "\n".join(body)
    if d["dir"] == "rtl":
        text = "<div dir=\"rtl\">\n\n" + text + "\n</div>\n"
    return "\n".join(out) + "\n" + text


def main():
    all_data = {code: load(code) for code in ORDER}
    (ROOT / "docs" / "readme").mkdir(parents=True, exist_ok=True)
    for code in ORDER:
        text = build(code, all_data[code], all_data)
        path = ROOT / "README.md" if code == "en" else ROOT / "docs" / "readme" / f"README.{code}.md"
        path.write_text(text, encoding="utf-8")
        print("wrote", path.relative_to(ROOT), len(text.encode()) // 1024, "KB")


if __name__ == "__main__":
    main()
