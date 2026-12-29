import assert from 'node:assert/strict';
import {test} from 'node:test';
import worker, {parseTrain} from './rail.mjs';

const sample = {
  train_name: '01234 Sample Running Status', success: true, message: 'Crossed A',
  data: [
    {station_name:'A', timing:'23:5823:50', delay:'8min'},
    {station_name:'B', timing:'00:1500:13', platform:'3'},
    {station_name:'C', timing:'Destination',delay:'On Time'}
  ]
};
test('normalizes reported times, overnight stops and absent arrivals', () => {
  const train = parseTrain('01234', sample);
  assert.equal(train.name, 'Sample');
  assert.equal(train.stops[0].scheduled, '23:50');
  assert.equal(train.stops[0].reported, '23:58');
  assert.equal(train.stops[1].day, 2);
  assert.equal(train.stops[2].scheduled, '');
  assert.equal(train.stops[2].delay, '');
});
test('rejects invalid, empty and mismatched data', () => {
  assert.throws(() => parseTrain('12345', sample));
  assert.throws(() => parseTrain('01234', {...sample, data:[]}));
  assert.throws(() => parseTrain('01234', {success:false}));
});
test('worker permits only a five-digit number and reuses cached responses', async t => {
  const cache = new Map();
  globalThis.caches = {default:{
    match: key => cache.get(key.url)?.clone(),
    put: (key, value) => cache.set(key.url, value)
  }};
  const mock = t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://rappid.in/apis/train.php?train_no=01234');
    return Response.json(sample);
  });
  const request = number => worker.fetch(new Request('https://example.org/?train=' + number));
  assert.equal((await request('bad')).status, 400);
  assert.equal((await request('01234')).headers.get('access-control-allow-origin'), '*');
  assert.equal((await (await request('01234')).json()).number, '01234');
  assert.equal(mock.mock.callCount(), 1);
});
