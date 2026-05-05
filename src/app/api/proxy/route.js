import { NextResponse } from 'next/server';
import { parseCurl } from '@/lib/curl-parser';
import fs from 'fs';
import path from 'path';

function logToFile(msg) {
    const logPath = path.join(process.cwd(), 'proxy_logs.txt');
    const timestamp = new Date().toISOString();
    fs.appendFileSync(logPath, `[${timestamp}] ${msg}\n`);
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const targetUrl = searchParams.get('url');
    const curlParam = searchParams.get('curl');
    const curlString = curlParam ? Buffer.from(curlParam, 'base64').toString() : (req.headers.get('x-tera-curl') || '');

    if (!targetUrl) return new Response('Missing URL', { status: 400 });

    const parsed = parseCurl(decodeURIComponent(curlString));
    const targetHostname = new URL(targetUrl).hostname;

    logToFile(`REQUESTING: ${targetUrl.substring(0, 150)}`);

    const headers = {
      'User-Agent': parsed?.headers['User-Agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Cookie': parsed?.cookies || '',
      'Referer': `https://${targetHostname}/main`,
      'Origin': `https://${targetHostname}`,
      'Accept': '*/*',
    };

    const jsToken = searchParams.get('jsToken') || req.headers.get('x-js-token');
    if (jsToken) headers['X-Js-Token'] = jsToken;

    let res;
    try {
      res = await fetch(targetUrl, { headers });
    } catch (e) {
      logToFile(`NETWORK FAILURE: ${e.message}`);
      return new Response('Network Failure', { status: 502 });
    }

    logToFile(`UPSTREAM STATUS: ${res.status} ${res.statusText}`);

    if (!res.ok) {
        const errorText = await res.text();
        logToFile(`REJECTION BODY: ${errorText.substring(0, 300)}`);
        return new Response(errorText, { status: res.status });
    }

    const contentType = res.headers.get('content-type') || '';

    if (contentType.includes('mpegurl') || contentType.includes('application/vnd.apple.mpegurl') || targetUrl.includes('.m3u8')) {
      const text = await res.text();
      const baseUrl = targetUrl.substring(0, targetUrl.lastIndexOf('/') + 1);
      
      logToFile(`HLS MANIFEST FETCHED. EXCERPT: ${text.substring(0, 100).replace(/\n/g, ' ')}`);

      const origin = req.headers.get('origin') || `http://${req.headers.get('host')}`;

      const lines = text.split('\n').map(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          let absoluteUrl;
          try {
             // Handle both relative and absolute paths precisely
             absoluteUrl = trimmed.startsWith('http') ? trimmed : new URL(trimmed, baseUrl).toString();
          } catch (e) {
             return line;
          }
          // The Final Handshake: Absolute Proxy + Session + Security Token
          return `${origin}/api/proxy?url=${encodeURIComponent(absoluteUrl)}&curl=${encodeURIComponent(curlParam || '')}&jsToken=${encodeURIComponent(jsToken || '')}`;
        }
        return line;
      });

      logToFile(`HLS REWRITE COMPLETE: ${lines.filter(l => !l.startsWith('#')).length} chunks mapped to proxy.`);

      return new Response(lines.join('\n'), {
        headers: {
          'Content-Type': 'application/vnd.apple.mpegurl',
          'Access-Control-Allow-Origin': '*',
        }
      });
    }

    return new Response(res.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      }
    });

  } catch (error) {
    logToFile(`FATAL PROXY ERROR: ${error.message}`);
    return new Response('Proxy Error', { status: 500 });
  }
}
