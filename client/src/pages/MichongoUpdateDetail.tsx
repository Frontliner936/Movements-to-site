import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Copy, ExternalLink, FileText, Share2 } from "lucide-react";
import { ApplyHelpCard } from "@/components/ApplyHelpCard";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { WHATSAPP_CHANNEL_URL } from "@/components/WhatsAppChannelLink";
import { api, michongoUpdateCategories, type MichongoUpdate } from "@/lib/api";
import { FaLinkedin } from "react-icons/fa6";
import { SiFacebook, SiInstagram, SiTelegram, SiWhatsapp, SiX } from "react-icons/si";

function categoryLabel(value: MichongoUpdate["category"]) { return michongoUpdateCategories.find(item => item.value === value)?.label ?? "Update"; }
function WhatsAppChannelCta() {
  return <a className="michongo-whatsapp-cta" href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer" aria-label="KUJIUNGA NASI WHATSAPP">
    KUJIUNGA NASI WHATSAPP
  </a>;
}
function ArticleContent({ content }: { content: string | null }) {
  if (!content) return <div className="michongo-article-content"><WhatsAppChannelCta /></div>;
  const blocks = content.split(/\n{2,}/);
  const middleIndex = Math.max(1, Math.ceil(blocks.length / 2));
  return <div className="michongo-article-content">{blocks.map((block, index) => {
    const trimmed = block.trim();
    let renderedBlock: ReactNode = null;
    if (trimmed.startsWith("## ")) renderedBlock = <h2 key={index}>{trimmed.slice(3)}</h2>;
    else {
      const lines = trimmed.split("\n");
      if (lines.every(line => line.trim().startsWith("- "))) renderedBlock = <ul key={index}>{lines.map((line, itemIndex) => <li key={itemIndex}>{line.trim().slice(2)}</li>)}</ul>;
      else if (trimmed) renderedBlock = <p key={index}>{lines.map((line, lineIndex) => <span key={lineIndex}>{line}{lineIndex < lines.length - 1 && <br />}</span>)}</p>;
    }
    return <Fragment key={`article-block-${index}`}>{renderedBlock}{index + 1 === middleIndex && <WhatsAppChannelCta />}</Fragment>;
  })}</div>;
}

export default function MichongoUpdateDetail({ params }: { params: { slug: string } }) {
  const [item, setItem] = useState<MichongoUpdate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const encodedSlug = encodeURIComponent(params.slug);
    void api(`/api/gm/michongo-updates/${encodedSlug}/view`, { method: "POST", body: "{}" }).catch(() => undefined);
    api<{ update: MichongoUpdate }>(`/api/gm/michongo-updates/${encodedSlug}`)
      .then(data => { setItem(data.update); document.title = `${data.update.title} — Michongo Updates`; })
      .catch(reason => setError(reason instanceof Error ? reason.message : "This update could not be loaded."))
      .finally(() => setLoading(false));
  }, [params.slug]);
  async function copyLink() { try { await navigator.clipboard.writeText(window.location.href); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } }
  async function shareToInstagram() { await copyLink(); window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer"); }
  async function share() { if (!item) return; if (navigator.share) await navigator.share({ title: item.title, text: item.excerpt ?? item.title, url: window.location.href }).catch(() => undefined); else await copyLink(); }
  if (loading) return <div className="site-shell"><main className="michongo-detail-page"><p className="michongo-updates-empty">Loading update…</p></main></div>;
  if (error || !item) return <div className="site-shell"><main className="michongo-detail-page"><a href="/updates" className="back-link"><ArrowLeft size={14} /> Back to Michongo Updates</a><div className="submission-error">{error || "This update was not found."}</div></main></div>;
  const encodedUrl = encodeURIComponent(window.location.href);
  const encodedTitle = encodeURIComponent(item.title);
  return <div className="site-shell michongo-detail-shell">
    <header className="site-header"><div className="header-inner"><Brand /><div className="header-actions"><a className="header-submit-link" href="/submit">Post a job <ArrowRight size={14} /></a><a className="header-admin-link" href="/">Opportunities</a></div></div></header>
    <main className="michongo-detail-page"><a href="/updates" className="back-link"><ArrowLeft size={14} /> Back to Michongo Updates</a>
      <article className="michongo-article">
        <div className="michongo-article-heading"><span className="michongo-update-label">{categoryLabel(item.category)}</span><h1>{item.title}</h1><div className="michongo-article-meta"><CalendarDays size={14} /> Published {new Date(item.publishedAt ?? item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</div></div>
        <WhatsAppChannelCta />
        {item.imageUrl && <figure className="michongo-article-image"><img src={item.imageUrl} alt={item.imageCaption || item.title} />{item.imageCaption && <figcaption>{item.imageCaption}</figcaption>}</figure>}
        {item.excerpt && <p className="michongo-article-lead">{item.excerpt}</p>}
        <ArticleContent content={item.content} />
        <div className="michongo-article-actions">
          {item.pdfUrl && <a className="secondary-button" href={item.pdfUrl} download={item.pdfName || "michongo-update.pdf"}><FileText size={15} />Download PDF</a>}
          {item.linkUrl && <a className="secondary-button" href={item.linkUrl} target="_blank" rel="noopener noreferrer nofollow">{item.linkLabel || "Open official link"}<ExternalLink size={15} /></a>}
        </div>
        <div className="michongo-share"><strong><Share2 size={15} /> Share this update</strong><div className="michongo-share-buttons">
          <a href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`} target="_blank" rel="noopener noreferrer"><SiWhatsapp aria-hidden="true" />WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noopener noreferrer"><SiFacebook aria-hidden="true" />Facebook</a>
          <a href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`} target="_blank" rel="noopener noreferrer"><SiTelegram aria-hidden="true" />Telegram</a>
          <a href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`} target="_blank" rel="noopener noreferrer"><SiX aria-hidden="true" />X</a>
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`} target="_blank" rel="noopener noreferrer"><FaLinkedin aria-hidden="true" />LinkedIn</a>
          <button type="button" onClick={() => void shareToInstagram()}><SiInstagram aria-hidden="true" />Instagram</button>
          <button type="button" onClick={() => void copyLink()}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy link"}</button>
          <button type="button" onClick={() => void share()}><Share2 size={14} />More</button>
        </div></div>
      </article>
      <ApplyHelpCard jobTitle={item.title} />
    </main><SiteFooter />
  </div>;
}
