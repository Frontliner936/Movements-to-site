import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, ArrowRight, BriefcaseBusiness, ChevronDown, Search, Sparkles, Star, Menu, X, LogOut } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { Brand } from "@/components/Brand";
import { EmptyBoardIllustration } from "@/components/EditorialVisuals";
import { HideBrokenImage } from "@/components/HideBrokenImage";
import { JobCard } from "@/components/JobCard";
import { SiteFooter } from "@/components/SiteFooter";
import ChristmasChallenge from "@/components/ChristmasChallenge";
import { announcementKinds, api, recordHomeView, recordWhatsAppChannelClick, type Announcement, type Job } from "@/lib/api";

const INITIAL_JOB_COUNT = 9;
const heroPhoto = { src: "/images/homepage-hero-woman.webp?v=2", alt: "A young Black woman with braided hair, a backpack, and notebooks on a modern campus." };

function ChannelPopup() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const today = new Date().toDateString();
    const timer = window.setTimeout(() => {
      try {
        if (localStorage.getItem("gm-channel-popup") === today) return;
        localStorage.setItem("gm-channel-popup", today);
      } catch { /* Storage can be unavailable in private browsing. */ }
      setOpen(true);
    }, 10000);
    return () => window.clearTimeout(timer);
  }, []);
  if (!open) return null;
  return <div role="dialog" aria-modal="true" aria-label="Jiunge na channel ya WhatsApp" onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
    <div onClick={event => event.stopPropagation()} style={{ width: "100%", maxWidth: 360, background: "#0f5c45", color: "#fff", border: "4px solid #e0b341", borderRadius: 18, padding: 24, textAlign: "center" }}>
      <h2 style={{ color: "#ffe39a", margin: "0 0 10px", fontSize: 22 }}>Usipitwe na nafasi za kazi!</h2>
      <p style={{ margin: "0 0 18px" }}>Jiunge na channel yetu ya WhatsApp upate matangazo mapya.</p>
      <a href="https://whatsapp.com/channel/0029Vb6lza03wtb62igZVt0V" target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} style={{ display: "block", background: "#25d366", color: "#fff", fontWeight: 700, padding: 14, borderRadius: 10, textDecoration: "none" }}>Jiunge Sasa</a>
      <button type="button" onClick={() => setOpen(false)} style={{ marginTop: 10, background: "none", border: 0, color: "#ffe39a", cursor: "pointer", padding: 8 }}>Baadaye</button>
    </div>
  </div>;
}

