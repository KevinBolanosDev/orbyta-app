import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { DEFAULT_LANGUAGE, isLanguage, type Language } from '@repo/i18n';

import { i18n } from './i18n';

/**
 * Idioma activo de la UI. Para cambiarlo y guardarlo se usa la preferencia de idioma
 * (entities/preference), que llama a `applyLanguage`.
 */
export function useLanguage(): Language {
  const { i18n: instance } = useTranslation();
  return isLanguage(instance.resolvedLanguage) ? instance.resolvedLanguage : DEFAULT_LANGUAGE;
}

/** Cambia el idioma en caliente: los textos traducidos se vuelven a pintar sin reiniciar. */
export function applyLanguage(language: Language): void {
  if (i18n.resolvedLanguage !== language) void i18n.changeLanguage(language);
  // En web, el `lang` de <html> guía al lector de pantalla y al corrector del navegador.
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.lang = language;
  }
}
