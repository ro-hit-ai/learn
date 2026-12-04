# OpenAPI

## 5-minute revision card

**Key rules**

- One source of truth for the contract.
- Describe errors as carefully as successes.
- Reuse schemas through components.
- Test the implementation against the document.
- Review contract changes like code.

**3 gotchas**

- Hand-written docs drift from the code.
- Optional and nullable are different.
- Undocumented fields become accidental promises.

**3 interview one-liners**

- *What is OpenAPI?* A machine readable description of an HTTP API.
- *$ref?* A pointer to a reusable definition.
- *Contract test?* Checks real responses against the document.

---

**Track:** Senior · **Level:** CORE.

## Mental model

A **restaurant menu that the kitchen is held to**: diners order from it and inspectors check dishes against it.

## Shape

```text
openapi, info
paths -> /notes/{id} -> get -> parameters, responses -> 200 -> schema
components -> schemas -> Note
```

## A fragment

```yaml
paths:
  /notes/{id}:
    get:
      parameters:
        - { name: id, in: path, required: true, schema: { type: string } }
      responses:
        '200':
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Note' }
```

## Resolving a reference

```js
const doc = { components: { schemas: { Note: { type: 'object' } } } };
const resolve = (ref) => ref.slice(2).split('/').reduce((o, k) => o[k], doc);
console.log(resolve('#/components/schemas/Note').type);   // -> object
```

## Code-first or design-first

Generate the document from schemas, or write it first and generate stubs; either way verify in CI.

## Common mistakes

- - Docs updated by memory.
- - Only the happy response.
- - No examples.
- - Inconsistent error shapes.
- - Breaking changes unnoticed.

## Interview questions

**1. Why OpenAPI?**
Shared contract for documentation, validation, mocks, clients and breaking-change checks.

**2. Design-first benefits?**
Teams agree and build in parallel before implementation.

**3. How keep it accurate?**
Generate from code or run contract tests in CI.

**4. How describe errors?**
A reusable error schema referenced by each failing status.

**5. What is a breaking change in a schema?**
Removing response fields, adding required request fields or narrowing types.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const type = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
console.log(type([]), type(null), type({}), typeof null);
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
array null object object
```

JSON Schema types differ from `typeof`; validators must distinguish arrays and null.
