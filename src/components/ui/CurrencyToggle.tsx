import React from 'react';
import { Currency } from '../../lib/currency';

interface CurrencyToggleProps {
  currency: Currency;
  onChange: (currency: Currency) => void;
  size?: 'sm' | 'md';
}

export const CurrencyToggle: React.FC<CurrencyToggleProps> = ({
  currency,
  onChange,
  size = 'md',
}) => {
  const btnPadding = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm';

  return (
    <div
      className="inline-flex items-center p-1 rounded-full bg-white/[0.05] border border-white/12 backdrop-blur-sm"
      role="group"
      aria-label="Select pricing currency"
    >
      {(['INR', 'USD'] as const).map((code) => {
        const active = currency === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            aria-pressed={active}
            className={`${btnPadding} rounded-full font-mono font-bold transition cursor-pointer ${
              active
                ? 'bg-[#C6FF00] text-[#0A0A0A] shadow-sm'
                : 'text-white/60 hover:text-white'
            }`}
          >
            {code === 'INR' ? '₹ INR' : '$ USD'}
          </button>
        );
      })}
    </div>
  );
};
