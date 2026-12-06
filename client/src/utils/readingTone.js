export function getRangeTone(value) {
  if (value < 70) return { label: 'Low', className: 'badge badge-low' };
  if (value > 180) return { label: 'High', className: 'badge badge-high' };
  return { label: 'In range', className: 'badge badge-normal' };
}

