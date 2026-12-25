// 重い測りを、いくつかの働き手（worker）に分けて同時に回す。CPU の半分だけ使う
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
export async function runAll(file, jobs) {
  const out = []; let next = 0;
  const one = async () => { while (next < jobs.length) { const k = next++; out[k] = await new Promise((res, rej) => { const w = new Worker(file, { workerData: jobs[k] }); w.on('message', res); w.on('error', rej); }); } };
  await Promise.all(Array.from({ length: Math.min(jobs.length, Math.max(2, Math.floor(cpus().length / 2))) }, one));
  return out;
}
export { isMainThread, parentPort, workerData };
