#!/usr/bin/env python3
"""Captures avant / après de l'interface (app/index.html), sans le pont Tauri.

Usage :
  python3 .claude/outils/captures_avant_apres.py AVANT APRES [--vues vues.json] [--sortie verif]

AVANT / APRES : une référence git (commit, branche, HEAD~1) ou un dossier contenant app/.
vues.json     : {"nom": "code JS exécuté après le chargement", ...}
                (ex. {"parametres": "document.querySelector('[data-view=settings]')?.click()"}).
                Par défaut : l'écran d'accueil en 1280x720 et en 1920x1080.
Sortie        : <vue>_avant.png, <vue>_apres.png, <vue>_differences.png (rouge = changé), rapport.txt.
Limite        : sans le jeu ni le pont Rust, les écrans qui dépendent de données réelles ne sont pas représentatifs.
Prérequis     : pip install playwright && python3 -m playwright install chromium
"""
import argparse, json, os, subprocess, tempfile
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

TEMP = []
RACINE = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True).stdout.strip() or "."


def dossier(ref):
    if os.path.isdir(os.path.join(ref, "app")):
        return os.path.abspath(ref)
    d = tempfile.mkdtemp(prefix="tch-")
    subprocess.run(["git", "-C", RACINE, "worktree", "add", "--detach", d, ref], check=True, capture_output=True)
    TEMP.append(d)
    return d


def capturer(base, vues, sortie, suffixe):
    fichiers = {}
    with sync_playwright() as p:
        nav = p.chromium.launch()
        for nom, (taille, js) in vues.items():
            page = nav.new_page(viewport={"width": taille[0], "height": taille[1]})
            page.goto("file://" + os.path.join(base, "app", "index.html"))
            page.wait_for_timeout(1200)
            if js:
                page.evaluate(js); page.wait_for_timeout(800)
            f = os.path.join(sortie, f"{nom}_{suffixe}.png"); page.screenshot(path=f); fichiers[nom] = f
            page.close()
        nav.close()
    return fichiers


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("avant"); ap.add_argument("apres")
    ap.add_argument("--vues"); ap.add_argument("--sortie", default="verif")
    a = ap.parse_args()
    os.makedirs(a.sortie, exist_ok=True)
    vues = {"accueil_1280": ((1280, 720), ""), "accueil_1920": ((1920, 1080), "")}
    if a.vues:
        vues.update({k: ((1280, 720), v) for k, v in json.load(open(a.vues)).items()})
    try:
        av = capturer(dossier(a.avant), vues, a.sortie, "avant")
        ap_ = capturer(dossier(a.apres), vues, a.sortie, "apres")
    finally:
        for d in TEMP:
            subprocess.run(["git", "-C", RACINE, "worktree", "remove", "--force", d], capture_output=True)
    lignes = []
    for nom in vues:
        x = np.array(Image.open(av[nom]).convert("RGB")).astype(int)
        y = np.array(Image.open(ap_[nom]).convert("RGB")).astype(int)
        d = np.abs(x - y).sum(2) > 30
        vis = (y * 0.4 + 150).astype(np.uint8); vis[d] = (230, 30, 30)
        Image.fromarray(vis).save(os.path.join(a.sortie, f"{nom}_differences.png"))
        lignes.append(f"{nom} : {int(d.sum())} pixels changés ({100 * d.mean():.2f} %)")
    open(os.path.join(a.sortie, "rapport.txt"), "w", encoding="utf-8").write("\n".join(lignes) + "\n")
    print("\n".join(lignes))


if __name__ == "__main__":
    main()
