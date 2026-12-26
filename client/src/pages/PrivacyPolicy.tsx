import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";

const sections: { title: string; points: string[] }[] = [
  { title: "Information you give us", points: [
    "Job seeker accounts: your name, email address and password. We store the password only in a salted, hashed form.",
    "Professional profiles: your full name, phone number, location, profession and, if you upload one, your CV.",
    "CV Checker: your CV and job advert are processed to produce a report. We keep the score, findings, suggestions and target job label, not the files or their text.",
    "Job submissions, messages and recruiter applications: the details you enter in those forms, including contact and payment reference details where requested.",
  ] },
  { title: "Information collected when you use the site", points: [
    "We use your IP address to estimate your country and region for audience totals. The IPWhois service receives the IP address for this lookup. We store only the location totals.",
    "We also use IP addresses in protected form to limit repeated sign-in and other attempts.",
    "A random identifier in your browser is used to count job visitors, record likes and saves, and limit prize wheel spins. Job visitor counting is skipped when your browser sends Do Not Track.",
    "We use cookies to keep you signed in. We use browser storage to remember identifiers and preferences.",
  ] },
  { title: "Advertising", points: [
    "We also use Adsterra to show ads. Adsterra and its advertising partners may collect information such as your IP address, device and browser details, and may use cookies or similar technologies.",
    "We use Google AdSense to show ads. Third party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites.",
    "Google's advertising cookies enable it and its partners to serve ads to you based on your visits to this site and other sites on the Internet.",
    "You can opt out of personalised advertising in Google Ads Settings (adssettings.google.com). You can opt out of some other vendors' cookies for personalised advertising at www.aboutads.info.",
  ] },
  { title: "How we use information", points: [
    "To run your account, publish and review opportunities, answer messages, check CVs, review recruiter applications, understand site traffic and protect the site from misuse.",
    "We send job alert emails only if you turn them on. You can turn them off in your dashboard.",
  ] },
  { title: "Who can see it", points: [
    "Site administrators can see account details, messages and submissions.",
    "Your professional profile is private unless you opt in to the talent directory. If you opt in, administrators can see your profile and CV, and approved recruiters can see your name, phone number, location and profession. Recruiters cannot see your CV.",
    "Our hosting, database and email providers process information to run the service. Our pages load fonts from Google, so Google receives your IP address when they load.",
    "Links to WhatsApp and other websites are covered by their own privacy policies.",
  ] },
  { title: "Your choices", points: [
    "You can leave the talent directory, remove your CV, delete CV reports and turn off email alerts from your dashboard.",
    "You can ask us to see, correct or delete your information, including your account, by emailing frontlinertech@gmail.com.",
    "We keep information while it is needed to provide the service or until we remove it after your request, unless the law requires us to keep it.",
  ] },
];

export default function PrivacyPolicy() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Privacy Policy | Get Mchongo";
    window.scrollTo(0, 0);
    return () => { document.title = previousTitle; };
  }, []);

  return <div className="site-shell">
    <header className="site-header"><div className="header-inner"><Brand /><div className="header-actions"><a className="header-admin-link" href="/">Opportunities</a></div></div></header>
    <main className="contact-page privacy-page">
      <a href="/" className="back-link"><ArrowLeft size={14} /> Back to opportunities</a>
      <section className="contact-intro"><h1>Privacy <em>policy.</em></h1><p>This page explains what Get Mchongo collects, why, and the choices you have. Last updated 26 December 2026.</p></section>
      <div className="privacy-sections">
        {sections.map(section => <section key={section.title}><h2>{section.title}</h2><ul>{section.points.map(point => <li key={point}>{point}</li>)}</ul></section>)}
        <section><h2>Contact us</h2><p>Questions about your privacy: <a href="mailto:frontlinertech@gmail.com">frontlinertech@gmail.com</a> or <a href="tel:+255743738062">+255 743 738 062</a>.</p></section>
      </div>
    </main>
    <SiteFooter />
  </div>;
}
