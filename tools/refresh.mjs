import {readFile, writeFile, rename} from 'node:fs/promises';
import {loadTrain} from './rail.mjs';

const file = new URL('../rail-data.json', import.meta.url);
const previous = JSON.parse(await readFile(file, 'utf8').catch(() => '[]'));
const numbers = ['12676', '12675', '12674', '12671', '06034', '12626'];
const records = [];
let successes = 0;
for (const number of numbers) {
  try {
    const train = await loadTrain(number);
    records.push(train);
    successes++;
    console.log(number, train.stops.length, 'stops');
  } catch (err) {
    console.warn(number, err.message);
    const old = previous.find(row => row.number === number);
    if (old) records.push(old); // Keep its original timestamp.
  }
}
if (!successes) throw new Error('Feed unavailable. Keeping previous data.');
const temp = new URL('../rail-data.tmp', import.meta.url);
await writeFile(temp, JSON.stringify(records, null, 2) + '\n');
await rename(temp, file);
