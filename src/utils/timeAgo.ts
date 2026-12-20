/**
 * Formats an ISO or RFC-2822 date string into a concise Turkish relative time label.
 */
export function formatTimeAgoTr(dateInput: string): string {
  const timestamp = Date.parse(dateInput);
  if (Number.isNaN(timestamp)) {
    return 'Az önce';
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) {
    return 'Az önce';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} dk önce`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} sa önce`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} gün önce`;
  }

  const date = new Date(timestamp);
  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
  });
}
