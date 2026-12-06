import { createHash, randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { and, count, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { Router } from "express";
import type { Request } from "express";
import { ensureGeoVisitorTotalsTable, getDb } from "../db";
import { announcements, companies, contactMessages, geoVisitorTotals, jobs, jobReactions, jobViewers, memberFavorites, michongoUpdateViews, michongoUpdates, pendingJobs, siteMetrics } from "../../drizzle/schema";
import { requireSameOrigin } from "./auth";
import { getActiveMemberId } from "./member-auth";
import { findDuplicateMatches } from "./duplicates";
import { getJobShareImageUrl, getPublicSiteOrigin } from "./share-meta";
import { decodeSocialPostDescription } from "./social-post-storage";

const visitorKey = (req: Request) => {
  const value = String(req.get("x-visitor-key") ?? "");
  return /^[a-z0-9-]{16,64}$/i.test(value) ? value : null;
};
async function lookupVisitorRegion(ip: string) {
  const normalizedIp = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
  if (!isIP(normalizedIp)) return null;
  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(normalizedIp)}?fields=success,country,country_code,region,region_code`, {
      signal: AbortSignal.timeout(2500),
      headers: { accept: "application/json" },
    });
    if (!response.ok) return null;
    const result = await response.json() as { success?: boolean; country?: string; country_code?: string; region?: string; region_code?: string };
    const country = typeof result.country === "string" ? result.country.trim().slice(0, 100) : "";
    const countryCode = typeof result.country_code === "string" ? result.country_code.trim().toUpperCase().slice(0, 2) : "";
    if (!result.success || !country || !/^[A-Z]{2}$/.test(countryCode)) return null;
    return {
      country,
      countryCode,
      region: typeof result.region === "string" ? result.region.trim().slice(0, 120) : "",
      regionCode: typeof result.region_code === "string" ? result.region_code.trim().slice(0, 32) : "",
    };
  } catch {
    return null;
  }
}
const companyHref = (company: typeof companies.$inferSelect | null) => company ? `/companies/${company.id}` : null;
const submittedText = (value: unknown, maximum: number) => typeof value === "string" && value.trim() ? value.trim().slice(0, maximum) : null;
function submittedUrl(value: unknown, maximum = 2048) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    const normalized = url.toString();
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password && normalized.length <= maximum ? normalized : null;
  } catch { return null; }
}
function submittedImage(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;
  const candidate = value.trim();
  if (candidate.startsWith("/manus-storage/") && !candidate.includes("..")) return candidate.length <= 2048 ? candidate : null;
  return submittedUrl(candidate);
}

async function addReactionSummary(rows: Array<{ job: typeof jobs.$inferSelect; company: typeof companies.$inferSelect | null }>, viewer: string | null, memberId: number | null) {
  const db = await getDb();
  const ids = rows.map(row => row.job.id);
  const counts = new Map<number, { like: number; save: number }>();
  const active = new Map<number, Set<string>>();
  const accountSaved = new Set<number>();
  if (db && ids.length) {
    const totals = await db.select({ jobId: jobReactions.jobId, kind: jobReactions.kind, amount: count() })
      .from(jobReactions).where(inArray(jobReactions.jobId, ids)).groupBy(jobReactions.jobId, jobReactions.kind);
    for (const total of totals) {
      const entry = counts.get(total.jobId) ?? { like: 0, save: 0 };
      entry[total.kind] = Number(total.amount);
      counts.set(total.jobId, entry);
    }
    if (viewer) {
      const mine = await db.select({ jobId: jobReactions.jobId, kind: jobReactions.kind }).from(jobReactions)
        .where(and(inArray(jobReactions.jobId, ids), eq(jobReactions.visitorKey, viewer)));
      for (const item of mine) {
        const entry = active.get(item.jobId) ?? new Set<string>();
        entry.add(item.kind); active.set(item.jobId, entry);
      }
    }
    if (memberId) {
      const saved = await db.select({ jobId: memberFavorites.jobId }).from(memberFavorites)
        .where(and(eq(memberFavorites.memberId, memberId), inArray(memberFavorites.jobId, ids)));
      for (const item of saved) accountSaved.add(item.jobId);
    }
  }
  return rows.map(({ job, company }) => {
    const summary = counts.get(job.id) ?? { like: 0, save: 0 };
    const chosen = active.get(job.id) ?? new Set<string>();
    const socialPost = decodeSocialPostDescription(job.description);
    const publicJob = { ...job, ...socialPost };
    return {
      ...publicJob,
      companyName: job.companyName ?? company?.name ?? null,
      companyDescription: job.companyDescription ?? company?.description ?? null,
      companyLogoUrl: job.companyLogoUrl ?? company?.logoUrl ?? null,
      companyWebsiteUrl: job.companyWebsiteUrl ?? company?.websiteUrl ?? null,
      companyHref: companyHref(company),
      shareImageUrl: getJobShareImageUrl(publicJob, company, getPublicSiteOrigin()),
      likeCount: summary.like, saveCount: summary.save,
      liked: chosen.has("like"), saved: accountSaved.has(job.id) || chosen.has("save"),
    };
  });
}

export function createPublicRouter() {
  const router = Router();
  router.get("/announcements", async (_req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Announcements are temporarily unavailable." });
    const rows = await db.select().from(announcements).where(eq(announcements.status, "published")).orderBy(desc(announcements.publishedAt), desc(announcements.createdAt)).limit(200);
    return res.json({ announcements: rows });
  });
  router.get("/michongo-updates", async (req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Michongo Updates are temporarily unavailable." });
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 160) : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim().slice(0, 40) : "";
    const predicates = [eq(michongoUpdates.status, "published")];
    if (category) predicates.push(eq(michongoUpdates.category, category as any));
    if (q) {
      const term = `%${q.replace(/[\\%_]/g, "\\$&").replace(/'/g, "''")}%`;
      predicates.push(or(like(michongoUpdates.title, term), like(michongoUpdates.excerpt, term), like(michongoUpdates.content, term)) as any);
    }
    const rows = await db.select().from(michongoUpdates).where(and(...predicates)).orderBy(desc(michongoUpdates.featured), desc(michongoUpdates.publishedAt), desc(michongoUpdates.createdAt)).limit(200);
    return res.json({ updates: rows, categories: [...new Set(rows.map(item => item.category))] });
  });
  router.post("/michongo-updates/:slug/view", async (req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Michongo Update statistics are temporarily unavailable." });
    const key = visitorKey(req);
    if (!key) return res.json({ recorded: false });
    const slug = String(req.params.slug ?? "").trim().slice(0, 320);
    const [item] = await db.select({ id: michongoUpdates.id }).from(michongoUpdates).where(and(eq(michongoUpdates.slug, slug), eq(michongoUpdates.status, "published"))).limit(1);
    if (!item) return res.status(404).json({ error: "Michongo Update not found." });
    const visitorHash = createHash("sha256").update(key).digest("hex");
    await db.insert(michongoUpdateViews).values({ updateId: item.id, visitorHash }).onDuplicateKeyUpdate({ set: { viewCount: sql`${michongoUpdateViews.viewCount} + 1`, lastViewedAt: sql`CURRENT_TIMESTAMP` } });
    return res.json({ recorded: true });
  });
  router.get("/michongo-updates/:slug", async (req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Michongo Updates are temporarily unavailable." });
    const slug = String(req.params.slug ?? "").trim().slice(0, 320);
    const [item] = await db.select().from(michongoUpdates).where(and(eq(michongoUpdates.slug, slug), eq(michongoUpdates.status, "published"))).limit(1);
    if (!item) return res.status(404).json({ error: "Michongo Update not found." });
    return res.json({ update: item });
  });
  router.get("/jobs", async (req, res) => {
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Job listings are temporarily unavailable." });
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 160) : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim().slice(0, 120) : "";
    const location = typeof req.query.location === "string" ? req.query.location.trim().slice(0, 160) : "";
    const remoteOnly = req.query.remote === "true";
    const predicates = [eq(jobs.status, "published")];
    if (remoteOnly) predicates.push(eq(jobs.isRemote, true));
    if (q) {
      const term = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
      const searchPredicate = or(like(jobs.title, term), like(jobs.companyName, term), like(companies.name, term));
      if (searchPredicate) predicates.push(searchPredicate);
    }
    if (category) predicates.push(eq(jobs.category, category));
    if (location) predicates.push(like(jobs.location, `%${location.replace(/[\\%_]/g, "\\$&")}%`));
    const rows = await db.select({ job: jobs, company: companies }).from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(and(...predicates)).orderBy(desc(jobs.publishedAt), desc(jobs.createdAt)).limit(200);
    const mapped = await addReactionSummary(rows, visitorKey(req), await getActiveMemberId(req));
    const taxonomy = await db.select({ category: jobs.category, location: jobs.location }).from(jobs).where(eq(jobs.status, "published"));
    const categories = [...new Set(taxonomy.map(item => item.category).filter((item): item is string => !!item))].sort();
    const locations = [...new Set(taxonomy.map(item => item.location).filter((item): item is string => !!item))].sort();
    return res.json({ jobs: mapped, total: mapped.length, categories, locations });
  });

  router.get("/jobs/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: "Listing not found." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Job listings are temporarily unavailable." });
    const rows = await db.select({ job: jobs, company: companies }).from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(and(eq(jobs.id, id), eq(jobs.status, "published"))).limit(1);
    if (!rows.length) return res.status(404).json({ error: "Listing not found." });
    const mapped = await addReactionSummary(rows, visitorKey(req), await getActiveMemberId(req));
    return res.json({ job: mapped[0] });
  });

  router.post("/submissions", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    if (submittedText(req.body?.fax, 300)) return res.status(201).json({ submitted: true, pendingReview: true });
    const title = submittedText(req.body?.title, 300);
    const companyName = submittedText(req.body?.companyName, 240);
    const description = submittedText(req.body?.description, 30_000);
    const responsibilities = submittedText(req.body?.responsibilities, 12_000);
    const qualifications = submittedText(req.body?.qualifications, 12_000);
    const howToApply = submittedText(req.body?.howToApply, 8_000);
    const applicationUrl = submittedUrl(req.body?.applicationUrl);
    const sourceUrl = submittedUrl(req.body?.sourceUrl);
    const companyWebsiteUrl = submittedUrl(req.body?.companyWebsiteUrl);
    const imageUrl = submittedImage(req.body?.imageUrl);
    const companyLogoUrl = submittedImage(req.body?.companyLogoUrl);
    if (!title || !companyName || !description) return res.status(400).json({ error: "Enter the job title, company or institution, and job description." });
    if (!applicationUrl && !howToApply) return res.status(400).json({ error: "Add an application link or clear instructions for how to apply." });
    if ((req.body?.applicationUrl && !applicationUrl) || (req.body?.sourceUrl && !sourceUrl) || (req.body?.companyWebsiteUrl && !companyWebsiteUrl) || (req.body?.imageUrl && !imageUrl) || (req.body?.companyLogoUrl && !companyLogoUrl)) {
      return res.status(400).json({ error: "One of the supplied website or image links is invalid. Use public HTTP or HTTPS URLs." });
    }
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Job submissions are temporarily unavailable. Please try again." });
    try {
      const candidate = { title, companyName, applicationUrl, description };
      const [existingJobs, existingPending] = await Promise.all([
        db.select({ id: jobs.id, title: jobs.title, companyName: jobs.companyName, companyProfileName: companies.name, applicationUrl: jobs.applicationUrl, description: jobs.description })
          .from(jobs).leftJoin(companies, eq(jobs.companyId, companies.id)),
        db.select({ id: pendingJobs.id, title: pendingJobs.title, companyName: pendingJobs.companyName, applicationUrl: pendingJobs.applicationUrl, description: pendingJobs.description })
          .from(pendingJobs).where(eq(pendingJobs.status, "pending")),
      ]);
      const records = [
        ...existingJobs.map(item => ({ ...item, companyName: item.companyName ?? item.companyProfileName, recordType: "job" as const, recordId: item.id })),
        ...existingPending.map(item => ({ ...item, recordType: "pending" as const, recordId: item.id })),
      ];
      const duplicateMatches = findDuplicateMatches(candidate, records);
      const sourceFingerprint = createHash("sha256").update(`public-submission:${randomUUID()}`).digest("hex");
      await db.insert(pendingJobs).values({
        sourceId: 0, sourceName: "Public employer submission", sourceFingerprint, sourceUrl,
        title, companyName, companyDescription: submittedText(req.body?.companyDescription, 12_000),
        companyLogoUrl, companyWebsiteUrl, category: submittedText(req.body?.category, 120),
        location: submittedText(req.body?.location, 240), deadline: submittedText(req.body?.deadline, 240),
        description, responsibilities, qualifications, howToApply, applicationUrl, imageUrl,
        rawContext: "Submitted through the public Get Mchongo job form. This listing is private until an administrator reviews it.",
        duplicateMatches: JSON.stringify(duplicateMatches), status: "pending",
      });
      return res.status(201).json({ submitted: true, pendingReview: true });
    } catch {
      return res.status(500).json({ error: "Your job could not be submitted. Please try again." });
    }
  });

  router.post("/messages", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    if (submittedText(req.body?.fax, 300)) return res.status(201).json({ submitted: true });
    const email = submittedText(req.body?.email, 320);
    const message = submittedText(req.body?.message, 5000);
    if (!email || !/^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)*\.[^\s@<>.]{2,}$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address so we can reply if needed." });
    }
    if (!message || message.length < 3) return res.status(400).json({ error: "Enter a message of at least 3 characters." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Messages are temporarily unavailable. Please try again." });
    try {
      await db.insert(contactMessages).values({ email, message });
      return res.status(201).json({ submitted: true });
    } catch {
      return res.status(500).json({ error: "Your message could not be sent. Please try again." });
    }
  });

  router.post("/jobs/:id/view", async (req, res) => {
    const id = Number(req.params.id);
    const rawViewer = String(req.get("x-job-viewer-key") ?? "");
    if (!Number.isSafeInteger(id) || id < 1 || !/^[a-z0-9-]{16,64}$/i.test(rawViewer)) return res.status(400).json({ error: "A valid job and anonymous browser key are required." });
    const viewerHash = createHash("sha256").update(rawViewer).digest("hex");
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Visitor analytics are temporarily unavailable." });
    const [job] = await db.select({ id: jobs.id }).from(jobs).where(and(eq(jobs.id, id), eq(jobs.status, "published"))).limit(1);
    if (!job) return res.status(404).json({ error: "Listing not found." });
    await db.insert(jobViewers).values({ jobId: id, visitorKey: viewerHash })
      .onDuplicateKeyUpdate({ set: { lastViewedAt: sql`CURRENT_TIMESTAMP` } });
    return res.json({ recorded: true });
  });

  router.post("/analytics/home-view", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Homepage analytics are temporarily unavailable." });
    const geoTableReady = await ensureGeoVisitorTotalsTable();
    try {
      await db.insert(siteMetrics).values({ metricKey: "homepage_visitors", total: 1 })
        .onDuplicateKeyUpdate({ set: { total: sql`${siteMetrics.total} + 1` } });
      try {
        const location = geoTableReady ? await lookupVisitorRegion(req.get("x-real-ip") ?? req.ip ?? "") : null;
        if (geoTableReady && location) {
          await db.insert(geoVisitorTotals).values({ ...location, total: 1 })
            .onDuplicateKeyUpdate({ set: { country: location.country, region: location.region, total: sql`${geoVisitorTotals.total} + 1` } });
        }
      } catch {
        // Location lookup is optional; a provider or migration issue must not interrupt analytics.
      }
      return res.status(204).end();
    } catch {
      return res.status(503).json({ error: "Homepage analytics are temporarily unavailable." });
    }
  });

  router.post("/analytics/whatsapp-channel-click", async (req, res) => {
    if (!requireSameOrigin(req, res)) return;
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Click analytics are temporarily unavailable." });
    try {
      await db.insert(siteMetrics).values({ metricKey: "whatsapp_channel_clicks", total: 1 })
        .onDuplicateKeyUpdate({ set: { total: sql`${siteMetrics.total} + 1` } });
      return res.status(204).end();
    } catch {
      return res.status(503).json({ error: "Click analytics are temporarily unavailable." });
    }
  });

  router.get("/companies/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: "Company profile not found." });
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Company profiles are temporarily unavailable." });
    const [company] = await db.select().from(companies).where(eq(companies.id, id)).limit(1);
    if (!company) return res.status(404).json({ error: "Company profile not found." });
    const rows = await db.select({ job: jobs, company: companies }).from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .where(and(eq(jobs.status, "published"), eq(jobs.companyId, id))).orderBy(desc(jobs.publishedAt));
    const mapped = await addReactionSummary(rows, visitorKey(req), await getActiveMemberId(req));
    return res.json({ company, jobs: mapped });
  });

  router.post("/jobs/:id/react/:kind", async (req, res) => {
    const id = Number(req.params.id);
    const kind = req.params.kind;
    const visitor = visitorKey(req);
    if (!Number.isSafeInteger(id) || id < 1 || !["like", "save"].includes(kind) || !visitor) return res.status(400).json({ error: "A valid job and visitor key are required." });
    const memberId = kind === "save" ? await getActiveMemberId(req) : null;
    if (memberId && !requireSameOrigin(req, res)) return;
    const db = await getDb();
    if (!db) return res.status(503).json({ error: "Reactions are temporarily unavailable." });
    const [job] = await db.select({ id: jobs.id }).from(jobs).where(and(eq(jobs.id, id), eq(jobs.status, "published"))).limit(1);
    if (!job) return res.status(404).json({ error: "Listing not found." });
    const match = and(eq(jobReactions.jobId, id), eq(jobReactions.visitorKey, visitor), eq(jobReactions.kind, kind as "like" | "save"));
    const [existing] = await db.select({ id: jobReactions.id }).from(jobReactions).where(match).limit(1);
    const [accountSave] = memberId ? await db.select({ id: memberFavorites.id }).from(memberFavorites)
      .where(and(eq(memberFavorites.memberId, memberId), eq(memberFavorites.jobId, id))).limit(1) : [];
    const currentlyActive = memberId && kind === "save" ? !!accountSave : !!existing;
    if (currentlyActive) {
      if (existing) await db.delete(jobReactions).where(eq(jobReactions.id, existing.id));
      if (accountSave) await db.delete(memberFavorites).where(eq(memberFavorites.id, accountSave.id));
    } else {
      if (!existing) await db.insert(jobReactions).values({ jobId: id, visitorKey: visitor, kind: kind as "like" | "save" });
      if (memberId && kind === "save" && !accountSave) await db.insert(memberFavorites).values({ memberId, jobId: id });
    }
    const [summary] = await db.select({ amount: count() }).from(jobReactions).where(and(eq(jobReactions.jobId, id), eq(jobReactions.kind, kind as "like" | "save")));
    return res.json({ active: !currentlyActive, count: Number(summary?.amount ?? 0) });
  });
  return router;
}
