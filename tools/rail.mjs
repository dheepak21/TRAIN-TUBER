// One adapter for GitHub Actions and the optional on-demand Worker.
const text = (value, max = 100) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

export function parseTrain(number, payload) {
  const title = text(payload?.train_name);
  if (!/^\d{5}$/.test(number) || !payload?.success || !title.startsWith(number + ' ') ||
      !Array.isArray(payload.data) || payload.data.length < 2 || payload.data.length > 350) {
    throw new Error('No matching train');
  }
  let day = 1;
  let previous = '';
  const stops = payload.data.map((row, index) => {
    const station = text(row.station_name);
    if (!station) throw new Error('Missing station');
    // Rappid puts the reported time first and the booked time second.
    // A destination row often says only "Destination". Never invent its arrival.
    const pair = text(row.timing).match(/^([01]\d:[0-5]\d|2[0-3]:[0-5]\d)\s*([01]\d:[0-5]\d|2[0-3]:[0-5]\d)$/);
    const scheduled = pair?.[2] || '';
    if (scheduled && scheduled < previous) day++;
    if (scheduled) previous = scheduled;
    return {
      station, scheduled, day: scheduled ? day : null,
      reported: pair?.[1] || '', delay: pair ? text(row.delay, 25) : '',
      platform: text(row.platform, 10).replace(/^-$/, ''),
      halt: index && index < payload.data.length - 1 ? text(row.halt, 16) : ''
    };
  });
  if (!stops.some(stop => stop.scheduled)) throw new Error('Missing timetable');
  return {
    number, name: title.slice(6).replace(/ Running Status$/i, ''),
    message: text(payload.message, 210), ageAtCheck: text(payload.updated_time, 60),
    checked: new Date().toISOString(), stops
  };
}

export async function loadTrain(number) {
  if (!/^\d{5}$/.test(number)) throw new Error('Invalid train number');
  const res = await fetch('https://rappid.in/apis/train.php?train_no=' + number, {
    signal: AbortSignal.timeout(12500), redirect: 'error'
  });
  if (!res.ok) throw new Error('Rappid returned HTTP ' + res.status);
  return parseTrain(number, await res.json());
}

// Optional Cloudflare Worker. Accept only a single train number, never a URL.
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const number = url.searchParams.get('train');
    const headers = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
    if (request.method !== 'GET' || url.pathname !== '/' || !/^\d{5}$/.test(number)) {
      return new Response('Expected ?train=12345', { status: 400, headers });
    }
    const key = new Request(url.origin + '/?train=' + number);
    const cached = await caches.default.match(key);
    if (cached) return cached;
    try {
      const train = await loadTrain(number);
      const response = Response.json(train, { headers: {
        ...headers, 'Cache-Control': 'public, max-age=60'
      }});
      await caches.default.put(key, response.clone());
      return response;
    } catch {
      return Response.json({error:'Train unavailable'}, {status: 503, headers});
    }
  }
};
