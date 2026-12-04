# worker_threads, cluster and child_process

## 5-minute revision card

**Key rules**

- Workers for CPU work in JavaScript.
- Cluster or replicas to use more cores for requests.
- Child processes for other programs and isolation.
- Reuse workers through a pool.
- Never build shell commands from user input.

**3 gotchas**

- Messages are copied unless transferred or shared.
- Cluster workers do not share memory, so in-memory sessions break.
- exec buffers output and uses a shell.

**3 interview one-liners**

- *Worker versus process?* Same process with separate isolate, versus separate memory and OS process.
- *Pass arguments safely?* execFile or spawn with an array.
- *Pool size?* Around the number of cores for CPU work.

---

**Track:** Senior · **Level:** CORE.

## Mental model

**Hiring help**: a worker is a second cook in the same kitchen, cluster is opening identical kitchens behind one door, and a child process is phoning an outside caterer.

## Choose

```text
CPU-heavy JavaScript      -> worker_threads (pool)
serve more requests       -> cluster / more containers
run ffmpeg, git, python   -> child_process (spawn/execFile)
lots of waiting on I/O    -> nothing: async I/O is enough
```

## A worker from one file

```js
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
if (isMainThread) {
  new Worker(__filename, { workerData: 20 }).on('message', (v) => console.log('fib', v));
} else {
  const fib = (n) => (n < 2 ? n : fib(n - 1) + fib(n - 2));
  parentPort.postMessage(fib(workerData));
}
// output:
//   fib 6765
```

## Safe child process

```js
const { execFile } = require('node:child_process');
execFile(process.execPath, ['-e', 'console.log(process.argv[1])', 'a; echo hacked'], (err, out) => console.log(out.trim()));
// output:
//   a; echo hacked
```

The argument is data, never interpreted by a shell.

## Common mistakes

- - Spawning a worker per request.
- - Using workers for database waiting.
- - Not handling worker errors and exits.
- - exec with concatenated input.
- - Assuming cluster shares caches.

## Interview questions

**1. When use worker threads?**
CPU-bound JavaScript that would otherwise block the loop.

**2. How does cluster work?**
A primary process forks workers that share the listening port, with connections distributed among them.

**3. spawn versus exec?**
spawn streams output without a shell by default; exec buffers and runs through a shell.

**4. How share memory between threads?**
SharedArrayBuffer with Atomics, or transfer ArrayBuffers.

**5. Cluster or containers?**
Containers with an orchestrator are common; cluster helps on a single machine.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const { MessageChannel } = require('node:worker_threads');
const { port1, port2 } = new MessageChannel();
const data = { n: 1 };
port2.once('message', (m) => { console.log(m.n, m === data); port1.close(); });
port1.postMessage(data);
data.n = 2;
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
1 false
```

The message is cloned when posted, so later changes do not travel and the object is a different one.
