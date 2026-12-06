export type Company = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  location: string | null;
};

export type Job = {
  id: number;
  title: string;
  companyId: number | null;
  companyName: string | null;
  companyDescription: string | null;
  companyLogoUrl: string | null;
  companyWebsiteUrl: string | null;
  companyHref: string | null;
  category: string | null;
  location: string | null;
  isRemote: boolean;
  isPromoted?: boolean;
  isSocialPost?: boolean;
  deadline: string | null;
  description: string | null;
  responsibilities: string | null;
  qualifications: string | null;
  howToApply: string | null;
  applicationUrl: string | null;
  imageUrl: string | null;
  shareImageUrl?: string | null;
  sourceUrl?: string | null;
  status?: "draft" | "published";
  likeCount: number;
  saveCount: number;
  liked: boolean;
  saved: boolean;
  createdAt?: string;
  publishedAt?: string | null;
};

export function getVisitorKey() {
  const key = "gm-visitor-key";
  try {
    let value = localStorage.getItem(key);
    if (!value) {
      value = globalThis.crypto?.randomUUID?.() ?? `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(key, value);
    }
    return value;
  } catch {
    return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

function getJobViewVisitorKey(jobId: number): string | null {
  const key = `gm-job-view-visitor:${jobId}`;
  try {
    let value = localStorage.getItem(key);
    if (value && !/^[a-z0-9-]{16,64}$/i.test(value)) value = null;
    if (!value) {
      value = globalThis.crypto?.randomUUID?.() ?? `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(key, value);
    }
    return value;
  } catch { return null; }
}

export async function recordJobView(jobId: number): Promise<void> {
  if (!Number.isSafeInteger(jobId) || jobId < 1) return;
  const visitorKey = getJobViewVisitorKey(jobId);
  if (!visitorKey) return;
  await fetch(`/api/gm/jobs/${jobId}/view`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-job-viewer-key": visitorKey },
    body: "{}",
    credentials: "same-origin",
  });
}

export function recordHomeView(): void {
  const day = new Date().toISOString().slice(0, 10);
  const stateKey = "gm-home-view-counted-day";
  try {
    const state = localStorage.getItem(stateKey);
    if (state === day || state === `pending:${day}`) return;
    localStorage.setItem(stateKey, `pending:${day}`);
  } catch { /* Count each homepage entry when browser storage is unavailable. */ }
  void fetch("/api/gm/analytics/home-view", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
    credentials: "same-origin",
    keepalive: true,
  }).then(response => {
    try {
      if (response.ok) localStorage.setItem(stateKey, day);
      else if (localStorage.getItem(stateKey) === `pending:${day}`) localStorage.removeItem(stateKey);
    } catch { /* Analytics must never interrupt normal browsing. */ }
  }).catch(() => {
    try { if (localStorage.getItem(stateKey) === `pending:${day}`) localStorage.removeItem(stateKey); } catch { /* Ignore storage errors. */ }
  });
}

export function recordWhatsAppChannelClick(): void {
  void fetch("/api/gm/analytics/whatsapp-channel-click", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
    credentials: "omit",
    keepalive: true,
  }).catch(() => undefined);
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); this.name = "ApiError"; }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("x-visitor-key", getVisitorKey());
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(path, { ...init, headers, credentials: "include" });
  let data: any = null;
  try { data = await response.json(); } catch { /* empty */ }
  if (!response.ok) throw new ApiError(typeof data?.error === "string" ? data.error : "The request could not be completed.", response.status);
  return data as T;
}

export const jsonBody = (value: unknown) => JSON.stringify(value);

export type AnnouncementKind = "interview" | "event" | "ad" | "business" | "news";
export const announcementKinds: Array<{ value: AnnouncementKind; label: string }> = [
  { value: "news", label: "News" }, { value: "interview", label: "Interview" }, { value: "event", label: "Event" },
  { value: "ad", label: "Advert" }, { value: "business", label: "Business" },
];
export type Announcement = {
  id: number; title: string; kind: AnnouncementKind; body: string | null;
  imageUrl: string | null; imageCaption: string | null; pdfUrl: string | null; pdfName: string | null;
  linkUrl: string | null; linkLabel: string | null; status: "draft" | "published";
  publishedAt: string | null; createdAt: string;
};

export type MichongoUpdateCategory = "matokeo" | "habari" | "matangazo" | "events" | "opportunities" | "other";
export const michongoUpdateCategories: Array<{ value: MichongoUpdateCategory; label: string }> = [
  { value: "matokeo", label: "Matokeo" }, { value: "habari", label: "Habari" }, { value: "matangazo", label: "Matangazo" },
  { value: "events", label: "Events" }, { value: "opportunities", label: "Opportunities" }, { value: "other", label: "Other" },
];
export type MichongoUpdate = {
  id: number; slug: string; title: string; category: MichongoUpdateCategory; excerpt: string | null; content: string | null;
  imageUrl: string | null; imageCaption: string | null; pdfUrl: string | null; pdfName: string | null;
  linkUrl: string | null; linkLabel: string | null; status: "draft" | "published"; featured: boolean;
  publishedAt: string | null; createdAt: string; updatedAt?: string; stats?: { uniqueViewers: number; totalViews: number };
};
