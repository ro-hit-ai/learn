# Models in the cloud: AWS and Azure without the fog

## 5-minute revision card

**Key rules**

- It's the same kind of model behind another door. What changes: the **login, the place, the name of the model and the bill**.
- Companies choose the door that they already have a contract, rights and a bill for.
- Keep your own small interface (`complete`) and write one adapter per door. The app doesn't notice.
- "In the EU" is a setting and not a feeling. Look at **where** a request may be processed.
- New models and functions may arrive later there. Check the list for your region before you promise something.

**3 gotchas**

- On Azure, `model` is the name of **your deployment**, which you chose yourself.
- Model names on Bedrock have a prefix, such as `anthropic.`, and may have a region in front.
- "Global" is cheaper or faster, and may process a request on another continent.

**3 interview one-liners**

- *Why Bedrock or Azure and not the provider directly?* Existing contract, rights and logs in one place, a private network and a choice of region.
- *How hard is it to change?* One adapter and another run of the golden set. The second takes longer.
- *Is the data used for training?* I look it up in the current terms for this service, and don't answer from memory.

---

**Track:** AI Engineer · **Working as an AI engineer (optional)**.

> **No account needed.** This lesson and its exercises are free and run in your browser. Everything that would need a cloud account is marked "not run". Names and rules were checked in the official documentation in December 2026. They change often, so look them up again before you use them.

## Mental model

The **same coffee at three counters**. At the roaster's own shop, in the airport and in your company's canteen. The beans are the same. But in the canteen you pay with your staff card, the purchase shows up on your department's bill, and it's inside the building. In return, the new autumn blend arrives there three weeks later, and it's called "Coffee 4".

## The three doors

| | Provider directly | Amazon Bedrock | Microsoft Foundry (Azure) |
|---|---|---|---|
| Login | API key | AWS identity (role), or a key | Microsoft Entra identity, or a key |
| Model name | `claude-haiku-5-5`, `gpt-6-luna` | id with prefix, such as `anthropic.…` | the name of your deployment |
| Place | what the provider offers | region, or a group of regions, or global | region of the resource, and the type of deployment |
| Bill | separate | on the AWS bill | on the Azure bill |

Google Cloud has the same idea. If you've understood one, you'll find your way in the others with their documentation.

## What the code looks like

**Bedrock** has a common interface for many models, the *Converse API*:

```text
import boto3
client = boto3.client("bedrock-runtime", region_name="eu-central-1")
answer = client.converse(modelId="...", messages=[{"role": "user", "content": [{"text": "Hello"}]}],
                         system=[{"text": "Answer briefly."}], inferenceConfig={"maxTokens": 200})
print(answer["output"]["message"]["content"][0]["text"], answer["stopReason"], answer["usage"])
```

**Azure** understands the ordinary OpenAI client, with another address:

```text
from openai import OpenAI
client = OpenAI(base_url="https://YOUR-RESOURCE.openai.azure.com/openai/v1/", api_key=...)
answer = client.responses.create(model="your-deployment-name", input="Hello")
```

