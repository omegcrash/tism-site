// Cloudflare Worker: Automatic ATProto handle verification for *.tism.social
// Route: *.tism.social/.well-known/atproto-did
//
// Lets Bluesky AppView, tism.social, and every federated ATProto service resolve
// @<user>.tism.social automatically with ZERO manual Cloudflare DNS TXT records.

const RESERVED_HOSTS = new Set([
  'tism.social',
  'www.tism.social',
  'pds.tism.social',
]);

const PDS_BASE = 'https://pds.tism.social';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    if (url.pathname !== '/.well-known/atproto-did') {
      return new Response('Not Found', { status: 404 });
    }
    if (RESERVED_HOSTS.has(host) || !/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]\.tism\.social$/.test(host)) {
      return new Response('Not Found', { status: 404 });
    }

    const res = await fetch(
      `${PDS_BASE}/xrpc/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(host)}`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'TISM-Handle-Verifier/1.0 (+https://tism.social)',
        },
      },
    );

    if (!res.ok) {
      return new Response('Handle not found', { status: 404 });
    }

    const data = await res.json().catch(() => null);
    const did = typeof data?.did === 'string' ? data.did.trim() : '';
    if (!did.startsWith('did:')) {
      return new Response('Handle not found', { status: 404 });
    }

    return new Response(did, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'public, max-age=60',
        'access-control-allow-origin': '*',
      },
    });
  },
};
