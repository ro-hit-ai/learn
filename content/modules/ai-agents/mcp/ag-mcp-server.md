# Build an MCP server and use it from your agent

## 5-minute revision card

**Key rules**

- Install `mcp`. In version 2 of the SDK a server is `MCPServer("name")`, with `@server.tool()`, `@server.resource(uri)` and `@server.prompt()`.
- Type hints become the schema, and the docstring becomes the description. You write no JSON.
- `server.run()` uses stdio. `server.run("streamable-http")` serves HTTP.
- `Client(...)` takes a URL, a command to start, or, in tests, the **server object itself**.
- An MCP tool fits your agent with a small adapter: name, description, `input_schema`, and a function that calls it.

**3 gotchas**

- Tutorials for version 1 use `from mcp.server.fastmcp import FastMCP`, and `ClientSession` with `initialize()`. Version 2 renamed and simplified this.
- `print()` in a stdio server breaks the connection. Use `logging`, which writes to stderr.
- The client is async. A plain (sync) agent loop needs a thread between them.

**3 interview one-liners**

- *How do you test an MCP server?* Connect a client to it in memory: no process, no port, real protocol.
- *How does the schema get made?* The SDK reads the function's type hints and validates each call against them.
- *How do you deploy one?* Streamable HTTP behind HTTPS with OAuth; it's stateless, so you can run several copies.

---

**Track:** AI Engineer · **Agents**.

## Mental model

In lesson E7 the server was a plug. Now you wire one. The bike shop's functions stay as they are. The server is a thin
layer that says "here are my functions" in a language every AI app understands. At the other end, your agent gets an
adapter, so an MCP tool looks like any other tool in its list.

## Worked example: `shop_server.py`

```python
# shop_server.py: the bike shop as an MCP server. Any MCP host can use it, not only our agent.
from typing import Annotated, Literal

from mcp.server import MCPServer
from pydantic import Field

from shop import PRICE_PER_HOUR
from shop import find_bikes as free_bikes

server = MCPServer("bike-shop", instructions="Look up bikes and prices. It can't make bookings.")
BikeType = Annotated[Literal["city", "electric"], Field(description="Use 'electric' for e-bikes.")]


@server.tool()
def find_bikes(type: BikeType) -> list[str]:
    """Ids of the bikes of one type that are free right now."""
    return [bike["id"] for bike in free_bikes(type)]


@server.tool()
def get_price(type: BikeType, hours: Annotated[int, Field(ge=1, le=24)]) -> int:
    """Price in euros for hiring one bike for a number of hours."""
    return PRICE_PER_HOUR[type] * hours


@server.resource("shop://opening-hours")
def opening_hours() -> str:
    """When the shop is open."""
    return "Monday to Saturday, 9:00 to 18:00"


@server.prompt()
def plan_trip(days: str) -> str:
    """A starting message for planning a bike trip."""
    return f"Plan a bike trip of {days} days. Check which bikes are free and what they cost."


if __name__ == "__main__":
    server.run()                # stdio: the host starts this file and talks over stdin and stdout
```

- **`Annotated[int, Field(ge=1, le=24)]`** works as it did in `tooling.py`. The limits go in the schema, and the SDK
  checks them before your function runs.
- **The server has its own tool functions**, and doesn't reuse `SHOP_TOOLS`. What you offer to the outside world should be
  a choice, not whatever your app has inside.
- **`instructions`** tells the host what the server is for, and what it can't do.

Run it on its own (`python shop_server.py`) and nothing seems to happen. It's waiting for JSON on stdin. Press Ctrl+C.

## A client, and an adapter for your agent

```python
# mcp_tools.py: give our agent the tools of any MCP server.
import asyncio
import sys

from mcp import Client, StdioServerParameters

from agent import Agent, Tool
from llm import FakeLLM, ToolCall


async def load_tools(client: Client) -> list[Tool]:
    """Turn every tool the server lists into one of our Tool objects."""
    loop = asyncio.get_running_loop()

    def caller(name):
        def call(**arguments):                          # runs in the agent's thread
            result = asyncio.run_coroutine_threadsafe(client.call_tool(name, arguments), loop).result(timeout=30)
            text = "\n".join(part.text for part in result.content if part.type == "text")
            if result.is_error:
                raise RuntimeError(text)                # the agent reports it to the model
            return text
        return call

    listed = await client.list_tools()
    return [Tool(t.name, t.description or "", t.input_schema, caller(t.name)) for t in listed.tools]


async def run_with_server(server, llm, question: str, system: str = "Use the tools for facts."):
    async with Client(server) as client:
        agent = Agent(llm, await load_tools(client), system)
        return await asyncio.to_thread(agent.run, question)     # our loop is plain code, so give it a thread


if __name__ == "__main__":
    shop = StdioServerParameters(command=sys.executable, args=["shop_server.py"])
    script = FakeLLM([ToolCall("1", "find_bikes", {"type": "electric"}),
                      ToolCall("2", "get_price", {"type": "electric", "hours": 3}),
                      "B3 is free: 27 euros for 3 hours."])
    run = asyncio.run(run_with_server(shop, script, "An e-bike for 3 hours?"))
    for step in run.steps:
        print(step.number, step.tool, step.arguments, "->", step.result)
    print(run.answer)
```

