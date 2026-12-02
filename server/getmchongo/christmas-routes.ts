import { createHash, randomInt, randomUUID } from "node:crypto";
import { count, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { getDb } from "../db";
import { christmasCampaignSettings, christmasSpins } from "../../drizzle/schema";
import { requireAdmin, requireSameOrigin } from "./auth";

// Every prize remains visible, but only Cover Letter and TIN can be won.
// Each has a 0.05% chance (0.1% combined); all other prizes have zero chance.
const DEFAULT_PRIZES = [
  { key: "try_again", label: "Try Again", weight: 99.9, kind: "none" },
  { key: "ats_cv", label: "Free ATS Professional CV", weight: 0, kind: "prize" },
  { key: "tin", label: "Free TIN Certificate assistance", weight: 0.05, kind: "prize" },
  { key: "birth_certificate", label: "Free Birth Certificate assistance", weight: 0, kind: "prize" },
  { key: "cover_letter", label: "Free Cover Letter", weight: 0.05, kind: "prize" },
  { key: "job_application", label: "Free Job Application", weight: 0, kind: "prize" },
  { key: "nida", label: "Free NIDA Softcopy assistance", weight: 0, kind: "prize" },
  { key: "ajira", label: "Free Ajira Portal Account assistance", weight: 0, kind: "prize" },
  { key: "taesa", label: "Free TAESA Account assistance", weight: 0, kind: "prize" },
  { key: "bando", label: "Free 1,000 Bando", weight: 0, kind: "prize" },
];
const WHATSAPP_NUMBER = "255743738062";
// Changing this value starts a fresh spin round without deleting previous campaign records.
const CURRENT_SPIN_ROUND = "round-2";
const visitorHash = (value: string) => createHash("sha256").update(`${CURRENT_SPIN_ROUND}:${value}`).digest("hex");
const defaultSettings = { id: 1, enabled: true, title: "Christmas Michongo Spinning Challenge", whatsappNumber: WHATSAPP_NUMBER };
let tablesReady: Promise<void> | null = null;
async function ensureChristmasTables(db: NonNullable<Awaited<ReturnType<typeof getDb>>>) {
  if (!tablesReady) tablesReady = (async () => {
    await db.execute(sql.raw("CREATE TABLE IF NOT EXISTS gm_christmas_campaign_settings (id int NOT NULL, enabled boolean NOT NULL DEFAULT true, title varchar(160) NOT NULL DEFAULT 'Christmas Michongo Spinning Challenge', whatsapp_number varchar(24) NOT NULL DEFAULT '255743738062', updated_at timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP, PRIMARY KEY (id))"));
    await db.execute(sql.raw("CREATE TABLE IF NOT EXISTS gm_christmas_spins (id int NOT NULL AUTO_INCREMENT, reference varchar(24) NOT NULL, visitor_hash varchar(64) NOT NULL, prize_key varchar(64) NOT NULL, prize_label varchar(180) NOT NULL, outcome enum('won','try_again') NOT NULL, status enum('pending','approved','rejected','delivered','not_applicable') NOT NULL DEFAULT 'pending', created_at timestamp NOT NULL DEFAULT (now()), reviewed_at timestamp NULL, delivered_at timestamp NULL, PRIMARY KEY (id), UNIQUE KEY gm_christmas_spins_reference_unique (reference), UNIQUE KEY gm_christmas_spins_visitor_unique (visitor_hash))"));
  })().catch(error => { tablesReady = null; throw error; });
  await tablesReady;
}

export function createChristmasPublicRouter() {
  const router = Router();
  router.get("/settings", async (_req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "The Christmas challenge is temporarily unavailable." });
    await ensureChristmasTables(db);
    const [saved] = await db.select().from(christmasCampaignSettings).where(eq(christmasCampaignSettings.id, 1)).limit(1);
    const settings = saved ?? defaultSettings;
    return res.json({ enabled: settings.enabled, title: settings.title, prizes: DEFAULT_PRIZES.map(({ key, label, weight }) => ({ key, label, weight })) });
  });
  router.post("/spin", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    const visitorKey = String(req.get("x-visitor-key") ?? "");
    if (!/^[a-z0-9-]{16,64}$/i.test(visitorKey)) return res.status(400).json({ error: "Please refresh the page and try again." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "The Christmas challenge is temporarily unavailable." });
    await ensureChristmasTables(db);
    const [saved] = await db.select().from(christmasCampaignSettings).where(eq(christmasCampaignSettings.id, 1)).limit(1);
    if (saved && !saved.enabled) return res.status(403).json({ error: "The Christmas challenge is currently closed." });
    const hashedVisitor = visitorHash(visitorKey);
    const [existing] = await db.select().from(christmasSpins).where(eq(christmasSpins.visitorHash, hashedVisitor)).limit(1);
    if (existing) return res.status(409).json({ error: "This browser has already used its spin.", existing: { reference: existing.reference, prizeLabel: existing.prizeLabel, outcome: existing.outcome } });
    const roll = randomInt(10000) / 100;
    let cumulative = 0;
    const chosen = DEFAULT_PRIZES.find(prize => { cumulative += prize.weight; return roll < cumulative; }) ?? DEFAULT_PRIZES[0];
    const reference = `CM-${randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
    try {
      await db.insert(christmasSpins).values({
        reference, visitorHash: hashedVisitor, prizeKey: chosen.key, prizeLabel: chosen.label,
        outcome: chosen.kind === "prize" ? "won" : "try_again",
        status: chosen.kind === "prize" ? "pending" : "not_applicable",
      });
    } catch (error: any) {
      if (error?.code === "ER_DUP_ENTRY" || error?.cause?.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "This browser has already used its spin." });
      throw error;
    }
    return res.json({ reference, prizeKey: chosen.key, prizeLabel: chosen.label, outcome: chosen.kind === "prize" ? "won" : "try_again", whatsappNumber: WHATSAPP_NUMBER });
  });
  return router;
}

export function createChristmasAdminRouter() {
  const router = Router();
  router.use(requireAdmin);
  router.get("/", async (_req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "The Christmas challenge is temporarily unavailable." });
    await ensureChristmasTables(db);
    const [settings] = await db.select().from(christmasCampaignSettings).where(eq(christmasCampaignSettings.id, 1)).limit(1);
    const [totals] = await db.select({ total: count() }).from(christmasSpins);
    const [winners] = await db.select({ total: count() }).from(christmasSpins).where(eq(christmasSpins.outcome, "won"));
    const spins = await db.select().from(christmasSpins).orderBy(desc(christmasSpins.createdAt)).limit(300);
    return res.json({ enabled: settings?.enabled ?? true, totalSpins: Number(totals?.total ?? 0), totalWinners: Number(winners?.total ?? 0), spins });
  });
  router.patch("/settings", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    if (typeof req.body?.enabled !== "boolean") return res.status(400).json({ error: "Choose whether the campaign is enabled." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "The Christmas challenge is temporarily unavailable." });
    await ensureChristmasTables(db);
    await db.insert(christmasCampaignSettings).values({ id: 1, enabled: req.body.enabled, title: "Christmas Michongo Spinning Challenge", whatsappNumber: WHATSAPP_NUMBER })
      .onDuplicateKeyUpdate({ set: { enabled: req.body.enabled } });
    return res.json({ enabled: req.body.enabled });
  });
  router.patch("/spins/:id", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    const id = Number(req.params.id);
    const status = req.body?.status;
    if (!Number.isSafeInteger(id) || id < 1 || !["approved", "rejected", "delivered"].includes(status)) return res.status(400).json({ error: "Invalid winner update." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "The Christmas challenge is temporarily unavailable." });
    await ensureChristmasTables(db);
    const [spin] = await db.select().from(christmasSpins).where(eq(christmasSpins.id, id)).limit(1);
    if (!spin || spin.outcome !== "won") return res.status(404).json({ error: "Winning record not found." });
    if (status === "delivered" && spin.status !== "approved" && spin.status !== "delivered") return res.status(409).json({ error: "Approve the claim before marking it delivered." });
    await db.update(christmasSpins).set({ status, reviewedAt: new Date(), ...(status === "delivered" ? { deliveredAt: new Date() } : {}) }).where(eq(christmasSpins.id, id));
    return res.json({ updated: true });
  });
  return router;
}
