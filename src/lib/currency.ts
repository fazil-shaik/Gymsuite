import { useCallback, useEffect, useState } from 'react';
import { formatINR } from './utils';

export type Currency = 'INR' | 'USD';

export const DEFAULT_USD_TO_INR_RATE = 93.75;

const CURRENCY_STORAGE_KEY = 'gymsuite_currency';
const FX_CACHE_KEY = 'gymsuite_fx_usd_inr';
const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const CURRENCY_EVENT = 'gymsuite-currency-change';

interface CachedFx {
  rate: number;
  updatedAt: number;
}

function readSavedCurrency(): Currency {
  try {
    const saved = localStorage.getItem(CURRENCY_STORAGE_KEY);
    return saved === 'USD' ? 'USD' : 'INR';
  } catch {
    return 'INR';
  }
}

function readCachedRate(): CachedFx | null {
  try {
    const raw = localStorage.getItem(FX_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedFx;
    if (
      typeof parsed?.rate === 'number' &&
      Number.isFinite(parsed.rate) &&
      parsed.rate > 1 &&
      typeof parsed?.updatedAt === 'number'
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedRate(rate: number): void {
  try {
    const payload: CachedFx = { rate, updatedAt: Date.now() };
    localStorage.setItem(FX_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function convertInrToUsd(amountInr: number, usdToInrRate: number = DEFAULT_USD_TO_INR_RATE): number {
  const safeRate = Number.isFinite(usdToInrRate) && usdToInrRate > 0 ? usdToInrRate : DEFAULT_USD_TO_INR_RATE;
  const safeAmount = Number.isFinite(Number(amountInr)) ? Number(amountInr) : 0;
  return safeAmount / safeRate;
}

export function formatUSD(amountUsd: number): string {
  const num = Number.isFinite(Number(amountUsd)) ? Number(amountUsd) : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatPriceFromInr(
  amountInr: number,
  currency: Currency,
  usdToInrRate: number = DEFAULT_USD_TO_INR_RATE
): string {
  if (currency === 'USD') {
    return formatUSD(convertInrToUsd(amountInr, usdToInrRate));
  }
  return formatINR(amountInr);
}

export function useCurrency() {
  const [currency, setCurrencyState] = useState<Currency>(readSavedCurrency);
  const [rate, setRate] = useState<number>(() => readCachedRate()?.rate ?? DEFAULT_USD_TO_INR_RATE);
  const [isLiveRate, setIsLiveRate] = useState<boolean>(() => {
    const cached = readCachedRate();
    return Boolean(cached && Date.now() - cached.updatedAt < FX_CACHE_TTL_MS);
  });

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent<Currency>(CURRENCY_EVENT, { detail: next }));
  }, []);

  useEffect(() => {
    const handleSync = (e: Event) => {
      const next = (e as CustomEvent<Currency>).detail;
      if (next === 'INR' || next === 'USD') {
        setCurrencyState(next);
      }
    };
    window.addEventListener(CURRENCY_EVENT, handleSync);
    return () => window.removeEventListener(CURRENCY_EVENT, handleSync);
  }, []);

  useEffect(() => {
    const cached = readCachedRate();
    if (cached && Date.now() - cached.updatedAt < FX_CACHE_TTL_MS) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    fetch('https://api.frankfurter.app/latest?from=USD&to=INR', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const fetchedRate = Number(data?.rates?.INR);
        if (Number.isFinite(fetchedRate) && fetchedRate > 1) {
          setRate(fetchedRate);
          setIsLiveRate(true);
          writeCachedRate(fetchedRate);
        }
      })
      .catch(() => {
        // Keep cached or default rate silently on network failure
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const formatPrice = useCallback(
    (amountInr: number) => formatPriceFromInr(amountInr, currency, rate),
    [currency, rate]
  );

  const formatConverted = useCallback(
    (amountInr: number) =>
      currency === 'INR'
        ? formatUSD(convertInrToUsd(amountInr, rate))
        : formatINR(amountInr),
    [currency, rate]
  );

  return {
    currency,
    setCurrency,
    rate,
    isLiveRate,
    formatPrice,
    formatConverted,
  };
}
