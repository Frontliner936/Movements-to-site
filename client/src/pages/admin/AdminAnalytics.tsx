import { useEffect, useState } from "react";
import { ArrowUpRight, BarChart3, Eye, RefreshCw } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { Link } from "wouter";
import { api } from "@/lib/api";

type JobAnalytics = {
  id: number;
  title: string;
  companyName: string | null;
  location: string | null;
  publishedAt: string | null;
  uniqueVisitors: number;
  lastViewedAt: string | null;
};
type UpdateAnalytics = { id: number; title: string; slug: string; readers: number; views: number };
type CountryAnalytics = { countryCode: string; country: string; visitors: number };
type RegionAnalytics = { countryCode: string; country: string; regionCode: string; region: string; visitors: number };

const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function AdminAnalytics() {
  const [jobs, setJobs] = useState<JobAnalytics[]>([]);
  const [updates, setUpdates] = useState<UpdateAnalytics[] | null>(null);
  const [whatsappChannelClicks, setWhatsappChannelClicks] = useState<number | null>(null);
  const [homepageVisitors, setHomepageVisitors] = useState<number | null>(null);
  const [lastHomepageVisit, setLastHomepageVisit] = useState<string | null>(null);
  const [locationCountries, setLocationCountries] = useState<CountryAnalytics[]>([]);
  const [locationRegions, setLocationRegions] = useState<RegionAnalytics[]>([]);
  const [locationTrackingAvailable, setLocationTrackingAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setRefreshing(true);
    setError("");
    try {
      const result = await api<{ jobs: JobAnalytics[]; updates?: UpdateAnalytics[] | null; whatsappChannelClicks?: number | null; homepageVisitors?: number | null; lastHomepageVisit?: string | null; locationCountries?: CountryAnalytics[]; locationRegions?: RegionAnalytics[]; locationTrackingAvailable?: boolean }>("/api/gm/admin/analytics/jobs");
      setJobs(result.jobs);
      setUpdates(result.updates ?? null);
      setWhatsappChannelClicks(result.whatsappChannelClicks ?? null);
      setHomepageVisitors(result.homepageVisitors ?? null);
      setLastHomepageVisit(result.lastHomepageVisit ?? null);
      setLocationCountries(result.locationCountries ?? []);
      setLocationRegions(result.locationRegions ?? []);
      setLocationTrackingAvailable(result.locationTrackingAvailable ?? false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load visitor analytics.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const visitorsAcrossListings = jobs.reduce((total, job) => total + job.uniqueVisitors, 0);
  const ranked = [...jobs].sort((a, b) => b.uniqueVisitors - a.uniqueVisitors || a.title.localeCompare(b.title));

  return <section className="admin-section analytics-section">
    <div className="admin-page-title">
      <div><span className="eyebrow muted-eyebrow">SITE AUDIENCE</span><h1>Visitor analytics.</h1><p>See homepage reach, job visitors and WhatsApp channel clicks.</p></div>
      <button type="button" className="secondary-button" onClick={() => void load()} disabled={refreshing}><RefreshCw size={14} className={refreshing ? "spin" : ""} />Refresh</button>
    </div>
    {error && <p className="admin-alert error-alert">{error}</p>}
    <div className="overview-stats analytics-summary">
      <div className="overview-stat"><span className="stat-icon"><BarChart3 size={18} /></span><span className="stat-label">Published listings</span><strong>{numberFormat.format(jobs.length)}</strong><small>Jobs currently shown in this report</small></div>
      <div className="overview-stat"><span className="stat-icon"><Eye size={18} /></span><span className="stat-label">Home page visitors</span><strong>{homepageVisitors === null ? "—" : numberFormat.format(homepageVisitors)}</strong><small>{homepageVisitors === null ? "Uses the existing site analytics counter" : lastHomepageVisit ? `Last visit ${dateFormat.format(new Date(lastHomepageVisit))}` : "Browser visits counted once per day"}</small></div>
      <div className="overview-stat"><span className="stat-icon"><Eye size={18} /></span><span className="stat-label">Visitor entries across listings</span><strong>{numberFormat.format(visitorsAcrossListings)}</strong><small>A browser can appear once in more than one job row</small></div>
      <div className="overview-stat"><span className="stat-icon"><FaWhatsapp size={18} /></span><span className="stat-label">WhatsApp channel clicks</span><strong>{whatsappChannelClicks === null ? "—" : numberFormat.format(whatsappChannelClicks)}</strong><small>{whatsappChannelClicks === null ? "Apply the click-metrics migration to enable counting" : "Total clicks on the homepage channel link"}</small></div>
    </div>
    <section className="admin-panel analytics-panel">
      <div className="panel-heading"><div><span className="eyebrow muted-eyebrow">MICHONGO UPDATES</span><h2>Views by update</h2></div>
        <span className="analytics-definition">{updates === null ? "—" : `${numberFormat.format(updates.reduce((total, item) => total + item.views, 0))} total views`}</span></div>
      {updates === null ? <p className="location-analytics-empty">Update views are not available right now.</p> : !updates.length ? <p className="location-analytics-empty">No update views recorded yet.</p> :
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th style={{ textAlign: "left", padding: 8 }}>Update</th><th style={{ textAlign: "right", padding: 8 }}>Readers</th><th style={{ textAlign: "right", padding: 8 }}>Views</th></tr></thead>
          <tbody>{updates.map(item => <tr key={item.id} style={{ borderTop: "1px solid rgba(0,0,0,.1)" }}><td style={{ padding: 8 }}><Link href={`/updates/${item.slug}`}>{item.title}</Link></td><td style={{ textAlign: "right", padding: 8 }}>{numberFormat.format(item.readers)}</td><td style={{ textAlign: "right", padding: 8 }}>{numberFormat.format(item.views)}</td></tr>)}</tbody>
        </table></div>}
    </section>
    <section className="admin-panel location-analytics-panel">
      <div className="panel-heading"><div><span className="eyebrow muted-eyebrow">VISITOR GEOGRAPHY</span><h2>Where visitors are estimated to be</h2></div><span className="analytics-definition">Approximate location from IP address</span></div>
      {!locationTrackingAvailable ? <p className="location-analytics-empty">Location totals will appear after the location analytics database migration is applied.</p> : !locationCountries.length ? <p className="location-analytics-empty">No location totals yet. Counts start as new homepage visits are recorded.</p> : <div className="location-analytics-grid">
        <div><h3>By country</h3><div className="location-analytics-list">{locationCountries.map(item => <div className="location-analytics-row" key={item.countryCode}><span><strong>{item.country}</strong><small>{item.countryCode}</small></span><b>{numberFormat.format(item.visitors)}</b></div>)}</div></div>
        <div><h3>By region</h3><div className="location-analytics-list">{locationRegions.length ? locationRegions.map(item => <div className="location-analytics-row" key={`${item.countryCode}-${item.regionCode || item.region}`}><span><strong>{item.region}</strong><small>{item.country}</small></span><b>{numberFormat.format(item.visitors)}</b></div>) : <p className="location-analytics-empty">No region-level results are available yet.</p>}</div></div>
      </div>}
    </section>
    <section className="admin-panel analytics-panel">
      <div className="panel-heading"><div><span className="eyebrow muted-eyebrow">PUBLISHED JOBS</span><h2>Visitors by opportunity</h2></div><span className="analytics-definition">Unique browsers, counted once per job</span></div>
      {loading ? <div className="admin-loading-inline">Loading visitor analytics…</div> : !ranked.length ? <div className="admin-empty"><span className="admin-empty-symbol"><BarChart3 size={18} /></span><h2>No published jobs to report yet</h2><p>Analytics rows appear after a job is published.</p></div> : <div className="analytics-table-scroll"><table className="analytics-table">
        <thead><tr><th>Opportunity</th><th>Company</th><th>Location</th><th className="analytics-number">Visitors</th><th>Last seen</th><th aria-label="Open job" /></tr></thead>
        <tbody>{ranked.map(job => <tr key={job.id}>
          <td><strong>{job.title}</strong></td>
          <td>{job.companyName || "Not listed"}</td>
          <td>{job.location || "—"}</td>
          <td className="analytics-number"><span className="visitor-count">{numberFormat.format(job.uniqueVisitors)}</span></td>
          <td>{job.lastViewedAt ? dateFormat.format(new Date(job.lastViewedAt)) : "No visitors yet"}</td>
          <td><Link className="analytics-open-link" href={`/jobs/${job.id}`} aria-label={`Open ${job.title}`}><ArrowUpRight size={15} /></Link></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
    <p className="analytics-privacy-note">Homepage totals count one visit per browser per day; job totals count a browser once per job. Country and region are estimated from the visitor IP by IPWhois; that provider receives the IP address. This site stores only country/region aggregate totals for this report, not IP addresses or location-linked visitor IDs. Results may be approximate or unavailable when the provider limit is reached. Clearing browser storage or switching devices/browsers may cause repeat counts.</p>
  </section>;
}
