export type ContentTag = 'catastrophe' | 'mature' | 'gore';
export type ContentSettings = Record<ContentTag, boolean>;
const key = 'khoi.content.v1';
let fallback: ContentSettings = { catastrophe: false, mature: false, gore: false };
export function readContent(): ContentSettings {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const value = JSON.parse(raw);
      return { catastrophe: value.catastrophe === true, mature: value.mature === true, gore: value.gore === true };
    }
  } catch { /* Private browsing */ }
  return {...fallback};
}
export function setContent(value: ContentSettings) {
  fallback = {...value};
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Session only */ }
}
export function allowsContent(tags: ContentTag[] | undefined, age: number) {
  if (!tags?.length) return true;
  const enabled = readContent();
  return tags.every(tag => enabled[tag] === true && (tag !== 'mature' || age >= 18));
}
