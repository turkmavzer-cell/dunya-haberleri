import AsyncStorage from '@react-native-async-storage/async-storage';

const DETECTED_COUNTRY_KEY = '@dunya_detected_country';

const TIMEZONE_COUNTRY_MAP: Record<string, string> = {
  'Europe/Istanbul': 'TR',
  'Asia/Istanbul': 'TR',
  'Europe/Berlin': 'DE',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Stockholm': 'SE',
  'Europe/Zurich': 'CH',
  'Europe/Athens': 'GR',
  'Europe/Warsaw': 'PL',
  'Europe/Kiev': 'UA',
  'Europe/Kyiv': 'UA',
  'Europe/Moscow': 'RU',
  'Europe/Lisbon': 'PT',
  'Asia/Baku': 'AZ',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Kolkata': 'IN',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Jakarta': 'ID',
  'Africa/Cairo': 'EG',
  'Africa/Johannesburg': 'ZA',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
  'America/Sao_Paulo': 'BR',
  'America/Mexico_City': 'MX',
  'America/Argentina/Buenos_Aires': 'AR',
  'Australia/Sydney': 'AU',
};

function inferCountryFromTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_COUNTRY_MAP[tz]) {
      return TIMEZONE_COUNTRY_MAP[tz];
    }
  } catch {
    // Ignore Intl errors
  }
  return null;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getCachedDetectedCountryCode(): Promise<string | null> {
  try {
    const cached = await AsyncStorage.getItem(DETECTED_COUNTRY_KEY);
    if (cached && cached.length === 2) {
      return cached.toUpperCase();
    }
  } catch {
    // Ignore storage errors
  }
  return inferCountryFromTimezone();
}

/**
 * Detects the user's current 2-letter ISO country code via IP geolocation,
 * falling back to timezone inference and cached AsyncStorage value.
 */
export async function detectUserCountryCode(): Promise<string | null> {
  const ipWho = await fetchJsonWithTimeout('https://ipwho.is/');
  if (ipWho && typeof ipWho.country_code === 'string' && ipWho.country_code.length === 2) {
    const code = ipWho.country_code.toUpperCase();
    AsyncStorage.setItem(DETECTED_COUNTRY_KEY, code).catch(() => {});
    return code;
  }

  const ipApi = await fetchJsonWithTimeout('https://ipapi.co/json/');
  if (ipApi && typeof ipApi.country_code === 'string' && ipApi.country_code.length === 2) {
    const code = ipApi.country_code.toUpperCase();
    AsyncStorage.setItem(DETECTED_COUNTRY_KEY, code).catch(() => {});
    return code;
  }

  const tzCode = inferCountryFromTimezone();
  if (tzCode) {
    return tzCode;
  }

  try {
    const cached = await AsyncStorage.getItem(DETECTED_COUNTRY_KEY);
    if (cached && cached.length === 2) {
      return cached.toUpperCase();
    }
  } catch {
    // Ignore storage errors
  }

  return null;
}
