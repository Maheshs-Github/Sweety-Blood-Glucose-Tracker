const SLOTS = [
  'MORNING_FASTING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

const SLOT_LABELS = {
  MORNING_FASTING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
};

function getDuplicateSlotMessage(slot) {
  const label = SLOT_LABELS[slot];
  const article = label.startsWith('After') ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

module.exports = {
  SLOTS,
  SLOT_LABELS,
  getDuplicateSlotMessage,
};

