/** One home has a whole /64 of IPv6 addresses, so its first four groups count as one visitor. */
export function network(address) {
  if (!address.includes(':')) return address;
  const [left, right = ''] = address.split('::');
  const head = left ? left.split(':') : [], tail = right ? right.split(':') : [];
  const groups = address.includes('::') ? [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail] : head;
  return groups.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':');
}
