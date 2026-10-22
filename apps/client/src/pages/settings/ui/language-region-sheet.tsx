import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Lock from 'lucide-react-native/icons/lock';
import { useState } from 'react';
import { View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import {
  CURRENCY_CODES,
  setCurrencyActive,
  setPreference,
  setReportingCurrency,
  usePreferences,
} from '@/entities/preference';
import {
  DATE_FORMATS,
  formatShortDate,
  NUMBER_FORMATS,
  SUPPORTED_LANGUAGES,
  useLanguage,
  useRegion,
  useTranslation,
  type NumberFormat,
} from '@/shared/i18n';
import {
  BottomSheet,
  Button,
  Checkbox,
  Icon,
  NUMBER_SEPARATORS,
  Radio,
  SegmentedControl,
  SettingsGroup,
  SettingsRow,
  Text,
} from '@/shared/ui';

type SheetView = 'main' | 'reportingCurrency' | 'activeCurrencies' | 'dateFormat' | 'numberFormat';

const VIEW_TITLES = {
  reportingCurrency: 'region.reportingCurrency',
  activeCurrencies: 'region.activeCurrencies',
  dateFormat: 'region.dateFormat',
  numberFormat: 'region.numberFormat',
} as const satisfies Record<Exclude<SheetView, 'main'>, string>;

/** "1.234.567,89" o "1,234,567.89": cómo se ve un número en ese formato. */
function numberSample(format: NumberFormat): string {
  const { group, decimal } = NUMBER_SEPARATORS[format];
  return `1${group}234${group}567${decimal}89`;
}

interface LanguageRegionSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * GLB-12 · Idioma y región (hoja). El idioma de la app se cambia al instante, sin reiniciar. Debajo,
 * la moneda de reporte, las monedas activas, la tasa de cambio (solo lectura; la TRM llega en B4) y
 * los formatos de fecha y de números, cada uno con su ejemplo. Cada fila abre su lista dentro de la
 * misma hoja, con "Volver" (una hoja encima de otra no se ve bien en Android).
 */
export function LanguageRegionSheet({ visible, onClose }: LanguageRegionSheetProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<SheetView>('main');

  const close = () => {
    setView('main');
    onClose();
  };
  const back = () => {
    setView('main');
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      closeLabel={t('common.close')}
      title={view === 'main' ? t('region.title') : t(VIEW_TITLES[view])}
    >
      {view === 'main' ? (
        <MainView open={setView} />
      ) : (
        <View style={styles.list}>
          <Button
            variant="ghost"
            size="s"
            icon={ArrowLeft}
            label={t('region.back')}
            onPress={back}
            style={styles.back}
          />
          {view === 'reportingCurrency' ? <ReportingCurrencyList onChosen={back} /> : null}
          {view === 'activeCurrencies' ? <ActiveCurrencyList /> : null}
          {view === 'dateFormat' ? <DateFormatList onChosen={back} /> : null}
          {view === 'numberFormat' ? <NumberFormatList onChosen={back} /> : null}
        </View>
      )}
    </BottomSheet>
  );
}

function MainView({ open }: { open: (view: SheetView) => void }) {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const language = useLanguage();
  const region = useRegion();
  const reporting = usePreferences((preferences) => preferences.reportingCurrency);
  const active = usePreferences((preferences) => preferences.activeCurrencies);
  // La fecha de ejemplo es la de hoy; se lee una vez (leer la hora al pintar haría impuro el render).
  const [today] = useState(() => new Date());

  return (
    <View style={styles.main}>
      <View style={styles.language}>
        <Text variant="label" tone="muted">
          {t('region.appLanguage')}
        </Text>
        <SegmentedControl
          accessibilityLabel={t('region.appLanguage')}
          fullWidth
          options={SUPPORTED_LANGUAGES.map((code) => ({
            value: code,
            label: t(`preferences.language.${code}`),
          }))}
          value={language}
          onChange={(code) => {
            setPreference('language', code);
          }}
        />
        <Text variant="caption" tone="muted">
          {t('region.languageHint')}
        </Text>
      </View>

      <SettingsGroup>
        <SettingsRow
          title={t('region.reportingCurrency')}
          value={reporting}
          onPress={() => {
            open('reportingCurrency');
          }}
        />
        <SettingsRow
          title={t('region.activeCurrencies')}
          value={active.join(' · ')}
          onPress={() => {
            open('activeCurrencies');
          }}
        />
        {/* TODO(B4): la TRM del día desde el api, con la fecha de actualización. */}
        <SettingsRow
          title={t('region.exchangeRate')}
          subtitle={t('region.exchangeRateSource')}
          value="—"
          valueLabel={t('region.exchangeRateEmpty')}
          trailing={<Icon icon={Lock} size="inline" color={theme.colors.inkSubtle} />}
        />
        <SettingsRow
          title={t('region.dateFormat')}
          value={formatShortDate(today, region.dateFormat, region.timeZone)}
          onPress={() => {
            open('dateFormat');
          }}
        />
        <SettingsRow
          title={t('region.numberFormat')}
          value={numberSample(region.numberFormat)}
          onPress={() => {
            open('numberFormat');
          }}
        />
      </SettingsGroup>
    </View>
  );
}

function ReportingCurrencyList({ onChosen }: { onChosen: () => void }) {
  const { t } = useTranslation();
  const reporting = usePreferences((preferences) => preferences.reportingCurrency);
  return (
    <>
      <Text tone="muted">{t('region.reportingCurrencyHint')}</Text>
      {CURRENCY_CODES.map((code) => (
        <Radio
          key={code}
          label={code}
          description={t(`region.currencies.${code}`)}
          selected={code === reporting}
          onSelect={() => {
            setReportingCurrency(code);
            onChosen();
          }}
        />
      ))}
    </>
  );
}

/** La moneda de reporte siempre queda activa: su casilla no se puede desmarcar. */
function ActiveCurrencyList() {
  const { t } = useTranslation();
  const reporting = usePreferences((preferences) => preferences.reportingCurrency);
  const active = usePreferences((preferences) => preferences.activeCurrencies);
  return (
    <>
      <Text tone="muted">{t('region.activeCurrenciesHint')}</Text>
      {CURRENCY_CODES.map((code) => (
        <Checkbox
          key={code}
          label={code}
          description={
            code === reporting ? t('region.reportingAlwaysActive') : t(`region.currencies.${code}`)
          }
          checked={active.includes(code)}
          disabled={code === reporting}
          onChange={(on) => {
            setCurrencyActive(code, on);
          }}
        />
      ))}
    </>
  );
}

function DateFormatList({ onChosen }: { onChosen: () => void }) {
  const { t } = useTranslation();
  const region = useRegion();
  const [today] = useState(() => new Date());
  return (
    <>
      {DATE_FORMATS.map((format) => (
        <Radio
          key={format}
          label={formatShortDate(today, format, region.timeZone)}
          description={t(`region.dateFormats.${format}`)}
          selected={format === region.dateFormat}
          onSelect={() => {
            setPreference('dateFormat', format);
            onChosen();
          }}
        />
      ))}
    </>
  );
}

function NumberFormatList({ onChosen }: { onChosen: () => void }) {
  const { t } = useTranslation();
  const current = useRegion().numberFormat;
  return (
    <>
      {NUMBER_FORMATS.map((format) => (
        <Radio
          key={format}
          label={numberSample(format)}
          description={t(`region.numberFormats.${format}`)}
          selected={format === current}
          onSelect={() => {
            setPreference('numberFormat', format);
            onChosen();
          }}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  main: { gap: theme.space[4] },
  language: { gap: theme.space[2] },
  list: { gap: theme.space[1] },
  back: { alignSelf: 'flex-start' },
}));
