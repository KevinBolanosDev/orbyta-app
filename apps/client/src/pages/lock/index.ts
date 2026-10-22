// pages/lock — API pública. GLB-02 (bloqueo con PIN y biometría) y la pantalla de crear PIN.
// No son rutas: tapan la app desde la capa de bloqueo, así las pantallas de abajo siguen montadas.
// Lo consume: application/ (capa de arranque y bloqueo).
export { LockPage, type LockPageProps } from './ui/lock-page';
export { PinSetupPage } from './ui/pin-setup-page';
