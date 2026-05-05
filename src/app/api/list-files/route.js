import { NextResponse } from 'next/server';
import { parseCurl, harvestSignatures, generateLogId } from '@/lib/curl-parser';

export async function POST(req) {
  try {
    const { 
      path = '/', 
      curlString,
      manualSign,
      manualTimestamp,
      manualJsToken,
      manualBdsToken,
      manualDpLogid
    } = await req.json();

    if (!curlString) {
      return NextResponse.json({ error: 'Magic Session required.' }, { status: 401 });
    }

    const parsed = parseCurl(curlString);
    if (!parsed || !parsed.cookies) {
      return NextResponse.json({ error: 'Invalid session cURL.' }, { status: 400 });
    }

    const targetHostname = parsed.hostname || '1024terabox.com';
    const finalCookie = parsed.cookies;
    const userAgent = parsed.headers['User-Agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
    
    const csrfMatch = finalCookie.match(/csrfToken=([^; ]+)/);
    const csrfToken = csrfMatch ? csrfMatch[1] : '';

    const apiUrl = new URL(parsed.baseUrl.includes('/api/') ? parsed.baseUrl : `https://${targetHostname}/api/list`);
    
    // START with all params from the browser's working URL
    const queryParams = {
      ...parsed.params,
      dir: path,
      order: 'name',
      desc: '0',
      web: '1',
      app_id: parsed.params.app_id || '250528',
      channel: parsed.params.channel || 'dubox',
      clienttype: '0',
    };

    // Override only if manual signatures are present
    if (manualSign) queryParams.sign = manualSign;
    if (manualTimestamp) queryParams.timestamp = manualTimestamp;
    if (manualJsToken) queryParams.jsToken = manualJsToken;
    if (manualBdsToken || parsed.params.bdstoken) queryParams.bdstoken = manualBdsToken || parsed.params.bdstoken;

    // Use harvested as fallback only if still missing
    if (!queryParams.sign || !queryParams.timestamp) {
      console.log('[API] Signatures missing in cURL. Attempting auto-harvest...');
      const harvested = await harvestSignatures(targetHostname, finalCookie, userAgent);
      queryParams.sign = queryParams.sign || harvested.sign;
      queryParams.timestamp = queryParams.timestamp || harvested.timestamp;
      queryParams.jsToken = queryParams.jsToken || harvested.jsToken;
    }
    
    // LOGID Mirroring
    queryParams.logid = manualDpLogid || queryParams.logid || generateLogId();
    if (manualDpLogid) queryParams['dp-logid'] = manualDpLogid;

    Object.entries(queryParams).forEach(([key, val]) => {
      if (val !== undefined && val !== null) apiUrl.searchParams.set(key, String(val));
    });

    let response;
    try {
      console.log(`[API] Attempting mirror fetch: ${targetHostname}`);
      response = await fetch(apiUrl.toString(), {
        headers: {
          'User-Agent': userAgent,
          ...parsed.headers,
          'Cookie': finalCookie,
          'X-Csrf-Token': csrfToken,
          'X-CSRF-Token': csrfToken,
          'Origin': `https://${targetHostname}`,
          'Referer': parsed.headers.Referer || `https://${targetHostname}/main`,
        },
      });
    } catch (e) {
      console.warn('[API] Mirror connection failed. Trying universal host fallback...');
      const fallbackUrl = new URL(apiUrl.toString());
      fallbackUrl.hostname = 'www.1024terabox.com';
      response = await fetch(fallbackUrl.toString(), {
        headers: {
          'User-Agent': userAgent,
          ...parsed.headers,
          'Cookie': finalCookie,
          'X-Csrf-Token': csrfToken,
          'X-CSRF-Token': csrfToken,
          'Origin': 'https://www.1024terabox.com',
          'Referer': 'https://www.1024terabox.com/main',
        },
      });
    }

    const data = await response.json();

    if (data.errno !== 0) {
      console.error(`[API] Listing failed with errno ${data.errno}`, data);
      return NextResponse.json({ 
        error: `Session Error (${data.errno}). Try refreshing your cURL in Settings.`, 
        details: data 
      }, { status: 401 });
    }

    const b64Curl = Buffer.from(curlString).toString('base64');
    const origin = req.headers.get('origin') || `http://${req.headers.get('host')}`;
    const items = (data.list || []).map(item => ({
      name: item.server_filename,
      size: item.size,
      fs_id: item.fs_id,
      path: item.path,
      isDir: item.isdir === 1,
      thumbnail: item.thumbs?.url3 || item.thumbs?.url1 ? 
        `${origin}/api/proxy?url=${encodeURIComponent(item.thumbs?.url3 || item.thumbs?.url1)}&curl=${encodeURIComponent(b64Curl)}` : null,
      category: item.category,
      updatedAt: item.server_mtime,
    }));

    return NextResponse.json({ success: true, path, items });

  } catch (error) {
    console.error('CRITICAL API ERROR:', error);
    return NextResponse.json({ error: 'Connection failure', details: error.message }, { status: 500 });
  }
}