```text
1 find_bikes {'type': 'electric'} -> "B3"
2 get_price {'type': 'electric', 'hours': 3} -> "27"
B3 is free: 27 euros for 3 hours.
```

The second half starts `shop_server.py` as a separate program and talks to it over stdio, as a desktop AI app would.

The unusual part is `caller`. Our agent loop is ordinary code that waits for each tool. The MCP client is async and belongs to
one **event loop**. So the agent runs in its own thread (`asyncio.to_thread`), and each tool call hands a coroutine back to the
event loop and waits for the result (`run_coroutine_threadsafe(...).result()`). The timeout means a silent server can't hang the agent.

An error result becomes a `RuntimeError`. The agent's `call_tool` catches it and gives the text to the model. `agent.py`
didn't change at all.

## Testing in memory

```python
# test_mcp.py: Client(server) connects in memory, so these tests need no process and no port.
import asyncio

from mcp import Client

from llm import FakeLLM, ToolCall
from mcp_tools import run_with_server
from shop_server import server


def with_client(work):
    async def main():
        async with Client(server) as client:
            return await work(client)
    return asyncio.run(main())


def test_the_server_lists_tools_with_schemas():
    tools = {t.name: t for t in with_client(lambda c: c.list_tools()).tools}
    assert set(tools) == {"find_bikes", "get_price"}
    assert tools["find_bikes"].input_schema["properties"]["type"]["enum"] == ["city", "electric"]


def test_calling_a_tool():
    result = with_client(lambda c: c.call_tool("get_price", {"type": "electric", "hours": 3}))
    assert result.structured_content == {"result": 27} and not result.is_error


def test_bad_arguments_come_back_as_an_error_result():
    result = with_client(lambda c: c.call_tool("get_price", {"type": "electric", "hours": 99}))
    assert result.is_error and "hours" in result.content[0].text


def test_reading_a_resource_and_a_prompt():
    page = with_client(lambda c: c.read_resource("shop://opening-hours"))
    assert "9:00" in page.contents[0].text
    prompt = with_client(lambda c: c.get_prompt("plan_trip", {"days": "3"}))
    assert "3 days" in prompt.messages[0].content.text


def test_our_agent_can_use_the_server():
    fake = FakeLLM([ToolCall("1", "get_price", {"type": "city", "hours": 99}),
                    ToolCall("2", "get_price", {"type": "city", "hours": 2}), "8 euros."])
    run = asyncio.run(run_with_server(server, fake, "2 hours?"))
    assert run.answer == "8 euros." and [s.is_error for s in run.steps] == [True, False]
```

`Client(server)` skips the process but uses the real protocol, so these tests check your schemas, your errors and your
results. You may see `Tool 'get_price' rejected arguments` on the screen. That's the server's log, written to stderr.

## Using it from other apps

Desktop apps and editors that support MCP usually take the command in a settings file. The file's name and place depend on the
app, so check its docs. The idea is always the same:

```json
{
  "mcpServers": {
    "bike-shop": { "command": "python", "args": ["C:/full/path/agent-lab/shop_server.py"] }
  }
}
```

Use full paths, and the Python from your virtual environment. Most "server failed to start" problems are one of those two.
(This lesson's checks didn't run a desktop app.)

For a remote server, `server.run("streamable-http")` serves `http://localhost:8000/mcp` by default. Before you put it on the
internet you need HTTPS, login and rate limits. Module F covers limits, secrets and deployment.

## Common mistakes

- Logging with `print`. In stdio it mixes your text into the protocol.
- Returning whole objects because it's easy. Return what the model needs.
- Trusting arguments because they passed the schema. The schema says `B9` is a string. It doesn't say B9 exists.
- Starting a new server process for every question. Keep the client open for the whole conversation.

## Interview questions

**1. How do you build an MCP server in Python?**
Create an `MCPServer`, decorate typed functions with docstrings as tools, add resources and prompts if you need them, and run it
over stdio or Streamable HTTP.

**2. How do you connect an existing agent to an MCP server?**
Open a client, list the tools, and wrap each one as a tool of your agent whose function calls `call_tool`. Pass error results
back to the model.

**3. How do you test a server?**
In memory with the SDK's client: check the list and schemas, good calls, bad arguments and errors. Then start it once over the
real transport to check the setup.

**4. What changes between a local and a remote server?**
The transport, and everything that comes with the network: HTTPS, login, per-user permissions, rate limits and monitoring. The
tool functions stay the same.

**5. Where does state go in a stateless protocol?**
In your database. If a job has several steps, return an id ("basket_17") and take it as an argument in the next call. Check that
it belongs to the signed-in user.

## Predict the output

```python
import asyncio

async def add(a, b):
    await asyncio.sleep(0.01)
    return a + b

def plain_code(loop):
    future = asyncio.run_coroutine_threadsafe(add(2, 3), loop)
    return future.result(timeout=1) * 10

async def main():
    loop = asyncio.get_running_loop()
    print(await asyncio.to_thread(plain_code, loop))
    print(await add(1, 1))

asyncio.run(main())
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
50
2
```

`plain_code` runs in another thread, gives `add(2, 3)` to the event loop and waits. The loop is free to run it because `main`
is awaiting the thread. Call `plain_code(loop)` directly in `main` and it fails with a timeout: the loop would be waiting for itself.
