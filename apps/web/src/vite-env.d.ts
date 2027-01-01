/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WS_BASE_URL?: string;
  readonly VITE_SSO_START_URL?: string;
  readonly VITE_HOSPITAL_PASSWORD_RESET_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
