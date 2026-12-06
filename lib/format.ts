/** Date formatting shared by note pages. */
export const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

/** SQLite `datetime('now')` is UTC `YYYY-MM-DD HH:MM:SS`; convert to ISO 8601. */
export const toIso = (sqliteDate: string) => `${sqliteDate.replace(' ', 'T')}Z`;
