import baseFamilies from './families.json';
import generatedFamilies from './families.generated.json';

const families = [...baseFamilies.families, ...generatedFamilies];

export default {
  rawCount: baseFamilies.rawCount + generatedFamilies.length,
  uniqueCount: families.length,
  families,
};
