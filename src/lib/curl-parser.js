/**
 * Robust cURL parser to extract authentication details from browser's "Copy as cURL" commands.
 */
export function parseCurl(curlString) {
  if (!curlString) return null;

  const result = {
    headers: {},
    cookies: '',
    params: {},
    hostname: '1024terabox.com',
    fullUrl: '',
    baseUrl: '',
    raw: curlString
  };

  try {
    let normalized = curlString.replace(/\\\r?\n/g, ' ').replace(/\^\r?\n/g, ' ');
    
    // 1. Headers & Cookies
    const headerRegex = /(?:-H|--header)\s+(['"])(.*?)\1/gi;
    let match;
    while ((match = headerRegex.exec(normalized)) !== null) {
      const headerContent = match[2];
      const colonIndex = headerContent.indexOf(':');
      if (colonIndex > -1) {
        const key = headerContent.substring(0, colonIndex).trim();
        const value = headerContent.substring(colonIndex + 1).trim();
        if (key.toLowerCase() === 'cookie') {
          result.cookies = value;
        } else {
          result.headers[key] = value;
        }
      }
    }

    const cookieFlagRegex = /(?:-b|--cookie)\s+(['"])(.*?)\1/gi;
    let cookieMatch;
    while ((cookieMatch = cookieFlagRegex.exec(normalized)) !== null) {
      result.cookies = cookieMatch[2];
    }

    // 2. URL & Parameters
    const urlMatch = normalized.match(/['"](https?:\/\/[^'"]+)['"]/i) || normalized.match(/(https?:\/\/[^\s'"]+)/i);
    if (urlMatch) {
      const urlStr = urlMatch[1];
      result.fullUrl = urlStr;
      try {
        const url = new URL(urlStr);
        result.hostname = url.hostname;
        result.baseUrl = `${url.protocol}//${url.hostname}${url.pathname}`;
        url.searchParams.forEach((val, key) => {
          result.params[key] = val;
        });
      } catch (e) {
        console.warn('URL parse failure:', urlStr);
      }
    }

    return result;
  } catch (e) {
    console.error('Parser Error:', e);
    return null;
  }
}

/**
 * Harvest signatures and security tokens (sign, timestamp, jsToken) from TeraBox.
 */
export async function harvestSignatures(hostname, cookies, userAgent) {
  try {
    const commonHeaders = {
      'Cookie': cookies,
      'User-Agent': userAgent || 'Mozilla/5.0 ...',
      'Referer': `https://${hostname}/main`,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8'
    };

    const result = { sign: null, timestamp: null, jsToken: null };

    // Part 1: Try api/getsign
    try {
      const apiRes = await fetch(`https://${hostname}/api/getsign?app_id=250288&web=1`, { headers: commonHeaders });
      const apiData = await apiRes.json();
      if (apiData.errno === 0) {
        result.sign = apiData.sign || result.sign;
        result.timestamp = apiData.timestamp || result.timestamp;
      }
    } catch (e) { console.warn('[HARVEST] getsign failed'); }

    // Part 2: HTML Scrape for jsToken and signatures
    const response = await fetch(`https://${hostname}/main`, { headers: commonHeaders });
    const html = await response.text();

    const jsTokenMatch = html.match(/jsToken\s?[:=]\s?['"]([^"']+)['"]/i) || 
                         html.match(/window\.jsToken\s?=\s?['"]([^"']+)['"]/i);
    if (jsTokenMatch) result.jsToken = jsTokenMatch[1];

    const localSign = html.match(/locals\.set\(['"]sign['"]\s?,\s?['"]([^"']+)['"]\)/i);
    const localTs = html.match(/locals\.set\(['"]timestamp['"]\s?,\s?['"]([^"']+)['"]\)/i);
    const jsonSign = html.match(/["']?sign["']?\s?[:=]\s?["']([^"']+)["']/i);
    const jsonTs = html.match(/["']?timestamp["']?\s?[:=]\s?(\d+)/i);

    result.sign = result.sign || (localSign ? localSign[1] : (jsonSign ? jsonSign[1] : null));
    result.timestamp = result.timestamp || (localTs ? localTs[1].replace(/['"]/g, '') : (jsonTs ? jsonTs[1] : null));

    return result;
  } catch (error) {
    return { sign: null, timestamp: null, jsToken: null };
  }
}

export function generateLogId() {
  return Math.random().toString().substring(2, 17);
}
