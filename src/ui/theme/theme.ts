/**
 * The app has two looks instead of a light and a dark mode (product decision 27):
 * "measure" (Compasso), a modular grid, and "wood" (Madeira), organic shapes.
 * CSS does the change, through data-theme; components do not depend on the theme.
 */
export type Theme = 'measure' | 'wood';

export const DEFAULT_THEME: Theme = 'measure';
