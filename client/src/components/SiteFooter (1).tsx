import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";
import { Brand } from "@/components/Brand";

export function SiteFooter() {
  return <footer className="site-footer">
    <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
      <iframe src="/ad-300x250.html" title="Advertisement" width={300} height={250} scrolling="no" style={{ border: 0 }} />
    </div>
    <div className="footer-main">
      <div className="footer-brand-copy"><Brand light /><p>Made for the next move.</p><span className="footer-brand-note">Jobs, career resources, and opportunities for Tanzanians.</span></div>
      <div className="footer-contact" id="contact">
        <span className="footer-contact-title">Contact us</span>
        <a href="tel:+255743738062"><Phone size={13} aria-hidden="true" /><span>+255 743 738 062</span></a>
        <a href="mailto:frontlinertech@gmail.com"><Mail size={13} aria-hidden="true" /><span>frontlinertech@gmail.com</span></a>
      </div>
      <div className="footer-useful-links" aria-labelledby="footer-useful-links-title">
        <span className="footer-contact-title" id="footer-useful-links-title">Useful links</span>
        <div className="footer-useful-links-list">
          <a className="footer-useful-link" href="https://portal.ajira.go.tz/" target="_blank" rel="noopener noreferrer">Ajira Portal</a>
          <a className="footer-useful-link" href="https://www.michaelpageafrica.com/advice/career-advice/job-interview-tips/top-10-interview-questions-and-how-answer-them" target="_blank" rel="noopener noreferrer">Interview questions</a>
          <a className="footer-useful-link" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT</a>
          <a className="footer-useful-link" href="https://www.utumishi.go.tz/pages/remuneration-and-staff-welfare" target="_blank" rel="noopener noreferrer">Government salary scale</a>
          <a className="footer-useful-link" href="https://matokeo.necta.go.tz/" target="_blank" rel="noopener noreferrer">NECTA results</a>
          <a className="footer-useful-link" href="https://jobs.kazi.go.tz/" target="_blank" rel="noopener noreferrer">Kazi Portal</a>
          <a className="footer-useful-link" href="https://www.veta.go.tz/" target="_blank" rel="noopener noreferrer">VETA courses</a>
          <a className="footer-useful-link" href="https://www.nactvet.go.tz/student-information-verification" target="_blank" rel="noopener noreferrer">NACTVET verification</a>
          <a className="footer-useful-link" href="https://kazi.go.tz/uploads/documents/en-1776351342-ELRA,%20CAP%20366.pdf" target="_blank" rel="noopener noreferrer">Employment rights (Mainland)</a>
        </div>
      </div>
      <a className="footer-cv-services-link" href="/cv-services"><span><strong>CV Services</strong><small>Compare packages and get personalized support</small></span><ArrowRight size={16} aria-hidden="true" /></a>
    </div>
    <div className="footer-bottom-row">
      <nav className="footer-links" aria-label="Footer navigation"><a href="/">Opportunities</a><a href="/announcements">Announcements</a><a href="/updates">Michongo Updates</a><a href="/submit">Post a job</a><a href="/signup">Create job seeker account</a><a href="/login">Member sign in</a><a href="/recruiter">Join as a recruiter</a><a href="/contact"><MessageCircle size={13} />Send a message</a><a href="/privacy-policy">Privacy Policy</a><a href="/admin/login">Admin access</a></nav>
      <span className="footer-year">© {new Date().getFullYear()} GET MCHONGO</span>
    </div>
    <p className="footer-location-disclosure">We use visitor IP addresses to estimate country and region for aggregate audience statistics. IPWhois receives the IP for lookup; this site stores aggregate location totals only. <a href="https://ipwhois.io/terms" target="_blank" rel="noopener noreferrer">About the lookup provider</a>.</p>
    <div style={{ display: "flex", justifyContent: "center", padding: "16px 0" }}>
      <iframe src="/ad-160x300.html" title="Advertisement" width={160} height={300} scrolling="no" style={{ border: 0 }} />
    </div>
  </footer>;
}
