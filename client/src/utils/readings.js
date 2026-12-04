export const READING_SLOTS = [
  { value: 'MORNING', label: 'Morning' },
  { value: 'AFTER_BREAKFAST', label: 'After Breakfast' },
  { value: 'AFTER_LUNCH', label: 'After Lunch' },
  { value: 'AFTER_DINNER', label: 'After Dinner' },
];

const SLOT_LABELS = Object.fromEntries(
  READING_SLOTS.map((slot) => [slot.value, slot.label])
);

export function getSlotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateString) {
  if (!dateString) return '';
  const parts = String(dateString).slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateString;
  }
  const [year, month, day] = parts;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}

export function getGlucoseStatus(value) {
  if (value < 70) {
    return {
      label: 'Low',
      className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    };
  }
  if (value <= 140) {
    return {
      label: 'In Range',
      className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    };
  }
  return {
    label: 'Elevated',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  };
}
