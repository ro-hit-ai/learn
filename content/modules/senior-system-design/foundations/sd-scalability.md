# Scalability, latency and throughput

## 5-minute revision card

**Key rules**

- Latency is time per request; throughput is requests per unit time.
- Report percentiles, not just averages.
- Scale out stateless parts first.
- The slowest saturated resource sets capacity.
- Measure before changing the design.

**3 gotchas**

- An average hides a painful slow tail.
- Adding servers does nothing if the database is the limit.
- A fan-out request is as slow as its slowest call.

**3 interview one-liners**

- *Vertical vs horizontal?* A bigger machine versus more machines.
- *Why stateless services?* Any instance can serve any request.
- *What is p99?* The value 99 percent of requests are at or below.

---

**Track:** Senior · **Level:** CORE. Every design discussion uses these three words.

## Mental model

A **toll road**. Latency is how long one car takes. Throughput is cars per hour. Adding lanes raises throughput; it does not make one car faster. A single narrow bridge limits everything.

## Scaling paths

```text
vertical                     horizontal
+-----------+                +-----+ +-----+ +-----+
|  bigger   |                | app | | app | | app |
|  machine  |                +--+--+ +--+--+ +--+--+
+-----------+                   +-------+-------+
limit: largest box              load balancer
                                limit: shared state
```

Horizontal scaling works when instances keep **no private state**: sessions, uploads and caches move to shared stores.

## Percentiles

```js
function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil((p / 100) * sorted.length) - 1];
}
const ms = [10, 11, 12, 13, 14, 15, 16, 17, 18, 900];
console.log(percentile(ms, 50));   // -> 14
console.log(percentile(ms, 99));   // -> 900
console.log(ms.reduce((a, b) => a + b) / ms.length);   // -> 102.6
```

The average (102.6) describes **nobody**: most requests take about 14 ms and one takes 900.

## Tail latency in fan-out

If one backend call is slow 1 time in 100, a page that needs 100 calls is slow most of the time.

```js
console.log((1 - 0.99 ** 100).toFixed(2));   // -> 0.63
```

Reduce it with fewer calls, caching, timeouts and hedged requests.

## Little's law

`items in the system = arrival rate x time in system`. At 200 requests per second and 0.5 s each, about 100 are in flight: your connection pools must allow for that.

## Finding the bottleneck

Look at saturation: CPU, memory, disk I/O, network, connection pools, locks. Fix the tightest one, then measure again, because the bottleneck moves.

## Common mistakes

- - Quoting only averages.
- - Scaling the web tier when queries are slow.
- - Keeping sessions in process memory.
- - Ignoring queueing as utilisation nears 100%.
- - Optimising without a target number.

## Interview questions

**1. What is the difference between latency and throughput?**
Latency is the time for one operation; throughput is how many operations complete per unit time. Batching often raises throughput while adding latency.

**2. How would you scale a web application ten times?**
Measure first, make the app tier stateless and replicate it, cache reads, add read replicas, move slow work to queues, then shard if writes demand it.

**3. Why does latency rise sharply near full utilisation?**
Requests queue behind each other, and waiting time grows much faster than load as spare capacity disappears.

**4. When is vertical scaling the right answer?**
When it is cheap, buys enough time, and avoids distributed complexity, for example for a single relational database early on.

**5. What is tail latency and why care?**
The slowest few percent; with fan-out or many requests per page, users hit it often.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const calls = [20, 35, 90];
console.log(Math.max(...calls));
console.log(calls.reduce((a, b) => a + b));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
90
145
```

Calls made in parallel cost about the slowest one (90 ms); made one after another they cost the sum (145 ms).
