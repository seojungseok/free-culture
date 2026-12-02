import type { ReactNode } from 'react';
import type { PrepChecklistItem } from '@/lib/weekend-prep/types';
import { reviewedPrepAffiliate } from '@/lib/prep-affiliate';
import PrepAffiliateLink from './PrepAffiliateLink';

export default function RecipeText({text, items, slug}: {text: string; items: PrepChecklistItem[]; slug: string}) {
  const links = items.flatMap(item => {
    const product = reviewedPrepAffiliate(item);
    const name = item.label.replace(/\s*\(선택\)$/, '').trim();
    return product && name.length >= 2 ? [{name, href: product.url}] : [];
  }).sort((a, b) => b.name.length - a.name.length);
  const parts: ReactNode[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const matches = links.map(link => ({...link, at: text.indexOf(link.name, cursor)}))
      .filter(link => link.at >= 0).sort((a, b) => a.at - b.at || b.name.length - a.name.length);
    const match = matches[0];
    if (!match) break;
    parts.push(text.slice(cursor, match.at));
    parts.push(<PrepAffiliateLink key={match.at} slug={slug} href={match.href} placement="prep_checklist"
      className="prep-ingredient-link" label={match.name + ' 구매하러가기 (새 창)'}>{match.name}</PrepAffiliateLink>);
    cursor = match.at + match.name.length;
    links.splice(links.findIndex(link => link.name === match.name), 1);
  }
  return <>{parts}{text.slice(cursor)}</>;
}
