// The people of a swap from GET /swaps, in teaching order, for <SwapCircle>.
export function toPeople(swap, myId) {
  return swap.links.map((link) => ({
    name: link.teacher === myId ? 'You' : swap.members.find((member) => member.id === link.teacher).name.split(' ')[0],
    teaches: link.skill,
  }));
}
