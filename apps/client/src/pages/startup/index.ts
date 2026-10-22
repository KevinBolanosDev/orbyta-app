// pages/startup — API pública. GLB-01 (arranque con el logo animado mientras se restaura la sesión).
// No es una ruta: tapa la app desde la capa de arranque y bloqueo.
// Lo consume: application/ (capa de arranque y bloqueo).
export { StartupPage, type StartupPageProps } from './ui/startup-page';
