import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, boolean, uniqueIndex, index, customType } from "drizzle-orm/mysql-core";

const mediumBlob = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "mediumblob" });

/** Base Manus account table, retained for the starter OAuth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const companies = mysqlTable("gm_companies", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 240 }).notNull(),
  slug: varchar("slug", { length: 280 }).notNull().unique(),
  description: text("description"),
  logoUrl: varchar("logo_url", { length: 2048 }),
  websiteUrl: varchar("website_url", { length: 2048 }),
  location: varchar("location", { length: 240 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const sources = mysqlTable("gm_sources", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 240 }).notNull(),
  type: mysqlEnum("type", ["rss", "json", "career", "scraper"]).notNull(),
  url: varchar("url", { length: 2048 }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  settings: text("settings"),
  lastRunAt: timestamp("last_run_at"),
  lastRunError: text("last_run_error"),
  lastRunCount: int("last_run_count").default(0).notNull(),
  totalJobsFound: int("total_jobs_found").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const jobs = mysqlTable("gm_jobs", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 300 }).notNull(),
  companyId: int("company_id"),
  companyName: varchar("company_name", { length: 240 }),
  companyDescription: text("company_description"),
  companyLogoUrl: varchar("company_logo_url", { length: 2048 }),
  companyWebsiteUrl: varchar("company_website_url", { length: 2048 }),
  category: varchar("category", { length: 120 }),
  location: varchar("location", { length: 240 }),
  isRemote: boolean("is_remote").default(false).notNull(),
  isPromoted: boolean("is_promoted").default(false).notNull(),
  deadline: varchar("deadline", { length: 240 }),
  description: text("description"),
  responsibilities: text("responsibilities"),
  qualifications: text("qualifications"),
  howToApply: text("how_to_apply"),
  applicationUrl: varchar("application_url", { length: 2048 }),
  imageUrl: varchar("image_url", { length: 2048 }),
  sourceUrl: varchar("source_url", { length: 2048 }),
  sourceId: int("source_id"),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const pendingJobs = mysqlTable("gm_pending_jobs", {
  id: int("id").autoincrement().primaryKey(),
  sourceId: int("source_id").notNull(),
  sourceName: varchar("source_name", { length: 240 }).notNull(),
  sourceFingerprint: varchar("source_fingerprint", { length: 64 }).notNull().unique(),
  sourceUrl: varchar("source_url", { length: 2048 }),
  title: varchar("title", { length: 300 }).notNull(),
  companyName: varchar("company_name", { length: 240 }),
  companyDescription: text("company_description"),
  companyLogoUrl: varchar("company_logo_url", { length: 2048 }),
  companyWebsiteUrl: varchar("company_website_url", { length: 2048 }),
  category: varchar("category", { length: 120 }),
  location: varchar("location", { length: 240 }),
  deadline: varchar("deadline", { length: 240 }),
  description: text("description"),
  responsibilities: text("responsibilities"),
  qualifications: text("qualifications"),
  howToApply: text("how_to_apply"),
  applicationUrl: varchar("application_url", { length: 2048 }),
  imageUrl: varchar("image_url", { length: 2048 }),
  rawContext: text("raw_context"),
  duplicateMatches: text("duplicate_matches"),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const jobReactions = mysqlTable("gm_job_reactions", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("job_id").notNull(),
  visitorKey: varchar("visitor_key", { length: 64 }).notNull(),
  kind: mysqlEnum("kind", ["like", "save"]).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => [uniqueIndex("gm_reaction_unique").on(table.jobId, table.visitorKey, table.kind)]);

export const scanSchedules = mysqlTable("gm_scan_schedules", {
  id: int("id").primaryKey(),
  heartbeatTaskUid: varchar("heartbeat_task_uid", { length: 80 }),
  cronExpression: varchar("cron_expression", { length: 120 }).notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  lastRunAt: timestamp("last_run_at"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const jobViewers = mysqlTable("gm_job_viewers", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  visitorKey: varchar("visitor_key", { length: 64 }).notNull(),
  firstViewedAt: timestamp("first_viewed_at").defaultNow().notNull(),
  lastViewedAt: timestamp("last_viewed_at").defaultNow().notNull(),
}, table => [uniqueIndex("gm_job_viewer_unique").on(table.jobId, table.visitorKey)]);

export const contactMessages = mysqlTable("gm_contact_messages", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  readAt: timestamp("read_at"),
});

/** Admin-managed announcements (interviews, events, ads, announced businesses). */
export const announcements = mysqlTable("gm_announcements", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 300 }).notNull(),
  kind: mysqlEnum("kind", ["interview", "event", "ad", "business", "news"]).default("news").notNull(),
  body: text("body"),
  imageUrl: varchar("image_url", { length: 2048 }),
  imageCaption: varchar("image_caption", { length: 600 }),
  pdfUrl: varchar("pdf_url", { length: 2048 }),
  pdfName: varchar("pdf_name", { length: 240 }),
  linkUrl: varchar("link_url", { length: 2048 }),
  linkLabel: varchar("link_label", { length: 120 }),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

