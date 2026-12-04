# Graceful shutdown

## 5-minute revision card

**Key rules**

- Fail the readiness check first.
- Stop accepting new connections.
- Let in-flight requests finish, with a deadline.
- Close queues and databases after the server.
- Exit non-zero if the deadline passes.

**3 gotchas**

- Idle keep-alive connections can hold close open.
- npm may not forward signals as you expect: run node directly in containers.
- Windows does not deliver SIGTERM the way Linux does.

**3 interview one-liners**

- *Which signals?* SIGTERM from orchestrators, SIGINT from Ctrl+C.
- *Why a timeout?* A stuck request must not block deployment.
- *After uncaughtException?* Log, clean up quickly and exit.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **shop at closing time**: turn the sign, serve those already inside, then switch off the lights, and lock up anyway if someone lingers too long.

## Sequence

```text
SIGTERM
 1 readiness -> 503
 2 server.close()           no new connections
 3 close idle keep-alives
 4 wait for in-flight ----- deadline ---> force close
 5 close queue, db, cache
 6 exit
```

## Wiring

```js
// Not run here: needs a running app and real signals
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, async () => {
    const ok = await shutdown();
    process.exit(ok ? 0 : 1);
  });
}
```

## close waits

```js
const http = require('node:http');
const server = http.createServer((q, res) => setTimeout(() => { console.log('responding'); res.end('done'); }, 30));
server.listen(0, async () => {
  const pending = fetch(`http://127.0.0.1:${server.address().port}`, { headers: { connection: 'close' } }).then((r) => r.text());
  setTimeout(() => server.close(() => console.log('closed')), 10);
  await pending;
});
// output:
//   responding
//   closed
```

## Common mistakes

- - process.exit immediately on a signal.
- - Closing the database before requests finish.
- - No deadline.
- - Health check that stays green while draining.
- - Swallowing cleanup errors silently.

## Interview questions

**1. What is graceful shutdown?**
Stopping intake, completing current work within a limit, releasing resources and exiting.

**2. What signal does a container receive on stop?**
SIGTERM, followed by SIGKILL after a grace period.

**3. Handling WebSockets?**
Tell clients to reconnect and close connections, since they never finish on their own.

**4. What about background jobs?**
Stop taking new jobs, finish or release current ones and make jobs safe to retry.

**5. Why order resources?**
Requests still need the database until they are done.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
process.on('exit', () => { setTimeout(() => console.log('late'), 0); console.log('exit'); });
console.log('end of script');
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
end of script
exit
```

The exit handler can only do synchronous work; the timer never runs. Do asynchronous cleanup earlier.