(Not run: both need an account. For real use, a login without a key is better. That's the next lesson.)

## Worked example: an adapter is translation

Your app speaks the language of `llm.py` from module C. The adapter translates there and back. Without a network it can be tested completely.

```python
def to_converse(messages, system=None, max_tokens=300):
    """Our neutral messages -> the body of a Bedrock Converse request."""
    body = {"messages": [{"role": m["role"], "content": [{"text": m["content"]}]} for m in messages],
            "inferenceConfig": {"maxTokens": max_tokens}}
    if system:
        body["system"] = [{"text": system}]
    return body


STOP = {"end_turn": "end", "stop_sequence": "end", "max_tokens": "max_tokens", "tool_use": "tool_use"}


def from_converse(answer):
    """The answer -> (text, reason, tokens in, tokens out). Unknown reasons are passed on and not hidden."""
    text = "".join(part.get("text", "") for part in answer["output"]["message"]["content"])
    reason = answer["stopReason"]
    return text, STOP.get(reason, reason), answer["usage"]["inputTokens"], answer["usage"]["outputTokens"]


print(to_converse([{"role": "user", "content": "Open today?"}], system="Be brief."))
recorded = {"output": {"message": {"role": "assistant", "content": [{"text": "Yes, "}, {"text": "until 18."}]}},
            "stopReason": "end_turn", "usage": {"inputTokens": 12, "outputTokens": 6, "totalTokens": 18}}
print(from_converse(recorded))
```

```text
{'messages': [{'role': 'user', 'content': [{'text': 'Open today?'}]}], 'inferenceConfig': {'maxTokens': 300}, 'system': [{'text': 'Be brief.'}]}
('Yes, until 18.', 'end', 12, 6)
```

- **`recorded`** has the form from the documentation. Later you replace it with a real answer that you've saved. Then the test shows when something changes.
- **An unknown reason isn't turned into "end".** Otherwise a blocked or cut answer would look like a normal one.

## Where is the request processed?

Three words that sound alike:

- **One region:** the request stays in, say, Frankfurt. Fewer models, and less reserve when it's busy.
- **A group of regions** (for example the EU): any region in this area may take over. On Bedrock that's called *geographic cross-Region inference*.
- **Global:** any region in the world. Often a better price or more capacity.

Which one is allowed is decided by data protection or a contract, and not by the developer. Your part: ask, set it, **write it down**, and check that nobody uses another name. For Claude on Bedrock, for example, the documentation names a surcharge of 10% for regional endpoints over global ones (December 2026). So the choice also has a price.

## Quotas

A new account often has low limits: requests and tokens per minute, for each model and region. An increase has to be requested and can take days. So do that **before** the launch. Your code for "too many requests" from module C is needed here just as much.

## How to choose

1. Is there already a cloud contract? Then begin there.
2. Is the model I need available, in the region I'm allowed to use?
3. Which functions do I need (caching, structured outputs, batches)? Are they there too?
4. Run the golden set through both doors: quality, time, price.

And if you're building alone: go directly to the provider. It's the simplest.

## Common mistakes

- Writing the calls of one cloud into 40 files.
- Taking the region from an example, `us-east-1`, with data that has to stay in the EU.
- Comparing prices for tokens only. Network, logs and the search service are on the bill too.
- "We're independent of the cloud." With a database, rights and logs there, you aren't. Only the model call is.

## Interview questions

**1. A bank wants to use your app. What changes?**
Probably the door: their cloud, their region, a login by role and not by key, a private network, logs in their system. My app gets a new adapter and a new run of the evaluation.

**2. The same model, but different results on the two doors. Why?**
Another version, other default settings, a filter in front, or simply chance. I compare the settings and run the test set several times.

**3. How do you deal with an outage in one region?**
With a group of regions, if the rules allow it. Otherwise a second door as a reserve that I've tested before, and an honest message for users.

**4. What does "deployment" mean on Azure?**
A model with a version, a limit and a type, made available under a name that we choose. The app uses this name. So the model behind it can change without any change in the code, which is practical and needs a new evaluation.

**5. Is the data safe there?**
That's not a yes or no. I look at: where it's processed, what's stored and for how long, who has access, and what the contract says. Then the person responsible decides.

## Predict the output

```python
allowed = {"eu"}
models = ["eu.vendor.big-1", "global.vendor.big-1", "vendor.big-1", "us.vendor.big-1"]
print([m for m in models if m.split(".")[0] in allowed])
print([m for m in models if "eu" in m])
print("vendor.neuro-2".startswith("eu"), "eu" in "vendor.neuro-2")
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
['eu.vendor.big-1']
['eu.vendor.big-1']
False True
```

Here both lists look the same, by luck. The last line shows the difference: `"eu" in name` also finds "n**eu**ro". For rules about places, compare the exact part of the name. And the one without a prefix isn't in the list: whether it's allowed depends on the region it's called in.
