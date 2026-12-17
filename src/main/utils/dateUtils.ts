/**
 * Utility methods for date handling in tests.
 */
const today = new Date();
const mm = String(today.getMonth() + 1).padStart(2, '0');
const dd = String(today.getDate()).padStart(2, '0');
const yyyy = today.getFullYear();

const formattedDate = `${mm}/${dd}/${yyyy}`;

/**
 * Returns the current date formatted as MM/DD/YYYY.
 *
 * @returns Current date string in US format.
 */
export const getCurrentDate = (): string => {
  return formattedDate;
};
