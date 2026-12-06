import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Search, Sparkles } from "lucide-react";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { api, michongoUpdateCategories, type MichongoUpdate, type MichongoUpdateCategory } from "@/lib/api";

const labelFor = (value: MichongoUpdateCategory) => michongoUpdateCategories.find(item => item.value === value)?.label ?? "Update";

export default function MichongoUpdates() {
  const [items, setItems] = useState<MichongoUpdate[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"" | MichongoUpdateCategory>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { document.title = "Michongo Updates — Get Mchongo"; }, []);
  useEffect(() => {
    setLoading(true); setError("");
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(); if (query.trim()) params.set("q", query.trim()); if (category) params.set("category", category);
      api<{ updates: MichongoUpdate[] }>(`/api/gm/michongo-updates${params.toString() ? `?${params}` : ""}`)
        .then(data => setItems(data.updates)).catch(reason => setError(reason instanceof Error ? reason.message : "Updates could not be loaded."))
        .finally(() => setLoading(false));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, category]);

  return <div className="site-shell michongo-updates-shell">
    <header className="site-header"><div className="header-inner"><Brand /><div className="header-actions"><a className="header-submit-link" href="/submit">Post a job <ArrowRight size={14} /></a><a className="header-admin-link" href="/">Opportunities</a></div></div></header>
    <main className="michongo-updates-page">
      <a href="/" className="back-link"><ArrowLeft size={14} /> Back to opportunities</a>
      <section className="michongo-updates-hero"><span className="eyebrow"><span className="eyebrow-dot" />MICHONGO UPDATES</span><h1>News, results and <em>useful updates.</em></h1><p>Matokeo, habari, matangazo, opportunities and important information from Michongo.</p></section>
      <section className="michongo-updates-toolbar" aria-label="Filter updates">
        <label className="michongo-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search updates" aria-label="Search updates" /></label>
        <div className="michongo-category-tabs"><button type="button" className={!category ? "active" : ""} onClick={() => setCategory("")}>All</button>{michongoUpdateCategories.map(item => <button type="button" key={item.value} className={category === item.value ? "active" : ""} onClick={() => setCategory(item.value)}>{item.label}</button>)}</div>
      </section>
      {error && <div className="submission-error" role="alert">{error}</div>}
      {loading ? <p className="michongo-updates-empty">Loading updates…</p> : items.length ? <div className="michongo-updates-grid">{items.map(item => <article className={`michongo-update-card${item.featured ? " featured" : ""}`} key={item.id}>
        {item.imageUrl ? <img src={item.imageUrl} alt={item.imageCaption || item.title} loading="lazy" /> : <div className="michongo-update-card-placeholder"><Sparkles size={24} /></div>}
        <div className="michongo-update-card-body"><div className="michongo-update-meta"><span>{labelFor(item.category)}</span><time dateTime={item.publishedAt ?? item.createdAt}><CalendarDays size={13} />{new Date(item.publishedAt ?? item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time></div><h2>{item.title}</h2>{item.excerpt && <p>{item.excerpt}</p>}<a className="text-link" href={`/updates/${item.slug}`}>Read full update <ArrowRight size={14} /></a></div>
      </article>)}</div> : <div className="michongo-updates-empty"><Sparkles size={22} /><p>{query || category ? "No updates match your search." : "No Michongo Updates have been published yet."}</p></div>}
    </main>
    <SiteFooter />
  </div>;
}
