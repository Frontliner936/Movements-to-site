import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, useLocation } from "wouter";
import { ArrowLeft, Home as HomeIcon } from "lucide-react";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import JobDetail from "./pages/JobDetail";
import SubmitOpportunity from "./pages/SubmitOpportunity";
import ContactUs from "./pages/ContactUs";
import Announcements from "./pages/Announcements";
import MichongoUpdates from "./pages/MichongoUpdates";
import MichongoUpdateDetail from "./pages/MichongoUpdateDetail";
import CompanyProfile from "./pages/CompanyProfile";
import CvServices from "./pages/CvServices";
import MoreJobs from "./pages/MoreJobs";
import RemoteJobs from "./pages/RemoteJobs";
import AboutUs from "./pages/AboutUs";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import MemberAuth from "./pages/MemberAuth";
import MemberDashboard from "./pages/MemberDashboard";
import RecruiterPortal from "./pages/RecruiterPortal";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import NotFound from "./pages/NotFound";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/jobs/:id" component={JobDetail} />
    <Route path="/submit" component={SubmitOpportunity} />
    <Route path="/contact" component={ContactUs} />
    <Route path="/announcements" component={Announcements} />
    <Route path="/updates" component={MichongoUpdates} />
    <Route path="/updates/:slug" component={MichongoUpdateDetail} />
    <Route path="/companies/:id" component={CompanyProfile} />
    <Route path="/cv-services" component={CvServices} />
    <Route path="/more-jobs" component={MoreJobs} />
    <Route path="/remote-jobs" component={RemoteJobs} />
    <Route path="/about-us" component={AboutUs} />
    <Route path="/privacy-policy" component={PrivacyPolicy} />
    <Route path="/admin/login" component={AdminLogin} />
    <Route path="/admin" component={AdminDashboard} />
    <Route path="/signup" component={MemberAuth} />
    <Route path="/login" component={MemberAuth} />
    <Route path="/dashboard" component={MemberDashboard} />
    <Route path="/recruiter" component={RecruiterPortal} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

function FloatingHomeButton() {
  const [location] = useLocation();
  useEffect(() => {
    const updateHeaderScrollState = () => {
      const isScrolled = window.scrollY > 12;
      document.querySelectorAll<HTMLElement>(".site-header").forEach(header => {
        header.classList.toggle("is-scrolled", isScrolled);
      });
    };
    updateHeaderScrollState();
    window.addEventListener("scroll", updateHeaderScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateHeaderScrollState);
  }, [location]);
  if (location === "/") return null;

  return <a className="floating-home-button" href="/" aria-label="Return to the homepage" title="Back to home">
    <span className="floating-home-icon"><HomeIcon size={17} strokeWidth={2.2} aria-hidden="true" /></span>
    <span className="floating-home-label">Home</span>
    <ArrowLeft className="floating-home-arrow" size={13} aria-hidden="true" />
  </a>;
}

function TopAd() {
  const [location] = useLocation();
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  if (location.startsWith("/admin") || location === "/dashboard") return null;
  const [width, height] = wide ? [728, 90] : [320, 50];
  return <div style={{ display: "flex", justifyContent: "center", padding: "8px 0" }}>
    <iframe key={width} src={`/ad-${width}x${height}.html`} title="Advertisement" width={width} height={height} scrolling="no" style={{ border: 0 }} />
  </div>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster richColors position="top-right" /><TopAd /><Router /><FloatingHomeButton /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
