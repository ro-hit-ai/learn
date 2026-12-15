# Settings and secrets: environment variables, .env and pydantic-settings

## 5-minute revision card

**Key rules**

- Secrets (API keys, database passwords) never go in code or in Git. They come from the environment.
- `class Settings(BaseSettings)` reads each field from an environment variable of the same name (case-insensitive).
- `model_config = SettingsConfigDict(env_file=".env")` also reads a `.env` file. Real environment variables win over the file.
- `api_key: SecretStr` prints as `**********`; read the real value with `.get_secret_value()` only where you need it.
- Add `.env` to `.gitignore` **before** creating it. Commit `.env.example` with names and no values.

**3 gotchas**

- Creating `.env` first and `.gitignore` second: one `git add .` in between and the key is in history.
- A key that was ever pushed must be **revoked and replaced**, not just deleted from the file.
- Settings created at import time make tests hard. Create them in a function (cached) so tests can override.

**3 interview one-liners**

- *Why env vars for config?* The same code runs everywhere; each environment supplies its own values (the "twelve-factor" idea).
- *What is SecretStr for?* It stops secrets leaking into logs, error messages and tracebacks by accident.
- *What happens if a required setting is missing?* The app should refuse to start with a clear message, not fail later in the middle of a request.

---

**Track:** AI Engineer · **Python for APIs and data**.

## Mental model

Your code is a **recipe**; settings are the **ingredients for today**. The recipe says "a key for the LLM API" and
"the database address"; each kitchen (your laptop, CI, production) puts its own in the fridge. `.env` is the note
on your own fridge door. `.env.example` is the shopping list you share: names only, nothing valuable.

Pydantic-settings is a model whose fields fill themselves from the environment, with the same validation you
learned in the previous lesson.

## Coming from JavaScript

| Node | Python |
|---|---|
| `process.env.API_KEY` | `os.environ.get("API_KEY")` |
| `dotenv` package + `.env` | `pydantic-settings` (or `python-dotenv`) + `.env` |
| zod schema over `process.env` | a `BaseSettings` model |
| `.env` in `.gitignore` | the same |

## Plain os.environ

```python
import os

model = os.environ.get("LLM_MODEL", "small")        # optional, with a default
key = os.environ.get("LLM_API_KEY")                 # may be None
if key is None:
    print("No key set: using the fake client")
```

This is fine for one or two values. Once you have several, with types (ints, bools) and rules, use a settings model.

## pydantic-settings

```python
# settings.py
from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="APP_", extra="ignore")

    llm_provider: str = "fake"                       # APP_LLM_PROVIDER
    llm_model: str = "small"                         # APP_LLM_MODEL
    llm_api_key: SecretStr | None = None             # APP_LLM_API_KEY
    request_timeout: float = Field(30.0, gt=0)       # APP_REQUEST_TIMEOUT
    debug: bool = False                              # APP_DEBUG=true / 1 / yes


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

- `env_prefix="APP_"` keeps your variables grouped and avoids clashes with other tools.
- Values arrive as strings and are converted and validated: `APP_REQUEST_TIMEOUT=abc` fails at startup.
- `get_settings()` builds the object once. In tests you call `get_settings.cache_clear()` after changing the environment.

## Secrets that don't leak

```python
s = Settings(llm_api_key="sk-not-a-real-key")
print(s)                                  # ... llm_api_key=SecretStr('**********') ...
print(s.llm_api_key.get_secret_value())   # the real value: use it only to build the request header
```

Error tracebacks, `print(settings)` and logging all show stars. That matters more than it sounds: logs are often
shipped to other services and kept for months.

## .gitignore first, then .env

```text
# .gitignore
.env
.venv/
__pycache__/
```

```text
# .env.example (committed): copy to .env and fill in
APP_LLM_PROVIDER=fake
APP_LLM_MODEL=small
APP_LLM_API_KEY=
```

Check before every first commit of a project: `git status` must **not** list `.env`. And `git check-ignore -v .env`
tells you which rule ignores it.

If a key does get committed or pasted somewhere public: revoke it in the provider's dashboard immediately and
create a new one. Removing it from the file doesn't remove it from Git history or from anyone's copy.

## Worked example: fail fast for the real provider only

```python
from pydantic import model_validator

class AppSettings(Settings):
    @model_validator(mode="after")
    def key_when_real(self):
        if self.llm_provider != "fake" and self.llm_api_key is None:
            raise ValueError("APP_LLM_API_KEY is required when APP_LLM_PROVIDER isn't 'fake'")
        return self

print(AppSettings(llm_provider="fake").llm_provider)        # fine without a key
try:
    AppSettings(llm_provider="openai-compatible", _env_file=None)
except ValueError as e:
    print("startup error:", str(e).splitlines()[0])
```

The program refuses to start in a broken configuration and says exactly which variable to set. The fake provider
needs no key, which is how every lab in this course runs by default. (`_env_file=None` skips the `.env` file,
handy in tests.)

## Common mistakes

- Hard-coding a key "just to test", then committing it.
- Printing settings or request headers in debug logs.
- Reading `os.environ` all over the codebase instead of in one settings module.
- Different variable names in `.env.example` and in code.
- Sharing `.env` files through chat. Each person creates their own key.

## Interview questions

**1. How do you manage secrets in a Python service?**
Read them from the environment (or a secret manager) through one validated settings object, mark them as `SecretStr`, keep `.env` out of Git, and commit only an example file.

**2. What's the order of precedence in pydantic-settings?**
Values passed to the constructor, then environment variables, then the `.env` file, then the field defaults.

**3. What do you do if an API key leaks?**
Revoke it at the provider, issue a new one, update every environment, and check usage logs for misuse. Cleaning Git history is secondary.

**4. Why validate settings at startup?**
A typo or missing value then fails immediately with a clear message, instead of failing later on the first request that needs it.

**5. How do you test code that depends on settings?**
Build settings explicitly in tests (`Settings(...)`, `_env_file=None`), or set variables with pytest's `monkeypatch.setenv` and clear the cached getter.

## Predict the output

```python
from pydantic import SecretStr

key = SecretStr("sk-12345")
print(key)
print(len(key.get_secret_value()))
print({"key": key})
print(key == SecretStr("sk-12345"))
```

&nbsp;

&nbsp;

## Predict the output: answer

```text
**********
8
{'key': SecretStr('**********')}
True
```

Printing shows stars whether the secret is alone or inside a container. The real value is only available through
`get_secret_value()`. Two `SecretStr`s with the same value compare equal.
