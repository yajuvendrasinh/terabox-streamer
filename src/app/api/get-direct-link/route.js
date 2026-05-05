import { NextResponse } from 'next/server';
import { parseCurl, harvestSignatures, generateLogId } from '@/lib/curl-parser';

export async function POST(req) {
  try {
    const { 
      fs_id, 
      path,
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
    if (!parsed) return NextResponse.json({ error: 'Invalid session data' }, { status: 400 });

    const targetHostname = parsed.hostname || '1024terabox.com';
    const finalCookie = parsed.cookies;
    const userAgent = parsed.headers['User-Agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

    const csrfMatch = finalCookie.match(/csrfToken=([^; ]+)/);
    const csrfToken = csrfMatch ? csrfMatch[1] : '';

    const endpoints = [
      {
        name: 'Method E (Dubai Native)',
        url: `https://${targetHostname}/api/streaming`,
        // PURIST MODE: Only send what was in the browser screenshot
        params: { 
          path: path || '/',
          app_id: '250528', 
          clienttype: '0', 
          type: 'M3U8_FLV_264_480', 
          vip: '0'
        },
        useMinimalParams: true 
      },
      {
        name: 'Method C (Global Streaming)',
        url: `https://${targetHostname}/api/streaming`,
        params: { fsids: `[${fs_id}]`, type: 'video', app_id: '250528', web: '1', channel: 'dubox' }
      }
    ];

    const failures = [];

    for (const endpoint of endpoints) {
      try {
        const apiUrl = new URL(endpoint.url);
        
        // Construct query parameters
        let queryParams = {};
        if (endpoint.useMinimalParams) {
          queryParams = { ...endpoint.params };
        } else {
          queryParams = { ...endpoint.params, ...parsed.params };
          if (manualSign) queryParams.sign = manualSign;
          if (manualTimestamp) queryParams.timestamp = manualTimestamp;
          if (manualJsToken) queryParams.jsToken = manualJsToken;
          queryParams.logid = manualDpLogid || queryParams.logid || generateLogId();
          if (manualDpLogid) queryParams['dp-logid'] = manualDpLogid;
        }

        Object.entries(queryParams).forEach(([key, val]) => {
          if (val !== undefined && val !== null) apiUrl.searchParams.set(key, String(val));
        });

        const headers = { 
          'User-Agent': userAgent,
          ...parsed.headers,
          'Cookie': finalCookie,
          'X-Csrf-Token': csrfToken,
          'X-CSRF-Token': csrfToken,
          'Origin': `https://${targetHostname}`,
          'Referer': parsed.headers.Referer || `https://${targetHostname}/main`,
          // Always send THE key in the header
          'X-Js-Token': manualJsToken || parsed.params.jsToken || ''
        };

        let res;
        try {
          res = await fetch(apiUrl.toString(), { headers });
        } catch (e) {
          console.warn(`[EXTRACT] ${endpoint.name} connection failed. Trying fallback...`);
          const fallbackUrl = new URL(apiUrl.toString());
          fallbackUrl.hostname = 'www.1024terabox.com';
          res = await fetch(fallbackUrl.toString(), { 
            headers: { ...headers, Origin: 'https://www.1024terabox.com', Referer: 'https://www.1024terabox.com/main' }
          });
        }

        const text = await res.text();
        
        if (text.includes('#EXTM3U')) {
          const b64Curl = Buffer.from(curlString).toString('base64');
          const origin = req.headers.get('origin') || `http://${req.headers.get('host')}`;
          const proxiedUrl = `${origin}/api/proxy?url=${encodeURIComponent(apiUrl.toString())}&curl=${encodeURIComponent(b64Curl)}&jsToken=${encodeURIComponent(manualJsToken || parsed.params.jsToken || '')}`;
          console.log(`[API] SUCCESS! Proxied Native Stream: ${proxiedUrl.substring(0, 50)}...`);
          return NextResponse.json({ success: true, file: { dlink: proxiedUrl, fs_id } });
        }

        try {
          const data = JSON.parse(text);
          if (data.errno === 0) {
            const dlink = data.dlink || data.list?.[0]?.dlink;
            if (dlink) {
              const b64Curl = Buffer.from(curlString).toString('base64');
              const origin = req.headers.get('origin') || `http://${req.headers.get('host')}`;
              const proxiedUrl = `${origin}/api/proxy?url=${encodeURIComponent(dlink)}&curl=${encodeURIComponent(b64Curl)}`;
              return NextResponse.json({ success: true, file: { dlink: proxiedUrl, fs_id } });
            }
          }
          failures.push({ method: endpoint.name, errno: data.errno, msg: data.errmsg || 'Unknown Error' });
        } catch (e) {
          failures.push({ method: endpoint.name, error: 'Malformed response', raw: text.substring(0, 50) });
        }

      } catch (e) {
        failures.push({ method: endpoint.name, error: e.message });
      }
    }

    return NextResponse.json({ 
      error: `Extraction failed. Error 31074 persists.`, 
      details: failures 
    }, { status: 500 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error', details: error.message }, { status: 500 });
  }
}
