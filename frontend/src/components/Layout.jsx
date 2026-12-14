import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Lenis from "lenis";
import { AdminBar } from "@/components/AdminBar";
import { AffiliateTracker } from "@/components/AffiliateTracker";
import { PageViewTracker } from "@/components/PageViewTracker";
import { SearchDialog } from "@/components/SearchDialog";
import { SocialMenu } from "@/components/SocialMenu";
import { CookieBanner, openCookieBanner } from "@/components/CookieBanner";

const LOGO_URL = "https://customer-assets-0z36b82j.emergentagent.net/job_dalla-a-alla-z-1--969mlcfq/artifacts/2b81c75a8e457b35_Gemini_Generated_Image_vqzfj5vqzfj5vqzf.png";

export const Logo = ({ className = "size-12", testId }) => (
  <span className={`block shrink-0 overflow-hidden rounded-full bg-white ${className}`} data-testid={testId}>
    <img src={LOGO_URL} alt="Logo Alice NowHere Project" className="size-full object-cover" />
  </span>
);

const SiteTitle = ({ className = "", testId }) => (
  <span className={`site-title font-display ${className}`} data-testid={testId}>
    <span className="text-[#4caac9]">Alice</span> <span className="text-[#ef4db4]">NowHere</span> <span className="text-[#4caac9]">Project</span>
  </span>
);

const navCls = ({ isActive }) => `whitespace-nowrap text-sm font-semibold transition-colors hover:text-brand-pink ${isActive ? "text-brand-pink" : ""}`;

export const Layout = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15 });
    let id;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    return () => { cancelAnimationFrame(id); lenis.destroy(); };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-paper text-brand-blue-deep">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-brand-blue-deep/10 bg-paper/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-5 py-3">
          <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
            <Logo testId="nav-logo-image" className="size-11 sm:size-12" />
            <SiteTitle className="text-lg sm:text-xl" testId="nav-site-title" />
          </Link>
          <nav className="order-3 flex w-full items-center gap-x-3 overflow-x-auto pb-1 sm:gap-x-5 lg:order-2 lg:ml-auto lg:w-auto lg:overflow-visible lg:pb-0">
            <NavLink to="/" end className={navCls} data-testid="nav-home">Home</NavLink> 
            <NavLink to="/about" className={navCls} data-testid="nav-about">About</NavLink>
            <NavLink to="/mappa" className={navCls} data-testid="nav-mappa">Mappa A-Z</NavLink>
            <NavLink to="/cosa-porto-con-me" className={navCls} data-testid="nav-cosa-porto">Cosa porto con me</NavLink>
            <NavLink to="/galleria" className={navCls} data-testid="nav-galleria">Galleria</NavLink>
            <SocialMenu />
          </nav>
          <div className="order-2 lg:order-3"><SearchDialog /></div>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <AdminBar />
      <PageViewTracker />
      <AffiliateTracker />
      <CookieBanner />
      <footer className="bg-brand-blue-deep px-5 py-10 text-sm text-white/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <span className="flex items-center gap-3"><Logo className="size-14" testId="footer-logo" /><SiteTitle className="text-xl" testId="footer-site-title" /></span>
          <div className="flex flex-wrap items-center gap-4">
         <Link to="/privacy-policy" className="hover:text-white hover:underline">
           Privacy &amp; Cookie Policy
         </Link>
         <button
           type="button"
           onClick={openCookieBanner}
           className="hover:text-white hover:underline"
           data-testid="footer-cookie-preferences"
         >
           Preferenze cookie
         </button>
         <span>Dalla A alla Z · 2026</span>
       </div>
        </div>
      </footer>
    </div>
  );
};
