/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// @ts-ignore
import NepaliDate from 'nepali-date-converter';

/**
 * Converts a Gregorian AD date string (YYYY-MM-DD) into Nepali BS Miti (YYYY-MM-DD)
 */
export function adToBs(adDateString: string): string {
  try {
    if (!adDateString) return '';
    const date = new Date(adDateString);
    if (isNaN(date.getTime())) {
      return '';
    }
    const nepaliDate = new NepaliDate(date);
    return nepaliDate.format('YYYY-MM-DD');
  } catch (e) {
    console.error('Error converting AD to BS:', e);
    return '';
  }
}

/**
 * Converts a Nepali BS Miti string (YYYY-MM-DD) into Gregorian AD date string (YYYY-MM-DD)
 */
export function bsToAd(bsDateString: string): string {
  try {
    if (!bsDateString) return '';
    const parts = bsDateString.split('-');
    if (parts.length !== 3) return '';
    const yy = parseInt(parts[0], 10);
    const mm = parseInt(parts[1], 10) - 1; // Months are 0-indexed in NepaliDate constructor
    const dd = parseInt(parts[2], 10);
    
    // Create NepaliDate instance
    const nepaliDate = new NepaliDate(yy, mm, dd);
    const englishDate = nepaliDate.toJsDate();
    
    const yStr = englishDate.getFullYear();
    const mStr = String(englishDate.getMonth() + 1).padStart(2, '0');
    const dStr = String(englishDate.getDate()).padStart(2, '0');
    return `${yStr}-${mStr}-${dStr}`;
  } catch (e) {
    console.error('Error converting BS to AD:', e);
    return '';
  }
}

/**
 * Formats a Gregorian date to display as "Miti BS Date (AD Date)"
 */
export function formatWithNepali(adDateString: string): string {
  if (!adDateString) return '';
  const bs = adToBs(adDateString);
  return `${bs} BS (${adDateString} AD)`;
}

/**
 * Formats just the Nepali Miti Date
 */
export function formatNepaliMiti(adDateString: string): string {
  if (!adDateString) return '';
  return adToBs(adDateString);
}

/**
 * Returns today's Nepali Miti Date (YYYY-MM-DD)
 */
export function getTodayNepaliMiti(): string {
  return adToBs(new Date().toISOString().substring(0, 10));
}
