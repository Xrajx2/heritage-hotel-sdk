/**
 * Supported locale codes for user-facing SDK messages and labels.
 * - `en`: English (India)
 * - `hi`: Hindi
 * - `gu`: Gujarati
 */
export type SupportedLocale = 'en' | 'hi' | 'gu';

/**
 * Known message keys for SDK errors, validation, and locale unit labels.
 */
export type MessageKey =
  | 'unit.lakh'
  | 'unit.crore'
  | 'unit.thousand'
  | 'error.missingApiKey'
  | 'error.authFailed'
  | 'error.validationFailed'
  | 'error.notFound'
  | 'error.rateLimited'
  | 'error.serverError'
  | 'error.networkError'
  | 'error.timeout'
  | 'error.invalidPaise'
  | 'error.invalidInrString'
  | 'error.unsafeInteger'
  | 'error.invalidDate'
  | 'error.invalidDateRange'
  | 'error.invalidNumber'
  | 'error.aborted';

type MessageDictionary = Record<MessageKey, string>;

const MESSAGES: Record<SupportedLocale, MessageDictionary> = {
  en: {
    'unit.lakh': 'lakh',
    'unit.crore': 'crore',
    'unit.thousand': 'thousand',
    'error.missingApiKey':
      'API key is required. Pass `apiKey` to HotelClient or set HOTEL_API_KEY.',
    'error.authFailed': 'Authentication failed. Check that your API key is valid.',
    'error.validationFailed': 'Request validation failed: {detail}',
    'error.notFound': 'Requested resource was not found: {detail}',
    'error.rateLimited': 'Rate limit exceeded. Retry after {retryAfterMs} ms.',
    'error.serverError': 'Upstream server error (HTTP {status}): {detail}',
    'error.networkError': 'Network request failed: {detail}',
    'error.timeout': 'Request timed out after {timeoutMs} ms.',
    'error.invalidPaise': 'Money value must be a safe integer representing paise.',
    'error.invalidInrString': 'Cannot parse INR amount string: "{value}".',
    'error.unsafeInteger': 'Arithmetic overflow: result exceeds Number.MAX_SAFE_INTEGER.',
    'error.invalidDate': 'Invalid date value: "{value}". Expected {expected}.',
    'error.invalidDateRange': 'checkOut ({checkOut}) must be after checkIn ({checkIn}).',
    'error.invalidNumber': 'Cannot parse Indian-formatted number: "{value}".',
    'error.aborted': 'Request was aborted by the caller.',
  },
  hi: {
    'unit.lakh': 'लाख',
    'unit.crore': 'करोड़',
    'unit.thousand': 'हज़ार',
    'error.missingApiKey': 'API कुंजी आवश्यक है। HotelClient में `apiKey` दें या HOTEL_API_KEY सेट करें।',
    'error.authFailed': 'प्रमाणीकरण विफल रहा। कृपया अपनी API कुंजी जांचें।',
    'error.validationFailed': 'अनुरोध सत्यापन विफल रहा: {detail}',
    'error.notFound': 'अनुरोधित संसाधन नहीं मिला: {detail}',
    'error.rateLimited': 'रेट सीमा समाप्त हो गई। {retryAfterMs} ms के बाद पुनः प्रयास करें।',
    'error.serverError': 'सर्वर त्रुटि (HTTP {status}): {detail}',
    'error.networkError': 'नेटवर्क अनुरोध विफल रहा: {detail}',
    'error.timeout': '{timeoutMs} ms के बाद अनुरोध का समय समाप्त हो गया।',
    'error.invalidPaise': 'राशि पैसे में एक सुरक्षित पूर्णांक (safe integer) होनी चाहिए।',
    'error.invalidInrString': 'INR राशि पढ़ी नहीं जा सकी: "{value}"।',
    'error.unsafeInteger': 'गणना सीमा पार हो गई: परिणाम Number.MAX_SAFE_INTEGER से अधिक है।',
    'error.invalidDate': 'अमान्य तिथि: "{value}"। अपेक्षित प्रारूप: {expected}।',
    'error.invalidDateRange': 'चेक-आउट ({checkOut}) चेक-इन ({checkIn}) के बाद होना चाहिए।',
    'error.invalidNumber': 'संख्या पढ़ी नहीं जा सकी: "{value}"।',
    'error.aborted': 'कॉलर द्वारा अनुरोध रद्द कर दिया गया।',
  },
  gu: {
    'unit.lakh': 'લાખ',
    'unit.crore': 'કરોડ',
    'unit.thousand': 'હજાર',
    'error.missingApiKey': 'API કી આવશ્યક છે. HotelClient માં `apiKey` આપો અથવા HOTEL_API_KEY સેટ કરો.',
    'error.authFailed': 'પ્રમાણીકરણ નિષ્ફળ ગયું. તમારી API કી તપાસો.',
    'error.validationFailed': 'વિનંતી ચકાસણી નિષ્ફળ ગઈ: {detail}',
    'error.notFound': 'માંગેલ સંસાધન મળ્યું નથી: {detail}',
    'error.rateLimited': 'રેટ મર્યાદા ઓળંગાઈ ગઈ છે. {retryAfterMs} ms પછી ફરી પ્રયાસ કરો.',
    'error.serverError': 'સર્વર ભૂલ (HTTP {status}): {detail}',
    'error.networkError': 'નેટવર્ક વિનંતી નિષ્ફળ ગઈ: {detail}',
    'error.timeout': '{timeoutMs} ms પછી વિનંતીનો સમય સમાપ્ત થયો.',
    'error.invalidPaise': 'રકમ પૈસામાં સુરક્ષિત પૂર્ણાંક (safe integer) હોવી જોઈએ.',
    'error.invalidInrString': 'INR રકમ વાંચી શકાઈ નથી: "{value}".',
    'error.unsafeInteger': 'ગણતરી મર્યાદા બહાર: પરિણામ Number.MAX_SAFE_INTEGER કરતાં વધુ છે.',
    'error.invalidDate': 'અમાન્ય તારીખ: "{value}". અપેક્ષિત ફોર્મેટ: {expected}.',
    'error.invalidDateRange': 'ચેક-આઉટ ({checkOut}) ચેક-ઇન ({checkIn}) પછી હોવું જોઈએ.',
    'error.invalidNumber': 'સંખ્યા વાંચી શકાઈ નથી: "{value}".',
    'error.aborted': 'કોલર દ્વારા વિનંતી રદ કરવામાં આવી.',
  },
};

