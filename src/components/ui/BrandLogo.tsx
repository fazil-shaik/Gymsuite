import React from 'react';
import { Dumbbell } from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', showBadge = false }) => {
  const iconBox =
    size === 'lg' ? 'w-11 h-11 rounded-2xl' : size === 'sm' ? 'w-8 h-8 rounded-xl' : 'w-9 h-9 rounded-xl';
  const iconSize = size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`${iconBox} bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center lime-glow-sm shrink-0`}>
        <Dumbbell className={`${iconSize} stroke-[2.5] -rotate-12`} />
      </div>
      <div className="flex items-center gap-2">
        <span className={`${textSize} font-display font-bold tracking-tight text-white`}>
          Gym<span className="text-[#C6FF00]">Suite</span>
        </span>
        {showBadge && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C6FF00]/15 text-[#C6FF00] border border-[#C6FF00]/30">
            SaaS
          </span>
        )}
      </div>
    </div>
  );
};
