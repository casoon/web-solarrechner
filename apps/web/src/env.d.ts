/// <reference path="../.astro/types.d.ts" />

interface ImportMetaEnv {
  /** Publication and modification date per page path, from Git (config/page-dates.ts). */
  readonly PAGE_DATES: Record<string, { published: string; modified: string }>;
}
