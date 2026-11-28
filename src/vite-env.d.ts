/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

declare const __API_BASE_URL__: string
declare const __SKIP_NGROK_BROWSER_WARNING__: boolean

interface ImportMetaEnv {
  readonly VITE_LOCIZE_PROJECT_ID?: string
}
