# OAuth 2.0 and OpenID Connect

## 5-minute revision card

**Key rules**

- Use the authorisation code flow with PKCE.
- Register exact redirect URIs.
- Check state on return.
- Verify ID tokens completely.
- Prefer a maintained library.

**3 gotchas**

- An access token is not proof of who the user is.
- Open redirect URIs let codes be stolen.
- Matching accounts by unverified email enables takeover.

**3 interview one-liners**

- *OAuth vs OIDC?* Delegated access versus an identity layer on top.
- *PKCE protects?* A stolen authorisation code from being redeemed.
- *User identifier?* Issuer plus subject.

---

**Track:** Senior · **Level:** CORE. No external provider is contacted; the practice builds the client-side steps locally.

## Mental model

A **valet key**: the owner approves, the valet gets a limited key, and never sees the owner's own keys.

## Code flow with PKCE

```text
app: verifier (secret random), challenge = SHA256(verifier)
1 browser -> provider /authorize?challenge&state&redirect_uri&scope
2 user signs in and consents
3 provider -> redirect_uri?code&state
4 app checks state
5 app -> /token  code + verifier
6 provider checks SHA256(verifier) == challenge -> tokens
```

## Challenge

```js
const { createHash } = require('node:crypto');
console.log(createHash('sha256').update('abc').digest('base64url'));
// output:
//   ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0
```

## ID token checks

Signature against the provider keys, issuer, audience, expiry and nonce.

## Common mistakes

- - Implicit flow in new apps.
- - No state check.
- - Client secret in a browser app.
- - Treating decoded claims as verified.
- - Asking for more scopes than needed.

## Interview questions

**1. Who are the roles?**
Resource owner, client, authorisation server and resource server.

**2. What does PKCE do?**
Binds the code to the client that started the flow using a hashed secret.

**3. What is state for?**
To tie the response to the user's request and block cross-site forgery.

**4. What does OpenID Connect add?**
An ID token and standard identity claims and discovery.

**5. Access versus ID token?**
The access token calls APIs; the ID token tells the client who signed in.

## Predict the output

Write your answer down **before** scrolling to the end.

```js
const url = new URL('https://id.example/authorize');
url.searchParams.set('scope', 'openid profile');
url.searchParams.set('redirect_uri', 'https://app.example/cb?x=1&y=2');
console.log(url.searchParams.get('redirect_uri').endsWith('y=2'));
console.log(url.search.includes('scope=openid+profile'));
```

&nbsp;

&nbsp;

&nbsp;

## Predict the output: answer

```text
true
true
```

`URLSearchParams` encodes the nested query safely and writes spaces as `+`. Build URLs with it, not string concatenation.
