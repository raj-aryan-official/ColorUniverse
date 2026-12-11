import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import familiesCatalog from '../data/familiesCatalog';
const FAMILIES = familiesCatalog.families;
import { useAppStore } from '../store/useAppStore';
import { DayTile, IntroTile, StageTile, TryTile } from '../components/home/HeroTiles';
import { PacksTile } from '../components/home/PacksTile';
import {
  ContrastTile,
  ConvertTile,
  DoctorTile,
  GenerateTile,
  GradientTile,
  ImageTile,
} from '../components/home/ToolTiles';
import { StudioTile } from '../components/home/StudioTile';

function getDayColor() {
  const now = new Date();
  const seed = now.getUTCFullYear() * 1000 + (now.getUTCMonth() + 1) * 32 + now.getUTCDate();
  return FAMILIES[seed % FAMILIES.length] || FAMILIES[0];
}

export default function HomePage() {
  const navigate = useNavigate();
  const { copyColorValue } = useAppStore();
  const [activeGroup, setActiveGroup] = useState('All');
  const [hoveredFamily, setHoveredFamily] = useState(null);
  const [demoPrimary, setDemoPrimary] = useState(null);

  const dayColor = useMemo(() => getDayColor(), []);

  useEffect(() => {
    const hex = hoveredFamily?.hex || demoPrimary;
    if (hex) {
      document.documentElement.style.setProperty('--ambient', hex);
    } else {
      document.documentElement.style.removeProperty('--ambient');
    }
    return () => {
      document.documentElement.style.removeProperty('--ambient');
    };
  }, [demoPrimary, hoveredFamily]);

  const handleSelectFamily = useCallback(
    (family) => {
      if (family?.slug) {
        navigate(`/colors/${family.slug}`);
      }
    },
    [navigate],
  );

  return (
    <div className="ambient-surface mx-auto w-full max-w-[1440px] px-3 py-3 sm:px-5">
      <div className="grid grid-flow-dense grid-cols-12 gap-3">
        <StageTile
          activeGroup={activeGroup}
          onChangeGroup={setActiveGroup}
          hoveredFamily={hoveredFamily}
          onHoverFamily={setHoveredFamily}
          onSelectFamily={handleSelectFamily}
        />

        <IntroTile demoPrimary={demoPrimary} />

        <DayTile
          dayColor={dayColor}
          demoPrimary={demoPrimary}
          onCopy={(hex) => copyColorValue(hex)}
        />

        <TryTile
          dayColor={dayColor}
          demoPrimary={demoPrimary}
          onSelectStep={(hex) => setDemoPrimary((prev) => (prev === hex ? null : hex))}
        />

        <PacksTile />

        <GenerateTile />
        <ContrastTile />
        <GradientTile />
        <ConvertTile />
        <ImageTile />
        <DoctorTile />

        <StudioTile />
      </div>
    </div>
  );
}
