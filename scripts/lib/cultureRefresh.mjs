const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
export function sameListing(item, old, decode = clean) {
  return !!old && ['title', 'place', 'startDate', 'endDate', 'area'].every(field =>
    !clean(item[field]) || clean(decode(item[field])) === clean(old[field]));
}

export function detailQueue(list, previous, decode, now = Date.now()) {
  const changed = [], unknown = [], due = [];
  for (const [id, item] of list) {
    const old = previous.get(id);
    if (!sameListing(item, old, decode)) changed.push(id);
    else if (old.priceType === 'unknown') unknown.push(id);
    else if (!(Date.parse(old.detailCheckedAt) > now - 7 * 86400000)) due.push(id);
  }
  const oldest = (a,b) => (previous.get(a).detailCheckedAt || '').localeCompare(previous.get(b).detailCheckedAt || '');
  // Split spare calls between missing fees and ageing details, even when either queue is large.
  unknown.sort(oldest);
  due.sort(oldest);
  const queue = [...changed];
  for (let i = 0; i < Math.max(unknown.length, due.length); i++) {
    if (unknown[i]) queue.push(unknown[i]);
    if (due[i]) queue.push(due[i]);
  }
  return queue;
}
