const andList = new Intl.ListFormat('en');

// The pop-up after sending a request. Demo members accept at once, so the swap
// can already be active.
export function requestPopup(status, names) {
  const who = andList.format(names);
  if (status === 'active') {
    return {
      title: 'Your swap is active',
      text: `${who} accepted. Where a free hour fits, the class is already booked.`,
      actions: [{ label: 'See your classes', value: '/classes', kind: 'primary', focus: true }, { label: 'Keep looking' }],
    };
  }
  return {
    title: 'Request sent',
    text: `Now it is up to ${who}. When everyone has accepted, your classes are booked. Until then, you can send each of them 5 messages.`,
    actions: [{ label: 'Keep looking', kind: 'primary', focus: true }, { label: 'See it in Swaps', value: '/swaps' }],
  };
}
