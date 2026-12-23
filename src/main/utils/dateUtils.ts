/**
 * Utility methods for date handling in tests.
 */

/** Today's date as MM/DD/YYYY. */
export const getCurrentDate = (): string => {
  const today = new Date();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${mm}/${dd}/${today.getFullYear()}`;
};