export default function Home() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [view, setView] = useState<"all" | "saved">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [memberSignedIn, setMemberSignedIn] = useState(false);
  const [remoteJobsCount, setRemoteJobsCount] = useState<number | null>(null);
  const [siteMenuOpen, setSiteMenuOpen] = useState(false);
  const siteMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!siteMenuOpen) return;
    const handleOutsideClick = (event: PointerEvent) => {
      if (siteMenuRef.current && !siteMenuRef.current.contains(event.target as Node)) setSiteMenuOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setSiteMenuOpen(false); };
    document.addEventListener("click", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("click", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [siteMenuOpen]);
  

  async function signOutMember() {
    try {
      const result = await api<{ authenticated: boolean }>("/api/gm/member/logout", { method: "POST", body: "{}" });
      if (result.authenticated === false) {
        setMemberSignedIn(false);
        window.location.assign("/");
        return;
      }
      throw new Error("The sign-out request did not confirm that your session ended.");
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Could not sign out. Please try again.");
    }
  }

  useEffect(() => { recordHomeView(); }, []);

  useEffect(() => {
    let alive = true;
    api<{ authenticated: boolean }>("/api/gm/member/session").then(result => { if (alive) setMemberSignedIn(result.authenticated); }).catch(() => { if (alive) setMemberSignedIn(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    api<{ total?: number; jobs: Job[] }>("/api/gm/jobs?remote=true")
      .then(data => { if (alive) setRemoteJobsCount(typeof data.total === "number" ? data.total : data.jobs.length); })
      .catch(() => { if (alive) setRemoteJobsCount(null); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    api<{ announcements: Announcement[] }>("/api/gm/announcements")
      .then(data => { if (alive) setAnnouncements(data.announcements.filter(item => item.status === "published").slice(0, 3)); })
      .catch(() => { if (alive) setAnnouncements([]); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("category", category);
    if (location) params.set("location", location);
    api<{ jobs: Job[]; categories: string[]; locations: string[] }>(`/api/gm/jobs?${params.toString()}`)
      .then(data => { if (alive) { setJobs(data.jobs); setCategories(data.categories); setLocations(data.locations); } })
      .catch(reason => { if (alive) setError(reason instanceof Error ? reason.message : "Job listings could not be loaded."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [query, category, location]);

  const visibleJobs = useMemo(() => (view === "saved" ? jobs.filter(job => job.saved) : jobs).filter(job => !job.isRemote), [jobs, view]);
  const promotedJobs = useMemo(() => (view === "all" ? visibleJobs.filter(job => job.isPromoted).slice(0, 3) : []), [visibleJobs, view]);
  const regularJobs = useMemo(() => { const promotedIds = new Set(promotedJobs.map(job => job.id)); return visibleJobs.filter(job => !promotedIds.has(job.id)); }, [visibleJobs, promotedJobs]);
  const displayedJobs = regularJobs.slice(0, INITIAL_JOB_COUNT);
  const refreshJobs = () => { void api<{ jobs: Job[] }>(`/api/gm/jobs?${new URLSearchParams({ ...(query ? { q: query } : {}), ...(category ? { category } : {}), ...(location ? { location } : {}) })}`).then(data => setJobs(data.jobs)); };
  const moreJobsUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("category", category);
    if (location) params.set("location", location);
    if (view === "saved") params.set("view", "saved");
    const search = params.toString();
    return `/more-jobs${search ? `?${search}` : ""}`;
  }, [query, category, location, view]);
  const clearFilters = () => { setQuery(""); setCategory(""); setLocation(""); setView("all"); };

  return (
    <div className="site-shell">
      <ChannelPopup />
      <header className="site-header home-page-header">
        <div className="header-inner"><Brand /><div className="home-pill-navbar"><nav className="main-nav" aria-label="Main navigation"><a className="nav-current" href="#opportunities">Opportunities</a></nav><div className="header-actions"><div className="remote-jobs-nav-group"><a className="remote-jobs-nav-link" href="/remote-jobs">View Remote Jobs <ArrowRight size={14} /></a>{remoteJobsCount !== null && <span className="remote-jobs-nav-count" role="status" aria-label={`${remoteJobsCount} remote ${remoteJobsCount === 1 ? "job" : "jobs"} available`} title={`${remoteJobsCount} remote ${remoteJobsCount === 1 ? "job" : "jobs"} available`}>{remoteJobsCount}</span>}</div><a className="michongo-updates-nav-link" href="/updates">Michongo Updates <ArrowRight size={14} /></a><a className="header-submit-link" href="/submit">Post a job <ArrowRight size={14} /></a><a className="header-contact-link" href="/about-us">About us</a><a className="member-nav-login" href={memberSignedIn ? "/dashboard" : "/login"}>{memberSignedIn ? "My dashboard" : "Sign in"}</a>{!memberSignedIn && <a className="member-nav-signup" href="/signup">Join</a>}{memberSignedIn && <button className="member-nav-login" type="button" onClick={() => void signOutMember()}><LogOut size={14} /> Sign out</button>}</div></div></div>
      </header>
      <div className="gm-ticker" style={{ overflow: "hidden", whiteSpace: "nowrap", background: "#0f5c45", color: "#ffe39a", borderTop: "3px solid #e0b341", borderBottom: "3px solid #e0b341", padding: "10px 0", fontWeight: 700 }}>
        <style>{"@keyframes gm-ticker{from{transform:translateX(0)}to{transform:translateX(-100%)}} .gm-ticker span{display:inline-block;padding-left:100%;animation:gm-ticker 40s linear infinite} .gm-ticker:hover span{animation-play-state:paused} @media (prefers-reduced-motion:reduce){.gm-ticker{white-space:normal!important;text-align:center}.gm-ticker span{animation:none;padding:0 12px}}"}</style>
        <span>⚠️ Angalizo: Kazi zote ni bure, usilipie kupata kazi ★ ✨ Karibu Get Mchongo! Pata nafasi mpya za kazi na fursa ★ Unahitaji msaada wa CV na maombi ya kazi? WhatsApp 0743 738 062 ★ Gharama TSh 7,000 ★ Huduma ya usajili wa Ajira Portal na TaESA kwa graduates ✨</span>
      </div>
      <div className="standalone-site-menu" ref={siteMenuRef}><button className="site-menu-toggle" type="button" aria-expanded={siteMenuOpen} aria-controls="site-menu-dropdown" onClick={() => setSiteMenuOpen(open => !open)}><span className="sr-only">{siteMenuOpen ? "Close navigation" : "Open navigation"}</span>{siteMenuOpen ? <X size={22} /> : <Menu size={22} />}</button>{siteMenuOpen && <nav className="site-menu-dropdown" id="site-menu-dropdown" aria-label="Website menu" onClick={event => event.stopPropagation()}><a href="#opportunities" onClick={() => setSiteMenuOpen(false)}>Browse opportunities</a><a href="/remote-jobs" onClick={() => setSiteMenuOpen(false)}>Remote jobs</a><a href="/updates" onClick={() => setSiteMenuOpen(false)}>Michongo Updates</a><a href="/announcements" onClick={() => setSiteMenuOpen(false)}>Latest announcements</a><a href="/submit" onClick={() => setSiteMenuOpen(false)}>Post a job</a><a href="/about-us" onClick={() => setSiteMenuOpen(false)}>About Get Mchongo</a><a href={memberSignedIn ? "/dashboard" : "/login"} onClick={() => setSiteMenuOpen(false)}>{memberSignedIn ? "My dashboard" : "Sign in"}</a><a href="/signup" onClick={() => setSiteMenuOpen(false)}>Create an account</a>{memberSignedIn && <button className="site-menu-signout" type="button" onClick={() => void signOutMember()}><LogOut size={15} /> Sign out</button>}</nav>}</div>

      <main>
        <div className="home-top-band">
        <section className="hero-wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <a className="whatsapp-channel-link" href="https://whatsapp.com/channel/0029Vb6lza03wtb62igZVt0V" target="_blank" rel="noopener noreferrer" aria-label="Join our WhatsApp channel" onClick={recordWhatsAppChannelClick}>
              <FaWhatsapp size={16} aria-hidden="true" />
              <span>Join channel</span>
            </a>
            <a href="#opportunities" className="hero-cta">Explore opportunities <ArrowDownRight size={17} /></a>
          </div>

        </section>

        <ChristmasChallenge />

        {announcements.length > 0 && (
          <section className="home-announcements" aria-labelledby="home-announcements-title">
            <div className="home-announcements-heading">
              <div>
                <span className="eyebrow muted-eyebrow">STAY IN THE KNOW</span>
                <h2 id="home-announcements-title">Latest <em>announcements.</em></h2>
              </div>
              <a className="text-link" href="/announcements">View more <ArrowRight size={15} /></a>
            </div>
            <div className="home-announcements-grid">
              {announcements.map(item => (
                <article className="home-announcement-card" key={item.id}>
                  {item.imageUrl ? <HideBrokenImage key={item.imageUrl} src={item.imageUrl} alt={item.imageCaption || item.title} loading="lazy" /> : <div className="home-announcement-icon"><Sparkles size={20} /></div>}
                  <div className="home-announcement-content">
                    <div className="announcement-meta"><span className="announcement-kind">{announcementKinds.find(kind => kind.value === item.kind)?.label ?? "News"}</span><time dateTime={item.publishedAt ?? item.createdAt}>{new Date(item.publishedAt ?? item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</time></div>
                    <h3>{item.title}</h3>
                    {item.body && <p>{item.body}</p>}\n                    <a className="text-link home-announcement-view" href="/announcements">View full advert <ArrowRight size={14} /></a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        </div>

        <section className="opportunities-section" id="opportunities" aria-labelledby="opportunities-title">
          <div className="section-heading-row">
            <div><span className="eyebrow muted-eyebrow">FIND YOUR OPENING</span><h2 id="opportunities-title">Opportunities <span className="heading-period">.</span></h2></div>
            <div className="section-side-note"><span>01</span><p>Every listing links back<br />to its original application.</p></div>
          </div>
          <div className="search-panel">
            <label className="search-input-wrap"><Search size={20} /><span className="sr-only">Search by role or company</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Role, company or keyword" type="search" /></label>
            <label className="filter-select-wrap"><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map(option => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={15} /></label>
            <label className="filter-select-wrap"><span className="sr-only">Filter by location</span><select value={location} onChange={event => setLocation(event.target.value)}><option value="">All locations</option>{locations.map(option => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={15} /></label>
            <button className="search-button" type="button" onClick={() => { const el = document.querySelector<HTMLInputElement>(".search-input-wrap input"); el?.focus(); }}>Search <ArrowRight size={16} /></button>
          </div>

          <div className="listing-bar">
            <div className="listing-count"><BriefcaseBusiness size={15} /><span>{loading ? "Finding openings…" : `${jobs.length} ${jobs.length === 1 ? "opportunity" : "opportunities"}`}</span></div>
            <div className="listing-toggle" role="group" aria-label="Listings view"><button type="button" className={view === "all" ? "toggle-active" : ""} onClick={() => setView("all")}>All openings</button><button type="button" className={view === "saved" ? "toggle-active" : ""} onClick={() => setView("saved")}>Saved <span className="toggle-heart">♥</span></button></div>
          </div>

          {error ? <div className="notice-card error-card"><strong>Could not load listings.</strong><p>{error}</p><button type="button" className="text-link" onClick={() => window.location.reload()}>Try again <ArrowRight size={14} /></button></div> : null}
          {!error && loading ? <div className="loading-state"><span className="loading-dot" /><span>Looking for the right opportunity…</span></div> : null}
          {!error && !loading && promotedJobs.length > 0 ? <section className="promoted-jobs-block" aria-labelledby="promoted-jobs-title">
            <div className="promoted-jobs-heading">
              <span className="promoted-jobs-star" aria-hidden="true"><Star size={24} fill="currentColor" /></span>
              <div className="promoted-jobs-titles"><span className="promoted-jobs-eyebrow">HAND-PICKED OPPORTUNITIES</span><h2 id="promoted-jobs-title">Promoted Jobs</h2><p>Top openings you should not miss. Apply early!</p></div>
              <span className="promoted-jobs-count">{promotedJobs.length} featured</span>
            </div>
            <div className="jobs-feed promoted-jobs-feed">{promotedJobs.map(job => <JobCard key={job.id} job={job} onChanged={refreshJobs} />)}</div>
          </section> : null}
          {!error && !loading && promotedJobs.length > 0 && regularJobs.length > 0 ? <div className="other-opportunities-heading"><span>OTHER OPPORTUNITIES</span></div> : null}
          {!error && !loading && regularJobs.length > 0 ? <div className="jobs-feed" id="jobs-feed">{displayedJobs.map(job => <JobCard key={job.id} job={job} onChanged={refreshJobs} />)}</div> : null}
          {!error && !loading && regularJobs.length > displayedJobs.length ? <div className="jobs-load-more">
            <a className="jobs-load-more-button" href={moreJobsUrl}><span>View more jobs</span><ArrowDownRight size={17} aria-hidden="true" /></a>
            <span className="jobs-load-more-status">Showing the first {displayedJobs.length} of {regularJobs.length} opportunities</span>
          </div> : null}
          {!error && !loading && visibleJobs.length === 0 ? (
            <div className="empty-opportunities">
              <div className="empty-board-illustration" aria-hidden="true"><EmptyBoardIllustration /><span className="empty-art-orbit" /><span className="empty-art-spark">✳</span></div>
              <div className="empty-stamp"><Sparkles size={19} /></div>
              <span className="eyebrow muted-eyebrow">{view === "saved" ? "YOUR SHORTLIST" : "THE BOARD IS OPEN"}</span>
              <h3>{view === "saved" ? "Nothing saved just yet." : (query || category || location) ? "No openings match those filters." : "The next opportunity starts with a listing."}</h3>
              <p>{view === "saved" ? "Tap the bookmark on a listing to keep it here for later." : (query || category || location) ? "Try a different title, category or location — or clear your filters." : "We're ready to share verified opportunities as they come in. Check back soon, or clear your search and try another filter."}</p>
              {(query || category || location || view === "saved") && <button className="secondary-button" type="button" onClick={clearFilters}>Show all opportunities <ArrowRight size={15} /></button>}
              {!jobs.length && !query && !category && !location && view === "all" && <div className="empty-board-actions"><a className="empty-submit-link" href="/submit">Employer? Submit an opportunity <ArrowRight size={14} /></a><a className="empty-admin-link" href="/admin/login">Administrator? Add the first listing <ArrowRight size={14} /></a></div>}
            </div>
          ) : null}
        </section>


      </main>

      <SiteFooter />
    </div>
  );
}
