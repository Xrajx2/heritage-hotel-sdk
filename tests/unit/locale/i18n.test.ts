import { afterEach, describe, expect, it } from 'vitest';
import { getDefaultLocale, isSupportedLocale, setDefaultLocale, t } from '../../../src/locale/i18n';

describe('i18n message catalog', () => {
  afterEach(() => {
    setDefaultLocale('en');
  });

  it('supports en, hi, and gu locales with interpolation', () => {
    expect(isSupportedLocale('en')).toBe(true);
    expect(isSupportedLocale('hi')).toBe(true);
    expect(isSupportedLocale('gu')).toBe(true);
    expect(isSupportedLocale('fr')).toBe(false);

    expect(t('unit.lakh', undefined, 'en')).toBe('lakh');
    expect(t('unit.lakh', undefined, 'hi')).toBe('लाख');
    expect(t('unit.lakh', undefined, 'gu')).toBe('લાખ');

    expect(t('error.timeout', { timeoutMs: 2500 }, 'en')).toContain('2500 ms');
    expect(t('error.timeout', { timeoutMs: 2500 }, 'hi')).toContain('2500 ms');
    expect(t('error.timeout', { timeoutMs: 2500 }, 'gu')).toContain('2500 ms');

    setDefaultLocale('gu');
    expect(getDefaultLocale()).toBe('gu');
    expect(t('unit.crore')).toBe('કરોડ');
  });
});
