import { useEffect, useRef, useState } from "react";
import { Link, useRoute } from "wouter";
import { ArrowLeft, ArrowUpRight, Bookmark, CalendarDays, Clock3, ExternalLink, Globe2, Heart, MapPin, Wifi } from "lucide-react";
import { Brand } from "@/components/Brand";
import { CompanyLogo } from "@/components/JobCard";
import { JobQuickShareButtons, JobShareMenu } from "@/components/JobShareMenu";
import { SiteFooter } from "@/components/SiteFooter";
import { WhatsAppChannelLink } from "@/components/WhatsAppChannelLink";
import RichJobText from "@/components/RichJobText";
import { RawSocialPostText } from "@/components/RichJobText";
import { HideBrokenImage } from "@/components/HideBrokenImage";
import { api, recordJobView, type Job } from "@/lib/api";
import { applyJobPageMetadata } from "@/lib/pageMetadata";
import { formatPostedAgo } from "@/lib/timeAgo";
import { jobDeadlineLabel } from "@/lib/jobFormatting";

function applicationPositionTitle(value: string, companyName?: string | null) {
  let title = value.replace(/\s+/g, " ").trim();

  // Remove leading advert labels, keeping the role name.
  title = title.replace(/^(?:(?:job|career|employment)\s+)?(?:vacanc(?:y|ies)|opportunit(?:y|ies)|opening|recruitment)\s*(?::|\||–|—|-)\s*/i, "");

  // Remove an employer suffix without building a dynamic regular expression.
  if (companyName?.trim()) {
    const companyIndex = title.toLowerCase().indexOf(companyName.trim().toLowerCase());
    if (companyIndex > 0) {
      const beforeCompany = title.slice(0, companyIndex).replace(/[\s,|–—-]+$/, "").trim();
      if (beforeCompany) title = beforeCompany;
    }
  }

  // Remove advert labels and common trailing publication details.
  title = title
    .replace(/[\s,|–—-]+(?:(?:job\s+)?vacanc(?:y|ies)|job\s+opportunit(?:y|ies)|career\s+opportunit(?:y|ies)|now\s+hiring)\b.*$/i, "")
    .replace(/[\s,|–—-]+(?:dar\s+es\s+salaam|arusha|dodoma|mwanza|kagera|tanzania|november|december|january|february|march|april|may|june|july|august|september|october|20\d{2})\b.*$/i, "")
    .replace(/^[\s:|–—-]+|[\s:|–—-]+$/g, "")
    .trim();

  return title || value.trim();
}

function hasMultipleApplicationSteps(value: string) {
  const lines = value.replace(/\r\n?/g, "\n").split("\n").map(line => line.trim()).filter(Boolean);
  return lines.length > 1 && lines.every(line => /^(?:\d+[.)]|[-*•▪‣])\s+/.test(line));
}