let activeLocale: SupportedLocale = 'en';

/**
 * Sets the default SDK locale for user-facing messages and compact labels.
 *
 * @param locale - Target locale (`'en'`, `'hi'`, or `'gu'`).
 */
export function setDefaultLocale(locale: SupportedLocale): void {
  activeLocale = locale;
}

/**
 * Returns the currently active default SDK locale.
 */
export function getDefaultLocale(): SupportedLocale {
  return activeLocale;
}

/**
 * Translates a message key for the given locale with optional `{placeholder}` interpolation.
 *
 * @param key - Message catalog key.
 * @param params - Optional placeholder values to substitute.
 * @param locale - Optional locale override; defaults to {@link getDefaultLocale}.
 */
export function t(
  key: MessageKey,
  params?: Record<string, string | number>,
  locale: SupportedLocale = activeLocale,
): string {
  const dictionary = MESSAGES[locale] ?? MESSAGES.en;
  let template = dictionary[key] ?? MESSAGES.en[key];
  if (!params) {
    return template;
  }
  for (const [paramKey, paramValue] of Object.entries(params)) {
    template = template.replaceAll(`{${paramKey}}`, String(paramValue));
  }
  return template;
}

/**
 * Returns whether the given string is a supported SDK locale code.
 */
export function isSupportedLocale(value: string): value is SupportedLocale {
  return value === 'en' || value === 'hi' || value === 'gu';
}
