import type { PrepChecklistItem } from '@/lib/weekend-prep/types';
export default function RecipeText({text}: {text: string; items: PrepChecklistItem[]; slug: string}) {
  return <>{text}</>;
}
