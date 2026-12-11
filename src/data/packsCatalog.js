import basePacks from './uiPacks.json';
import generatedPacks from './packs.generated.json';
import { enrichPack } from '../lib/packMetadata';

const rawCatalog = [...basePacks, ...generatedPacks];
const packsCatalog = rawCatalog.map((pack, idx) => enrichPack(pack, idx));

export default packsCatalog;
