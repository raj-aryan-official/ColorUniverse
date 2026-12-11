import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { HeroStrip } from '../components/hero-strip/HeroStrip';
import { ColorTickerV7 } from '../components/home-v7/ColorTickerV7';
import { PacksDeckV7 } from '../components/home-v7/PacksDeckV7';
import { SplitFlapBoardV7 } from '../components/home-v7/SplitFlapBoardV7';
import { BentoProofV7 } from '../components/home-v7/BentoProofV7';
import { ClosingCtaV7 } from '../components/home-v7/ClosingCtaV7';

export default function HomePage() {
  const { theme } = useAppStore();
  const [customPrimary, setCustomPrimary] = useState(null);
  const primaryHex = customPrimary || (theme === 'dark' ? '#8C9BFF' : '#2F45D9');

  useEffect(() => {
    if (customPrimary) {
      document.documentElement.style.setProperty('--accent', customPrimary);
    } else {
      document.documentElement.style.removeProperty('--accent');
    }
    return () => {
      document.documentElement.style.removeProperty('--accent');
    };
  }, [customPrimary]);

  return (
    <div className="space-y-8 lg:space-y-12">
      <div>
        <HeroStrip onSelectPrimary={setCustomPrimary} />
        <ColorTickerV7 />
      </div>
      <PacksDeckV7 />
      <SplitFlapBoardV7 onSelectPrimary={setCustomPrimary} />
      <BentoProofV7 primaryHex={primaryHex} onSelectPrimary={setCustomPrimary} />
      <ClosingCtaV7 primaryHex={primaryHex} onSelectPrimary={setCustomPrimary} />
    </div>
  );
}
