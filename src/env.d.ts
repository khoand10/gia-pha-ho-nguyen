/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MEMBERS_CSV_URL: string
  readonly VITE_MARRIAGES_CSV_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
