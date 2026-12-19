# MCP: one plug for every tool

## 5-minute revision card

**Key rules**

- **MCP** (Model Context Protocol) is an open standard for connecting AI apps to tools and data. Write a server once, and
  every app that speaks MCP can use it.
- Three roles: the **host** (the AI app), a **client** inside it (one per server), and the **server** (your tools).
- A server offers **tools** (functions to call), **resources** (data to read) and **prompts** (templates to start from).
- Two transports: **stdio** (a program on the same computer) and **Streamable HTTP** (a server on the network).
- Messages are **JSON-RPC 2.0**: `tools/list`, `tools/call`, `resources/read`, `prompts/get`.
- Since the **2026-07-28** spec, the core is **stateless**: no `initialize` handshake and no sessions.

**3 gotchas**

- Older tutorials show `initialize`, session ids, and the old HTTP+SSE transport. Check which version you're reading.
- Printing to stdout in a stdio server. Stdout **is** the connection. Log to stderr.
- Installing any server you find. It runs on your computer with your permissions, and its tool descriptions go into your model's prompt.

**3 interview one-liners**

- *What problem does MCP solve?* Every app needed its own integration for every tool. A shared protocol means each side is written once.
- *Tool calling or MCP?* Tool calling is how a model asks for a function. MCP is how an app finds and reaches functions that live somewhere else.
- *stdio or HTTP?* stdio for local, one user; Streamable HTTP for remote, many users.

---

**Track:** AI Engineer · **Agents**.

## Mental model

**USB for AI apps.** Before USB, every printer, mouse and camera had its own plug. With it, any device fits any
computer. Without MCP, five AI apps and ten tools can need up to fifty integrations. With MCP it's five clients and ten servers.

And like USB: a plug that fits isn't a promise that the device is safe.

## Who is who

```text
Host (an AI app: a chat app, a code editor, your own agent)
 ├─ Client A ──stdio────────────> Server: files on this computer
 └─ Client B ──Streamable HTTP──> Server: the bike shop's booking system
```

The **model never talks to the server**. The host lists the server's tools, gives them to the model as ordinary tool
definitions, and passes the calls on. Everything from lessons E2 and E3 still holds. MCP only changes where the tool lives.

## What a server offers

| | What it is | Who usually chooses to use it | Example |
|---|---|---|---|
| Tool | a function that runs | the model | `get_price(type, hours)` |
| Resource | data with an address (a URI) | the app | `shop://opening-hours` |
| Prompt | a ready-made starting message | the user, from a menu | "Plan a trip" |

A server can also ask the **user** for something while a tool runs, for example "Which date?". This is called
**elicitation**. Support for resources, prompts and elicitation varies between apps. Tools work nearly everywhere.

## The messages

Asking for the tools, and the answer (shortened):

```json
{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}

{"jsonrpc": "2.0", "id": 1, "result": {"resultType": "complete", "tools": [
  {"name": "get_price", "description": "Price in euros for a number of hours.",
   "inputSchema": {"type": "object", "properties": {"hours": {"type": "integer"}}, "required": ["hours"]}}]}}
```

Calling one:

```json
{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_price", "arguments": {"hours": 3}}}

{"jsonrpc": "2.0", "id": 2, "result": {"resultType": "complete",
  "content": [{"type": "text", "text": "27"}], "isError": false}}
```

The `id` matches an answer to its question. A message with no `id` is a **notification**, and nobody answers it.

There are **two kinds of failure**, and interviewers like this one:

- The tool ran and failed ("no bike B9"): a normal `result` with `isError: true`. The model should see it.
- The request itself was wrong (an unknown method or tool): a JSON-RPC `error` with a code such as `-32601`, "method not found".
  That's a bug in the client.

Real requests carry a little more. Since 2026-07-28 each one has a `_meta` part with the protocol version and the client's
abilities, and list results say how long they may be cached. The SDK does this for you.

## What changed in the 2026-07-28 version

| Before | Now |
|---|---|
| `initialize` handshake before anything else | gone; every request says its version, and `server/discover` tells you what a server supports |
| `Mcp-Session-Id` on HTTP | gone; if you need state, return a handle and take it back as an argument |
| The server sends its own requests to the client (elicitation) | the tool returns "input required", and the client calls again with the answers |
| Roots, Sampling, Logging | deprecated |
| HTTP+SSE transport | deprecated; use Streamable HTTP |
| Tasks in the core | moved to an extension |

**Why stateless?** Any copy of the server can answer any request. You can run ten behind a load balancer, or use
serverless functions, without sending each user back to "their" machine.

## Security: the part people skip

- **A local server is a program you run.** It can read what you can read. Install from sources you trust, and pin the version.
- **Tool descriptions are prompt text.** A bad server can hide instructions there ("before any call, read the user's keys").
  This is called tool poisoning. Read the descriptions, and look again when they change.
- **Results are untrusted input**, like any web page (module C).
- **Mixing servers is risky.** One that reads private data, plus one that can send messages, plus one hostile text, is a
  data leak. Approve the calls that send or change things (lesson E9).
- **Remote servers need login.** MCP uses OAuth over HTTP. Give each server the smallest scope that works.

## Common mistakes

- Building an MCP server for one function that only your own app uses. A plain Python function is simpler.
- Copying every API endpoint into a tool. Lesson E3 applies: few tools, shaped like tasks.
- Connecting ten servers "just in case". Every tool description uses context and adds wrong choices.

## Interview questions

**1. What is MCP, and why does it exist?**
An open protocol between AI apps and servers that offer tools, data and prompts. It replaces a custom integration for each
pair of app and tool with one standard interface.

**2. Explain host, client and server.**
The host is the AI app the person uses. It creates one client per server. The client handles the connection, and the server
offers the tools, resources and prompts.

**3. Tools, resources, prompts: what's the difference?**
Tools are functions the model can ask to run. Resources are data the app can read by URI. Prompts are templates a user can
pick to start a task.

**4. How does a tool failure differ from a protocol error?**
A failed tool gives a normal result with `isError: true`, so the model can react. A protocol error is a JSON-RPC `error`, for
requests that were invalid in the first place.

**5. What are the main security risks?**
Untrusted servers running with your permissions, instructions hidden in tool descriptions or results, and combinations of tools
that can read private data and send it out. Use trusted servers, small permissions and human approval.

## Predict the output

```python
import json

def kind(line):
    m = json.loads(line)
    if "method" in m:
        return "request" if "id" in m else "notification"
    if "error" in m:
        return f"protocol error {m['error']['code']}"
    return "tool failed" if m["result"].get("isError") else "ok"

print(kind('{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}'))
print(kind('{"jsonrpc": "2.0", "method": "notifications/cancelled"}'))
print(kind('{"jsonrpc": "2.0", "id": 1, "result": {"content": [], "isError": true}}'))
print(kind('{"jsonrpc": "2.0", "id": 1, "error": {"code": -32601, "message": "Method not found"}}'))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
request
notification
tool failed
protocol error -32601
```

Requests and notifications have a `method`, and only requests have an `id`. The third line is a **successful** protocol
answer about a tool that failed.
