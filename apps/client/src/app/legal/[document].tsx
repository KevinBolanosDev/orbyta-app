// Ruta /legal/terms y /legal/privacy, sin guard: se leen con o sin sesión.
import { useLocalSearchParams } from 'expo-router';

import { LegalPage } from '@/pages/legal';
import { NotFoundPage } from '@/pages/not-found';

export default function LegalRoute() {
  const { document } = useLocalSearchParams<{ document: string }>();
  if (document === 'terms' || document === 'privacy') return <LegalPage document={document} />;
  return <NotFoundPage />;
}
