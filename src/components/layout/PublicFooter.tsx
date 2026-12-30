import React from 'react';
import { BrandLogo } from '../brand/BrandLogo';
import { PublicRoute } from '../../types';

interface PublicFooterProps {
  onNavigatePublic: (page: PublicRoute) => void;
  onOpenAuth: (page: 'login' | 'signup') => void;
  onOpenDemoDashboard: () => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({
  onNavigatePublic,
  onOpenAuth,
  onOpenDemoDashboard,
}) => {
  return (
    <footer className="border-t border-[#E4DDD0] dark:border-[#322923] bg-[#FCFBF8] dark:bg-[#14110F]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <BrandLogo size="md" />
            <p className="text-sm text-[#5C4330] dark:text-[#C5B8A8] max-w-xs leading-relaxed">
              The scenic, deterministic route to governed AI agents. Observe, govern, and approve from station to station.
            </p>
            <p className="text-xs text-[#8A6A4E] dark:text-[#9E8F7E] pt-1">
              © 2026 AgentPilot · Phase 1 preview with Demo Data
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#2B2118] dark:text-[#F3EFE8]">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#6E523B] dark:text-[#B9AA9A]">
              <li>
                <button type="button" onClick={() => onNavigatePublic('landing')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Platform
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigatePublic('features')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Modules
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigatePublic('pricing')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Pricing
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#2B2118] dark:text-[#F3EFE8]">Stations</h3>
            <ul className="space-y-2.5 text-sm text-[#6E523B] dark:text-[#B9AA9A]">
              <li>
                <button type="button" onClick={onOpenDemoDashboard} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Agent Observatory
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigatePublic('features')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Guardrail Engine
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigatePublic('features')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Approval Depot
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#2B2118] dark:text-[#F3EFE8]">Access</h3>
            <ul className="space-y-2.5 text-sm text-[#6E523B] dark:text-[#B9AA9A]">
              <li>
                <button type="button" onClick={() => onOpenAuth('login')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Sign In
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenAuth('signup')} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Get Started
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenDemoDashboard} className="hover:text-[#7256E8] transition-colors cursor-pointer">
                  Live Demo
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
};
