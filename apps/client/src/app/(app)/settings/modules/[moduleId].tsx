// Ruta /settings/modules/:moduleId (GLB-17). Un id que no es un módulo muestra la 404.
import { useLocalSearchParams } from 'expo-router';

import { ModuleSettingsPage } from '@/pages/module-settings';
import { NotFoundPage } from '@/pages/not-found';
import { isModuleId } from '@/shared/config';

export default function ModuleSettingsRoute() {
  const { moduleId } = useLocalSearchParams<{ moduleId: string }>();
  return isModuleId(moduleId) ? <ModuleSettingsPage moduleId={moduleId} /> : <NotFoundPage />;
}
