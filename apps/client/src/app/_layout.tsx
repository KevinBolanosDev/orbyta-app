// Layout raíz: providers globales y el navegador raíz (grupos (app) y (auth) con su guard de sesión).
// Los archivos de ruta son delgados: solo apuntan a application/ o a una página (plan §4.2).
import { AppProviders, RootNavigator } from '@/application';

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}