/** Separate editorial updates feed; intentionally independent from announcements. */
export const michongoUpdates = mysqlTable("gm_michongo_updates", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 320 }).notNull().unique(),
  title: varchar("title", { length: 320 }).notNull(),
  category: mysqlEnum("category", ["matokeo", "habari", "matangazo", "events", "opportunities", "other"]).default("habari").notNull(),
  excerpt: varchar("excerpt", { length: 600 }),
  content: text("content"),
  imageUrl: varchar("image_url", { length: 2048 }),
  imageCaption: varchar("image_caption", { length: 600 }),
  pdfUrl: varchar("pdf_url", { length: 2048 }),
  pdfName: varchar("pdf_name", { length: 240 }),
  linkUrl: varchar("link_url", { length: 2048 }),
  linkLabel: varchar("link_label", { length: 120 }),
  status: mysqlEnum("status", ["draft", "published"]).default("draft").notNull(),
  featured: boolean("featured").default(false).notNull(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, table => [index("gm_michongo_updates_feed").on(table.status, table.publishedAt), index("gm_michongo_updates_category").on(table.category, table.publishedAt)]);

/** Anonymous, hashed browser-level readership totals for Michongo Updates. */
export const michongoUpdateViews = mysqlTable("gm_michongo_update_views", {
  id: int("id").autoincrement().primaryKey(),
  updateId: int("update_id").notNull().references(() => michongoUpdates.id, { onDelete: "cascade" }),
  visitorHash: varchar("visitor_hash", { length: 64 }).notNull(),
  viewCount: int("view_count").default(1).notNull(),
  firstViewedAt: timestamp("first_viewed_at").defaultNow().notNull(),
  lastViewedAt: timestamp("last_viewed_at").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("gm_michongo_update_viewer_unique").on(table.updateId, table.visitorHash), index("gm_michongo_update_views_update").on(table.updateId)]);

