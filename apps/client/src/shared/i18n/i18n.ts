import { initReactI18next } from 'react-i18next';

import { createI18n } from '@repo/i18n';

import { getDeviceLanguage } from './device-locale';

/**
 * Instancia única de i18next de la app, con el enlace de React. Arranca en el idioma del
 * dispositivo (español si no es es/en); al hidratar las preferencias se aplica el idioma guardado
 * (ADR 0025).
 */
export const i18n = createI18n({ language: getDeviceLanguage(), plugins: [initReactI18next] });
