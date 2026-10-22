// Ruta /settings/language: GLB-12 es una hoja sobre Configuración; el enlace directo abre
// Configuración con la hoja abierta (así gravyx://settings/language sigue funcionando).
import { Redirect } from 'expo-router';

export default function LanguageRoute() {
  return <Redirect href={{ pathname: '/settings', params: { sheet: 'language' } }} />;
}
