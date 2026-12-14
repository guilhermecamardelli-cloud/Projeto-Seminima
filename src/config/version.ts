/**
 * The version of this build: the short hash of the commit it came from (US-1003, decision 71).
 * vite.config.ts writes it at build time; it is never written by hand. The footer shows it so a
 * phone test can confirm that the new version has arrived.
 */
export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION ?? 'dev';
