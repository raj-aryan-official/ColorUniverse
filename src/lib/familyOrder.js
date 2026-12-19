// Group first so a hue close to 0° or 360° never separates two reds.
export const FAMILY_GROUPS = ['Reds','Oranges','Yellows','Greens','Teals','Blues','Violets','Pinks','Browns','Neutrals'];
export function byFamily(a,b) {
  return FAMILY_GROUPS.indexOf(a.group) - FAMILY_GROUPS.indexOf(b.group)
    || b.oklch.l - a.oklch.l
    || a.oklch.c - b.oklch.c
    || a.name.localeCompare(b.name);
}
