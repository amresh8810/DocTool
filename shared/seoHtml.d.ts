export declare const SITE_ORIGIN: string
export declare const SITE_NAME: string
export declare const DEFAULT_OG_IMAGE: string
export declare const SITE_LOGO_URL: string

export declare function loadSeoRoutes(): Record<string, unknown>
export declare function getIndexableRoutes(): string[]
export declare function normalizeRoutePath(pathname: string): string
export declare function injectRouteSeoIntoHtml(baseHtml: string, rawPathname: string): string
