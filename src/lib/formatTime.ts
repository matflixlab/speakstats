/**
 * Formats a number of seconds as MM:SS string.
 * @param seconds - Non-negative integer of elapsed seconds
 * @returns Formatted string like "00:00", "01:30", "60:00"
 */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
