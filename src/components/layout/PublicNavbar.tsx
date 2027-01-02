import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';
import { PublicRoute } from '../../types';

interface PublicNavbarProps {
  activePage: PublicRoute;
  onNavigatePublic: (page: PublicRoute) => void;
  onOpenAuth: (page: 'login' | 'signup') => void;
  onOpenDemoDashboard: () => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  activePage,
  onNavigatePublic,
  onOpenAuth,
  onOpenDemoDashboard,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const primaryItems: { id: string; label: string; action: () => void; active?: boolean }[] = [
    { id: 'landing', label: 'Overview', action: () => onNavigatePublic('landing'), active: activePage === 'landing' },
    { id: 'features', label: 'Features', action: () => onNavigatePublic('features'), active: activePage === 'features' },
    { id: 'pricing', label: 'Pricing', action: () => onNavigatePublic('pricing'), active: activePage === 'pricing' },
    { id: 'demo', label: 'Demo', action: onOpenDemoDashboard },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-150 border-b ${
        scrolled
          ? 'bg-[#FCFBF8]/95 dark:bg-[#14110F]/95 backdrop-blur-lg border-[#DED6C6] dark:border-[#3A3028] shadow-[0_8px_28px_-16px_rgba(43,33,24,0.18)]'
          : 'bg-[#FCFBF8]/88 dark:bg-[#14110F]/88 backdrop-blur-md border-[#EAE3D6] dark:border-[#2C241E]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => onNavigatePublic('landing')}
          className="group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7256E8] rounded-md shrink-0 transition-opacity hover:opacity-90"
          aria-label="AgentPilot Home"
        >
          <BrandLogo size="md" />
        </button>

        {/* Zone 2: Refined frosted parchment track pill navigation */}
        <nav
          className="hidden md:flex items-center p-1 rounded-full bg-[#F3EEE3]/90 dark:bg-[#1E1915]/90 border border-[#E2DACB] dark:border-[#3A3028] shadow-[inset_0_1px_2px_rgba(43,33,24,0.04)]"
          aria-label="Primary navigation"
        >
          {primaryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.action}
              className={`relative px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7256E8] ${
                item.active
                  ? 'text-[#2B2118] dark:text-[#F3EFE8] font-semibold'
                  : 'text-[#6A4F38] hover:text-[#2B2118] dark:text-[#B9AA9A] dark:hover:text-[#F3EFE8]'
              }`}
            >
              {item.active && (
                <motion.span
                  layoutId="public-nav-active"
                  transition={{ type: 'spring', stiffness: 520, damping: 36, mass: 0.55 }}
                  className="absolute inset-0 rounded-full bg-white dark:bg-[#2C241E] border border-[#E2DACB]/80 dark:border-[#4A3D34] shadow-[0_2px_8px_-2px_rgba(43,33,24,0.12)]"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {item.id === 'demo' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#65A30D] dark:bg-[#A5E65A]" aria-hidden="true" />
                )}
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        {/* Zone 3: Quiet Sign In + elevated Get Started CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="hidden sm:inline-flex items-center px-3 py-1.5 text-[13px] font-medium text-[#5C4330] hover:text-[#2B2118] dark:text-[#C5B8A8] dark:hover:text-[#F3EFE8] rounded-lg hover:bg-[#F3EEE3]/75 dark:hover:bg-[#241E19] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7256E8]"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onOpenAuth('signup')}
            className="group hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-[#2B2118] hover:bg-[#7256E8] dark:bg-[#7256E8] dark:hover:bg-[#5E43D6] rounded-full shadow-[0_6px_18px_-6px_rgba(43,33,24,0.35)] hover:shadow-[0_8px_22px_-6px_rgba(114,86,232,0.55)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7256E8] focus-visible:ring-offset-2"
          >
            <span>Get Started</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#E4DDD0] dark:border-[#3A3028] bg-white/80 dark:bg-[#1E1915] text-[#2B2118] dark:text-[#F3EFE8] hover:bg-[#F5F1E8] dark:hover:bg-[#2A221D] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden overflow-hidden border-t border-[#E4DDD0] dark:border-[#322923] bg-[#FCFBF8] dark:bg-[#181411]"
          >
            <div className="px-5 py-4 space-y-1">
              {primaryItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    item.action();
                  }}
                  className={`flex items-center gap-2 w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    item.active
                      ? 'bg-[#7256E8]/10 text-[#7256E8] dark:text-[#C4B5FD] font-semibold'
                      : 'text-[#5C4330] dark:text-[#D5C9BA] hover:bg-[#F5F1E8] dark:hover:bg-[#2A221D]'
                  }`}
                >
                  {item.id === 'demo' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#65A30D] dark:bg-[#A5E65A]" />
                  )}
                  <span>{item.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('login');
                }}
                className="block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#5C4330] dark:text-[#D5C9BA] hover:bg-[#F5F1E8] dark:hover:bg-[#2A221D] cursor-pointer"
              >
                Sign In
              </button>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-sm font-semibold text-white bg-[#2B2118] hover:bg-[#7256E8] dark:bg-[#7256E8] transition-colors cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
