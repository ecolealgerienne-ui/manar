// Parcours complet dans un navigateur. Prérequis : `npm run build`, base migrée et vide de sujets d'essai, Playwright.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import "dotenv/config";
import pg from "pg";
import { requests, startFake } from "./fake-anthropic.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const url = process.env.TEST_DATABASE_URL;
assert.ok(url, "Définissez TEST_DATABASE_URL : une base dédiée aux tests, elle sera vidée.");
const sql = new pg.Client({ connectionString: url });
await sql.connect();
await sql.query('TRUNCATE "User","Topic","UsageEvent" CASCADE');

const fake = await startFake(4010);
const app = spawn("npx", ["next", "start", "-p", "3100"], {
  detached: true,
  stdio: ["ignore", "pipe", "pipe"],
  env: { ...process.env, DATABASE_URL: url, ANTHROPIC_API_KEY: "cle-de-test", ANTHROPIC_BASE_URL: "http://127.0.0.1:4010", ANTHROPIC_AUTH_TOKEN: "", COOKIE_SECURE: "0", QUOTA_ANONYMOUS_PER_DAY: "3", CULTURA_MODEL: "claude-opus-5-6" },
});
let logs = "";
app.stdout.on("data", (d) => (logs += d));
app.stderr.on("data", (d) => (logs += d));

const base = "http://localhost:3100";
const step = (name) => console.log("✓", name);
let browser;
try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + "/explorer")).ok) break; } catch {}
    assert.ok(i < 100, "le serveur ne démarre pas");
    await new Promise((r) => setTimeout(r, 200));
  }

  browser = await chromium.launch();
  const page = await browser.newPage();
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && consoleErrors.push(m.text()));

  await page.goto(base);
  await page.getByLabel("Explorer avec l'IA").first().fill("Qui était le sujet d'essai ?");
  await page.getByText("2 min · Les bases").click();
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await page.getByText("Texte d'essai du niveau 2 minutes.").waitFor({ timeout: 30000 });
  step("recherche, génération en arrière-plan et affichage de la fiche 2 min");

  await page.getByText("ne remplace pas l'avis d'un professionnel").waitFor();
  assert.equal(await page.locator('a[href="https://source-un.example/page"]').count(), 1);
  assert.equal(await page.locator('a[href="#source-42"]').count(), 0);
  step("avertissement médical, sources réelles des outils, référence inexistante écartée");

  await page.getByRole("link", { name: /10 min/ }).click();
  await page.getByRole("button", { name: "Générer la fiche 10 min" }).click();
  await page.getByText("Texte d'essai du niveau 10 minutes.").waitFor({ timeout: 30000 });
  step("génération du niveau 10 min à la demande");

  await page.getByRole("link", { name: /30 min/ }).click();
  await page.getByRole("button", { name: "Générer la fiche 30 min" }).click();
  await page.getByText("Texte d'essai du niveau 30 minutes.").waitFor({ timeout: 30000 });
  assert.equal(requests.filter((r) => r.tools).length, 4, "2 recherches (standard, approfondie), chacune reprise après pause");
  step("niveau 30 min avec recherche complémentaire");

  // Quota visiteur (3) atteint : un nouveau sujet s'ouvre mais sa génération est refusée avec explication.
  await page.goto(base + "/explorer");
  await page.getByLabel("Explorer avec l'IA").fill("un sujet en panne");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await page.getByText("Limite atteinte pour les visiteurs").waitFor();
  step("quota visiteur appliqué");

  const calls = requests.length;
  await page.goto(base + "/explorer");
  await page.getByLabel("Explorer avec l'IA").fill("sujet d'essai");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await page.getByText("Texte d'essai du niveau 10 minutes.").waitFor();
  assert.equal(requests.length, calls);
  step("recherche déjà connue servie depuis le cache, sans appel IA");

  await page.goto(base + "/inscription");
  await page.getByLabel("Prénom ou pseudonyme").fill("Testeur");
  await page.getByLabel("Adresse e-mail").fill("test@example.org");
  await page.getByLabel("Mot de passe").fill("mot-de-passe-long");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.waitForURL("**/mes-fiches");
  step("inscription");

  await page.goto(base + "/sujets/sujet-d-essai?niveau=10");
  await page.getByRole("button", { name: "☆ Sauvegarder" }).click();
  await page.getByRole("button", { name: "★ Sauvegardée" }).waitFor();
  await page.getByRole("button", { name: "Apprise" }).click();
  await page.locator('button[aria-pressed="true"]', { hasText: "Apprise" }).waitFor();
  await page.goto(base + "/mes-fiches");
  await page.getByRole("heading", { name: "Sauvegardées (1)" }).waitFor();
  await page.getByRole("heading", { name: "Apprises (1)" }).waitFor();
  step("sauvegarde et progression");

  await page.goto(base + "/explorer");
  await page.getByLabel("Explorer avec l'IA").fill("un sujet en panne");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await page.getByText("Le service IA est momentanément indisponible.").waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: /Générer la fiche/ }).waitFor();
  step("panne du service IA : message clair et nouvelle tentative possible");

  await page.goto(base + "/explorer");
  await page.getByLabel("Explorer avec l'IA").fill("demande interdit");
  await page.getByRole("button", { name: "Explorer", exact: true }).click();
  await page.getByText("Hors sujet (essai).").waitFor();
  await page.getByRole("link", { name: "Profil" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.getByRole("link", { name: "Connexion" }).waitFor();
  await page.getByRole("link", { name: "Connexion" }).click();
  await page.getByLabel("Adresse e-mail").fill("test@example.org");
  await page.getByLabel("Mot de passe").fill("mauvais");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.getByText("E-mail ou mot de passe incorrect.").waitFor();
  step("refus hors sujet, déconnexion, mauvais mot de passe");

  const foreign = await fetch(base + "/api/explore", { method: "POST", headers: { Origin: "https://ailleurs.example", "Content-Type": "application/json" }, body: "{}" });
  assert.equal(foreign.status, 403);
  step("requête d'une autre origine refusée");

  const shots = process.env.SCREENSHOT_DIR;
  if (shots) {
    for (const [name, width, height, theme, path] of [
      ["accueil", 1280, 900, "light", "/"], ["fiche-mobile-sombre", 390, 844, "dark", "/sujets/sujet-d-essai?niveau=10"], ["fiche", 1280, 900, "light", "/sujets/sujet-d-essai?niveau=10"],
    ]) {
      const context = await browser.newContext({ viewport: { width, height } });
      const view = await context.newPage();
      view.on("pageerror", (e) => consoleErrors.push(e.message));
      await view.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await view.goto(base + path, { waitUntil: "networkidle" });
      assert.ok(await view.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `débordement horizontal : ${name}`);
      await view.screenshot({ path: `${shots}/${name}.png` });
      await context.close();
    }
    step("captures bureau et mobile, sans débordement horizontal");
  }
  assert.deepEqual(consoleErrors, []);
  step("aucune erreur JavaScript ni CSP");
} catch (error) {
  console.error(logs.slice(-4000));
  throw error;
} finally {
  await browser?.close();
  process.kill(-app.pid);
  fake.close();
  await sql.end();
}
