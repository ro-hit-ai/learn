# Design: ride sharing

## 5-minute revision card

**Key rules**

- Keep latest locations in memory.
- Index space into cells.
- Search the cell and its neighbours.
- Offer a driver atomically.
- Drive the trip with a state machine.

**3 gotchas**

- Writing every location ping to the main database.
- Two riders matched with one driver.
- Missing a nearby driver just across a cell border.

**3 interview one-liners**

- *Geohash idea?* Nearby points tend to share a prefix.
- *Why neighbours?* The closest driver may be in the next cell.
- *Surge?* A price signal from demand and supply per area.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A city drawn as a **grid of squares**, each with a whiteboard listing the free drivers inside. To find one, read your square's board and the eight around it.

## Requirements

Drivers report location; riders request; match nearby; track the trip; price and pay.

## Estimates

```js
const drivers = 500_000, everySeconds = 4;
console.log(drivers / everySeconds);   // -> 125000
console.log((drivers / everySeconds) * 100 / 1e6);   // -> 12.5
```

125,000 updates a second, about 12.5 MB/s at 100 bytes each.

## Cells

```text
+----+----+----+
| nw | n  | ne |
+----+----+----+
| w  | ME | e  |
+----+----+----+
| sw | s  | se |
+----+----+----+
```

## Architecture

```text
driver app -> location service -> in-memory geo index (sharded by region)
rider app  -> trip service -> matching -> offer -> driver
                  |-> trip store, payments, notifications, history stream
```

## Trip states

```text
requested -> offered -> accepted -> arrived -> in_trip -> completed -> paid
     \-> cancelled        \-> (decline) back to requested
```

## Concurrency

Mark a driver "offered" with a conditional update and expiry so only one request holds them.

## Ranking

Nearest by straight line is a first filter; rank by estimated time of arrival over roads.

## Common mistakes

- - Scanning every driver.
- - No expiry for stale locations.
- - Offers without timeouts.
- - One global shard.
- - Trusting client-reported fares.

## Interview questions

**1. How find nearby drivers quickly?**
A spatial index of cells in memory; query the rider's cell and neighbours, then compute distance.

**2. How avoid double assignment?**
An atomic state change on the driver with a time limit.

**3. How shard?**
By geographic region, handling borders by querying adjacent shards.

**4. What if the location service loses data?**
It rebuilds within seconds from fresh pings; durable history goes through a stream.

**5. How calculate fares?**
Server side from recorded route and rules, auditable.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const cell = (x, y, size) => `${Math.floor(x / size)}:${Math.floor(y / size)}`;
console.log(cell(9.9, 0, 10), cell(10.1, 0, 10));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
0:0 1:0
```

Two points 0.2 apart fall in different cells, which is why neighbours must be searched.