/** Aggregate site event totals; no visitor identifiers or request details are stored. */
export const siteMetrics = mysqlTable("gm_site_metrics", {
  metricKey: varchar("metric_key", { length: 80 }).primaryKey(),
  total: int("total").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

/** Coarse visitor geography aggregates; never stores IP addresses or browser identifiers. */
export const geoVisitorTotals = mysqlTable("gm_geo_visitor_totals", {
  id: int("id").autoincrement().primaryKey(),
  countryCode: varchar("country_code", { length: 2 }).notNull(),
  country: varchar("country", { length: 100 }).notNull(),
  regionCode: varchar("region_code", { length: 32 }).notNull().default(""),
  region: varchar("region", { length: 120 }).notNull().default(""),
  total: int("total").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("gm_geo_visitor_region_unique").on(table.countryCode, table.regionCode)]);

/** Optional public job-seeker accounts; separate from starter OAuth users and admin credentials. */
export const memberAccounts = mysqlTable("gm_member_accounts", {
  id: int("id").autoincrement().primaryKey(),
  displayName: varchar("display_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 128 }).notNull(),
  passwordSalt: varchar("password_salt", { length: 64 }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  alertCategories: text("alert_categories"),
  alertLocations: text("alert_locations"),
  alertsEnabled: boolean("alerts_enabled").default(false).notNull(),
  emailAlertsEnabled: boolean("email_alerts_enabled").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastSignedIn: timestamp("last_signed_in"),
});

/** Member-owned professional information. Admin visibility requires explicit directory consent. */
export const memberProfiles = mysqlTable("gm_member_profiles", {
  memberId: int("member_id").primaryKey().references(() => memberAccounts.id, { onDelete: "cascade" }),
  fullName: varchar("full_name", { length: 150 }).notNull().default(""),
  phoneNumber: varchar("phone_number", { length: 40 }).notNull().default(""),
  location: varchar("location", { length: 160 }).notNull().default(""),
  profession: varchar("profession", { length: 160 }).notNull().default(""),
  directoryOptIn: boolean("directory_opt_in").default(false).notNull(),
  cvFileName: varchar("cv_file_name", { length: 255 }),
  cvMimeType: varchar("cv_mime_type", { length: 100 }),
  cvData: mediumBlob("cv_data"),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

/** Favorites owned by a member account; does not replace anonymous like/save reactions. */
export const memberFavorites = mysqlTable("gm_member_favorites", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("member_id").notNull().references(() => memberAccounts.id, { onDelete: "cascade" }),
  jobId: int("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => [uniqueIndex("gm_member_favorite_unique").on(table.memberId, table.jobId)]);

/** Durable per-member job-alert delivery state; no recipient email or message body is duplicated here. */
export const memberJobAlertDeliveries = mysqlTable("gm_member_job_alert_deliveries", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("member_id").notNull().references(() => memberAccounts.id, { onDelete: "cascade" }),
  jobId: int("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
  status: mysqlEnum("status", ["pending", "sending", "sent", "failed", "cancelled"]).default("pending").notNull(),
  attemptCount: int("attempt_count").default(0).notNull(),
  nextAttemptAt: timestamp("next_attempt_at").defaultNow().notNull(),
  attemptedAt: timestamp("attempted_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
}, table => [
  uniqueIndex("gm_member_job_alert_delivery_unique").on(table.memberId, table.jobId),
  index("gm_member_job_alert_delivery_pending").on(table.status, table.nextAttemptAt),
]);

/** Transactional outbox marker: every newly published job is reconciled once, even after worker downtime. */
export const memberJobAlertEvents = mysqlTable("gm_member_job_alert_events", {
  jobId: int("job_id").primaryKey().references(() => jobs.id, { onDelete: "cascade" }),
  status: mysqlEnum("status", ["pending", "processed"]).default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
}, table => [index("gm_member_job_alert_event_pending").on(table.status, table.createdAt)]);

/** Member-owned ATS reviews; only the generated findings are retained, never CV bytes or text. */
export const memberCvReports = mysqlTable("gm_member_cv_reports", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("member_id").notNull().references(() => memberAccounts.id, { onDelete: "cascade" }),
  score: int("score").notNull(),
  targetLabel: varchar("target_label", { length: 300 }).notNull(),
  reportJson: text("report_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, table => [index("gm_member_cv_report_member_created").on(table.memberId, table.createdAt)]);

/** Separate recruiter credentials, manual payment review, and access approval. */
export const recruiterAccounts = mysqlTable("gm_recruiter_accounts", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 128 }).notNull(),
  passwordSalt: varchar("password_salt", { length: 64 }).notNull(),
  contactName: varchar("contact_name", { length: 150 }).notNull(),
  phone: varchar("phone", { length: 40 }).notNull(),
  companyName: varchar("company_name", { length: 240 }).notNull(),
  location: varchar("location", { length: 240 }).notNull(),
  businessDetails: text("business_details").notNull(),
  memberCount: int("member_count").notNull(),
  tier: mysqlEnum("tier", ["small", "medium", "large"]).notNull(),
  priceTsh: int("price_tsh").notNull(),
  applicationStatus: mysqlEnum("application_status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  paymentStatus: mysqlEnum("payment_status", ["unsubmitted", "submitted", "verified", "rejected"]).default("unsubmitted").notNull(),
  paymentVerified: boolean("payment_verified").default(false).notNull(),
  approved: boolean("approved").default(false).notNull(),
  accessStatus: mysqlEnum("access_status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  payerPhone: varchar("payer_phone", { length: 40 }),
  paymentReference: varchar("payment_reference", { length: 160 }),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

/** Christmas Michongo prize wheel campaign controls and server-issued spin records. */
export const christmasCampaignSettings = mysqlTable("gm_christmas_campaign_settings", {
  id: int("id").primaryKey(),
  enabled: boolean("enabled").default(true).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  whatsappNumber: varchar("whatsapp_number", { length: 24 }).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const christmasSpins = mysqlTable("gm_christmas_spins", {
  id: int("id").autoincrement().primaryKey(),
  reference: varchar("reference", { length: 24 }).notNull().unique(),
  visitorHash: varchar("visitor_hash", { length: 64 }).notNull().unique(),
  prizeKey: varchar("prize_key", { length: 64 }).notNull(),
  prizeLabel: varchar("prize_label", { length: 180 }).notNull(),
  outcome: mysqlEnum("outcome", ["won", "try_again"]).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "delivered", "not_applicable"]).default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
  deliveredAt: timestamp("delivered_at"),
});
