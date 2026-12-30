import React, { useEffect, useState } from 'react';
import { Download, Smartphone, Check } from 'lucide-react';
import { Modal } from './Modal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallAppButtonProps {
  compact?: boolean;
  className?: string;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({ compact = false, className = '' }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // @ts-expect-error Safari iOS standalone flag
      Boolean(window.navigator.standalone);
    if (standalone) setInstalled(true);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (installed) {
    return compact ? null : (
      <div className="inline-flex items-center gap-1.5 text-xs text-[#C6FF00]/80 px-3 py-1.5 rounded-xl bg-[#C6FF00]/10 border border-[#C6FF00]/20">
        <Check className="w-3.5 h-3.5" /> App Installed
      </div>
    );
  }

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#C6FF00]/35 bg-[#C6FF00]/10 hover:bg-[#C6FF00]/20 text-[#C6FF00] font-semibold transition cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        } ${className}`}
      >
        <Download className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span>Install App</span>
      </button>

      <Modal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title="Install GymSuite on Your Phone"
        subtitle="Use it full-screen like a native Android or iPhone app"
        size="sm"
      >
        <div className="space-y-4 text-sm text-white/80">
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#C6FF00]">
              <Smartphone className="w-4 h-4" /> On Android (Chrome)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-white/75 text-xs leading-relaxed">
              <li>Tap the three dots menu (⋮) in the top right of Chrome.</li>
              <li>Tap <strong>"Add to Home screen"</strong> or <strong>"Install app"</strong>.</li>
              <li>Confirm — GymSuite appears on your home screen & opens full-screen!</li>
            </ol>
          </div>
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Smartphone className="w-4 h-4 text-[#C6FF00]" /> On iPhone (Safari)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-white/75 text-xs leading-relaxed">
              <li>Tap the Share button at the bottom of Safari.</li>
              <li>Scroll down and tap <strong>"Add to Home Screen"</strong>.</li>
              <li>Tap <strong>"Add"</strong> to launch GymSuite full-screen.</li>
            </ol>
          </div>
          <button
            onClick={() => setShowGuide(false)}
            className="w-full py-2.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-bold hover:brightness-110 transition cursor-pointer"
          >
            Got it
          </button>
        </div>
      </Modal>
    </>
  );
};