function ApplyHelpCard({ jobTitle }: { jobTitle: string }) {
  const message = `Habari, naomba msaada wa kuomba kazi hii: ${jobTitle}\n${window.location.href}`;
  return <aside style={{ background: "#4a1d6e", color: "#fff", border: "4px solid #ffd23f", boxShadow: "0 8px 24px rgba(0,0,0,.18)", borderRadius: 20, padding: 24, margin: "32px 0" }}>
    <h2 style={{ color: "#fff", margin: "0 0 8px", fontSize: 24 }}>Unahitaji msaada kuomba kazi hii?</h2>
    <p style={{ color: "#ead9ff", margin: "0 0 16px" }}>Tunakutumia maombi, utabaki kusubiri ujumbe wa usaili tu.</p>
    <ul style={{ listStyle: "none", padding: 0, margin: "0 0 16px", lineHeight: 2 }}>
      <li>✓ CV ya kisasa (ATS), Word na PDF</li>
      <li>✓ Barua ya maombi inayolingana na kazi hii</li>
      <li>✓ Msaada wa kutuma maombi (email au Ajira Portal)</li>
      <li>✓ Ndani ya saa 24</li>
    </ul>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, border: "1px dashed rgba(255,255,255,.5)", borderRadius: 14, padding: "14px 18px", marginBottom: 16 }}>
      <span>Gharama ya huduma</span><strong style={{ color: "#ffd23f", fontSize: 26 }}>TSh 7,000</strong>
    </div>
    <a href={`https://wa.me/255743738062?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" style={{ display: "block", textAlign: "center", background: "#25d366", color: "#fff", fontWeight: 700, borderRadius: 12, padding: 16, textDecoration: "none" }}>Tuma ujumbe WhatsApp →</a>
    <p style={{ textAlign: "center", color: "#ead9ff", margin: "10px 0 0" }}>WhatsApp: 0743 738 062</p>
  </aside>;
}

export default function JobDetail() {
  const [, params] = useRoute("/jobs/:id");
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [memberLoading, setMemberLoading] = useState(true);
  const [applicant, setApplicant] = useState<{ fullName: string; email: string; phoneNumber: string; location: string } | null>(null);
  const id = params?.id;
  const postedAt = job?.publishedAt ?? job?.createdAt ?? null;
  const postedLabel = formatPostedAgo(postedAt);
  const trackedJob = useRef<number | null>(null);
  useEffect(() => job ? applyJobPageMetadata(job) : undefined, [job]);
  useEffect(() => {
    let active = true;
    async function loadApplicant() {
      try {
        const session = await api<{ authenticated: boolean; member: { displayName: string; email: string } | null }>("/api/gm/member/session");
        if (!session.authenticated || !session.member) { if (active) setApplicant(null); return; }
        let profile = { fullName: session.member.displayName, phoneNumber: "", location: "" };
        try {
          const result = await api<{ profile: { fullName: string; phoneNumber: string; location: string } }>("/api/gm/member/profile");
          profile = { fullName: result.profile.fullName || session.member.displayName, phoneNumber: result.profile.phoneNumber || "", location: result.profile.location || "" };
        } catch { /* Account email and display name remain available if the optional profile is incomplete. */ }
        if (active) setApplicant({ ...profile, email: session.member.email });
      } catch { if (active) setApplicant(null); }
      finally { if (active) setMemberLoading(false); }
    }
    void loadApplicant();
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!job || navigator.doNotTrack === "1" || trackedJob.current === job.id) return;
    trackedJob.current = job.id;
    void recordJobView(job.id).catch(() => undefined);
  }, [job]);

  async function load() {
    if (!id) return;
    setLoading(true); setError("");
    try { const data = await api<{ job: Job }>(`/api/gm/jobs/${encodeURIComponent(id)}`); setJob(data.job); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "This opportunity could not be found."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [id]);

  function getApplicationEmail(value: string | null | undefined) {
    if (!value) return null;
    const raw = value.trim();
    if (/^mailto:/i.test(raw)) {
      try { return new URL(raw).pathname.replace(/^\/+/, ""); } catch { return raw.replace(/^mailto:/i, "").split(/[?;]/, 1)[0]; }
    }
    return /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)*\.[^\s@<>.]{2,}$/.test(raw) ? raw : null;
  }

  function applicationMailto(email: string) {
    if (!job) return "#";
    if (!applicant) return "/login?returnTo=" + encodeURIComponent("/jobs/" + job.id);
    const positionTitle = applicationPositionTitle(job.title, job.companyName);
    const subject = "Application for the position of " + positionTitle;
    const role = (positionTitle + " " + (job.category || "")).toLowerCase();
    const skillGroups: [RegExp, string[]][] = [
      [/account|finance|audit|cashier|bookkeep|payroll/, ["numerical accuracy, attention to detail, record keeping, and confidentiality"]],
      [/sales|marketing|business development|retail/, ["customer service, communication, relationship building, and sales support"]],
      [/customer|client|front desk|reception|call cent|hospitality|waiter|hotel/, ["customer care, active listening, clear communication, and problem-solving"]],
      [/driver|transport|logistic|warehouse|storekeeper|supply chain/, ["time management, reliability, coordination, safety awareness, and accurate record keeping"]],
      [/teach|teacher|education|trainer|tutor/, ["communication, planning, organisation, learner support, and record keeping"]],
      [/engineer|technician|maintenance|electric|mechanic|ict|it support|software|developer/, ["technical problem-solving, troubleshooting, attention to detail, and safe working practices"]],
      [/human resource|hr officer|recruit|administrat|office assistant|secretar/, ["organisation, professional communication, documentation, and confidentiality"]],
      [/nurse|clinical|medical|health|laboratory|pharmacy/, ["careful and accurate work, communication, teamwork, and following safety procedures"]],
      [/security|guard|safety|hse/, ["observation, responsibility, clear reporting, and following safety procedures"]],
      [/clean|housekeep|production|quality control|manufactur/, ["attention to detail, quality standards, following procedures, and workplace safety"]],
    ];
    const relevantSkills = skillGroups.find(([pattern]) => pattern.test(role))?.[1][0] || "professional communication, teamwork, time management, attention to detail, and problem-solving";
    const body = [
      "Dear Hiring Manager,", "",
      "I am applying for the position of " + positionTitle + (job.companyName ? " at " + job.companyName : "") + ". I have relevant skills in " + relevantSkills + " and the ability to carry out the responsibilities of this role effectively. I am ready to contribute positively to your team.", "",
      "Please find attached my CV for your consideration.", "",
      "Kind regards,",
      applicant.fullName,
      "Mobile: " + (applicant.phoneNumber || "Not provided in my profile"),
      "Email: " + applicant.email,
    ].join("\n");
    return "mailto:" + encodeURIComponent(email) + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }
  async function toggle(kind: "like" | "save") {
    if (!job || busy) return;
    setBusy(true); setNotice("");
    try { await api(`/api/gm/jobs/${job.id}/react/${kind}`, { method: "POST", body: "{}" }); await load(); }
    catch (reason) { setNotice(reason instanceof Error ? reason.message : "Could not save your reaction."); }
    finally { setBusy(false); }
  }

  return <div className="site-shell"><header className="site-header"><div className="header-inner"><Brand /><div className="header-actions"><WhatsAppChannelLink className="whatsapp-channel-link--header" /><a className="header-admin-link" href="/admin/login">Admin <ArrowUpRight size={14} /></a></div></div></header>
    <main className="detail-page">
      <Link href="/" className="back-link"><ArrowLeft size={15} /> All opportunities</Link>
      {loading ? <div className="loading-state"><span className="loading-dot" />Loading opportunity…</div> : null}
      {!loading && error ? <div className="empty-opportunities detail-empty"><span className="eyebrow muted-eyebrow">NOT AVAILABLE</span><h2>This opportunity isn't here.</h2><p>{error}</p><Link href="/" className="text-link">Back to the opportunities board <ArrowLeft size={15} /></Link></div> : null}
      {!loading && job ? <>
        <section className="detail-heading">
          <div className="detail-company-line"><CompanyLogo size="large" name={job.isSocialPost ? "Social advert" : job.companyName} imageUrl={job.isSocialPost ? job.companyLogoUrl : job.companyLogoUrl || job.imageUrl} imageAlt={job.isSocialPost ? "Company profile photo" : undefined} /><div>{job.companyName && (job.companyHref ? <Link href={job.companyHref} className="detail-company-link">{job.companyName} <ArrowUpRight size={13} /></Link> : <span className="detail-company-name">{job.companyName}</span>)}{job.isSocialPost && <span className="social-post-badge">Social media advert</span>}{job.category && <span className="job-category">{job.category}</span>}{job.isRemote && <span className="remote-job-badge"><Wifi size={12} />Remote</span>}</div></div>
          <h1>{job.title}</h1>
          <div className="detail-meta">{postedAt && postedLabel && <span className="posted-time"><Clock3 size={15} />{postedLabel}</span>}{job.location && <span><MapPin size={16} />{job.location}</span>}{job.deadline && <span><CalendarDays size={15} />{jobDeadlineLabel(job.deadline)}</span>}</div>
          <div className="detail-heading-actions"><button type="button" className={`secondary-button ${job.liked ? "is-liked" : ""}`} aria-label={`${job.liked ? "Unlike" : "Like"} this opportunity; ${job.likeCount} likes`} onClick={() => void toggle("like")} disabled={busy}><Heart size={16} fill={job.liked ? "currentColor" : "none"} /> {job.liked ? "Liked" : "Like"} <span>{job.likeCount}</span></button><button type="button" className={`secondary-button ${job.saved ? "is-saved" : ""}`} aria-label={`${job.saved ? "Remove saved" : "Save"} opportunity; ${job.saveCount} saves`} onClick={() => void toggle("save")} disabled={busy}><Bookmark size={15} fill={job.saved ? "currentColor" : "none"} /> {job.saved ? "Saved" : "Save"} <span>{job.saveCount}</span></button><JobShareMenu job={job} variant="button" onStatus={setNotice} /><JobQuickShareButtons job={job} variant="button" /></div>
        </section>
        <p className="job-view-privacy-note">Listing counts use a random browser ID per job. For aggregate country/region statistics, this site sends the visitor IP to <a href="https://ipwhois.io/terms" target="_blank" rel="noopener noreferrer">IPWhois</a> for an approximate lookup; this site stores only aggregate location totals, not IP addresses or location-linked visitor profiles.</p>
        <div className="detail-layout">
          <div className="detail-content">
            {(job.companyDescription || job.companyWebsiteUrl || job.companyHref) && <section className="detail-section"><span className="eyebrow muted-eyebrow">ABOUT THE ORGANISATION</span><h2>{job.companyName || "Company profile"}</h2>{job.companyDescription && <RichJobText text={job.companyDescription} />}{job.companyWebsiteUrl && <a href={job.companyWebsiteUrl} target="_blank" rel="noreferrer" className="text-link"><Globe2 size={14} />Official company website <ArrowUpRight size={14} /></a>}{job.companyHref && <Link href={job.companyHref} className="text-link">View company profile <ArrowUpRight size={14} /></Link>}</section>}
            {job.isSocialPost ? job.description && <section className="social-post-detail"><div className="social-post-kicker"><span>ORIGINAL SOCIAL ADVERT</span><i>Shared as provided</i></div>{job.imageUrl && <HideBrokenImage className="social-post-detail-image" src={job.imageUrl} alt="Image attached to this social media advert" loading="lazy" />}<RawSocialPostText text={job.description} headline={job.title} organized emailHref={applicationMailto} /></section> : <>
              {job.description && <section className="detail-section"><span className="eyebrow muted-eyebrow">THE OPPORTUNITY</span><h2>About the role</h2>{job.isRemote ? <RawSocialPostText text={job.description} headline={job.title} organized emailHref={applicationMailto} /> : <RichJobText text={job.description} emailHref={applicationMailto} />}</section>}
              {job.responsibilities && <section className="detail-section"><span className="eyebrow muted-eyebrow">THE WORK</span><h2>Responsibilities</h2><RichJobText text={job.responsibilities} forceList="ordered" emailHref={applicationMailto} /></section>}
              {job.qualifications && <section className="detail-section"><span className="eyebrow muted-eyebrow">WHAT YOU'LL NEED</span><h2>Qualifications & requirements</h2><RichJobText text={job.qualifications} forceList="ordered" emailHref={applicationMailto} /></section>}
            </>}
            {job.howToApply && <section className="detail-section"><span className="eyebrow muted-eyebrow">NEXT STEP</span><h2>How to apply</h2><RichJobText text={job.howToApply} forceList={hasMultipleApplicationSteps(job.howToApply) ? "ordered" : false} emailHref={applicationMailto} /></section>}
            {job.applicationUrl && <aside className="apply-card detail-apply-card">
              <span className="eyebrow muted-eyebrow">CLICK TO APPLY</span>
              {getApplicationEmail(job.applicationUrl) ? memberLoading
                ? <span className="secondary-button" aria-live="polite">Checking your account…</span>
                : applicant
                  ? <a className="primary-button apply-button" href={applicationMailto(getApplicationEmail(job.applicationUrl)!)}>EMAIL YOUR APPLICATION <ExternalLink size={16} /></a>
                  : <Link className="primary-button apply-button" href={"/login?returnTo=" + encodeURIComponent("/jobs/" + job.id)}>SIGN IN TO APPLY BY EMAIL <ArrowUpRight size={16} /></Link>
                : <a className="primary-button apply-button" href={job.applicationUrl} target="_blank" rel="noopener noreferrer">APPLY <ExternalLink size={16} /></a>}
              {getApplicationEmail(job.applicationUrl) && applicant && <p className="apply-email-hint">Your account name, email and profile phone number will be added to the email. Attach your CV before sending.</p>}
              <span className="sr-only" aria-live="polite">{notice}</span>
            </aside>}
            {job.sourceUrl && job.sourceUrl !== job.applicationUrl && <a className="source-link" href={job.sourceUrl} target="_blank" rel="noreferrer">View original source page <ExternalLink size={14} /></a>}
            <ApplyHelpCard jobTitle={job.title} />
          </div>
        </div>
      </> : null}
    </main>
    <SiteFooter />
  </div>;
}
