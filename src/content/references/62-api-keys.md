---
title: API Keys
slug: api-keys
description: How to add, list, restrict, delete and rotate the Api Keys of a rokka user, including MFA, IP whitelists, expiry and trusted keys.
---

Every rokka [user](users-and-memberships.html) authenticates with an Api Key, and can have up to 5 of them. See the [Authentication guide](../guides/authentication.html) for how a key is sent with a request.

## Rotate your Api Key

A common usecase is to rotate/change your Api key from time to time (or if your key leaked somehow).

There are two ways to rotate an Api key. Either directly on the User or you create a new User and add it to an organization via a membership.

### Via Dashboard

The easiest way to manage your Api Keys is via the Dashboard at [https://rokka.io/dashboard/#/apikeys](https://rokka.io/dashboard/#/apikeys).

## Adding, listing and deleting Api Keys of a user

In general, if a user has `read`, `upload` or `sourceimages:read` rights somewhere, all this methods won't work.
We assume, that such a user is used for public use and people could otherwise just change your key, if they 
know the Api Key. If you want to change an Api Key of such a user, you should use [the 2nd method](#creating-a-new-user-to-get-a-new-api-key) with creating
a new user and associating it to an organization.

The exception to that rule is a key explicitly flagged as [`trusted`](#trusted-api-keys): such a key is declared
never to be given to end users and may manage the keys of its user, even if that user has a read-only role. That's
what makes it possible to rotate the published key of such a user, see
[Rotating the Api Key of a read-only user](#rotating-the-api-key-of-a-read-only-user).

### Adding an Api Key to a user

You can have up to 5 Api Keys per user. To add a new one, you POST to the `/user/apikeys` endpoint. It can have an
optional comment (a string of at most 1000 characters), too. [Try it out](https://api.rokka.io/doc/#/admin/createUserApiKey)

```bash
curl -X POST "https://api.rokka.io/user/apikeys" -H "Content-Type: application/json"  -d '{ 
    "comment": "some comment"
    }'
```

PHP:
```php
$client = \Rokka\Client\Factory::getUserClient('awesomecompany', 'apiKey');
$userApiKey = $client->addUserApiKey('some comment');
echo $userApiKey->getApiKey();
```  

JavaScript:
```javascript
const userApiKey = (await rokka.user.addApiKey('foo')).body
console.log(userApiKey.api_key);
```  

You'll get back an object, which contains the new Api Key. Store that somewhere safe, you or us can't get it later.

### Listing Api Keys of a user

You can get all Api Keys (except the actual key, of course, just the info about it) with either
```bash
curl -X GET "https://api.rokka.io/user" -H "Content-Type: application/json"  
```
or 
```bash
curl -X GET "https://api.rokka.io/user/apikeys" -H "Content-Type: application/json" 
```
 [Try it out.](https://api.rokka.io/doc/#/admin/listUserApiKeys)

### Changing the comment of an Api Key

Change the comment of an existing Api Key with a PATCH request on `/user/apikeys/$ApiKeyId`. It takes the same
string of at most 1000 characters as on [adding a key](#adding-an-api-key-to-a-user), `null` removes it. You can
change it together with the other properties of the key, e.g. its [restrictions](#restricting-an-api-key-ip-whitelist-%2F-expiry).
[Try it out.](https://api.rokka.io/doc/#/admin/patchUserApiKey)

```bash
curl -X PATCH "https://api.rokka.io/user/apikeys/$ApiKeyId" -H "Content-Type: application/json" -d '{
    "comment": "used in Production"
    }'
```

### Deleting an Api Key of a user

You can delete an existing Api Key with a delete request on `/user/apikeys/$ApiKeyId`. You can't delete the
currently used key.  [Try it out.](https://api.rokka.io/doc/#/admin/deleteUserApiKey)


```bash
curl -X DELETE "https://api.rokka.io/user/apikeys/$ApiKeyId" -H "Content-Type: application/json"  
```

PHP:
```php
$client = \Rokka\Client\Factory::getUserClient('awesomecompany', 'apiKey');
$userApiKey = $client->deleteUserApiKey($id);
``` 
JavaScript:

```javascript
rokka.user.deleteApiKey(id)
```


### Requiring MFA (TOTP) for an Api Key

You can protect an Api Key with a second factor: such a key can only be exchanged for a JWT token together with
a valid TOTP code, direct usage is refused. Set (or unset) the flag with a PATCH request.
[Try it out.](https://api.rokka.io/doc/#/admin/patchUserApiKey)

```bash
curl -X PATCH "https://api.rokka.io/user/apikeys/$ApiKeyId" -H "Content-Type: application/json" -d '{
    "requires_mfa": true
    }'
```

You can also pass `requires_mfa` when [adding a key](#adding-an-api-key-to-a-user). See the
[MFA section in the authentication guide](../guides/authentication.html#multi-factor-authentication-mfa-for-api-keys)
for the TOTP setup and the whole flow.

### Restricting an Api Key (IP whitelist / expiry)

An Api Key can be restricted to a list of IPs / IPv4 network ranges (`allowed_ips`) and/or given an
expiration date (`expires`). A request made with a key from a non-whitelisted IP is refused with
`401` and `"error": "ip_not_allowed"`, a request with an expired key with `401` and
`"error": "key_expired"`. You can set both when [adding a key](#adding-an-api-key-to-a-user) or change
them later with a PATCH request. [Try it out.](https://api.rokka.io/doc/#/admin/patchUserApiKey)

```bash
curl -X PATCH "https://api.rokka.io/user/apikeys/$ApiKeyId" -H "Content-Type: application/json" -d '{
    "allowed_ips": ["192.168.0.5", "10.0.0.0/24"],
    "expires": "2027-01-01T00:00:00+00:00"
    }'
```

- These restrictions apply to the key itself **and** to every JWT token minted from it: changing them
  takes effect immediately, also for tokens issued earlier. A token minted from a key with an `expires`
  date never outlives the key.
- At most 10 entries in `allowed_ips`, covering at most 10'000 addresses in total. IPv6 works for exact
  matches, network ranges (CIDR) are IPv4 only. Unlike the token `ips` parameter, `request_ip` is not
  accepted here.
- Clear the whitelist by PATCHing `allowed_ips` to `null` or `[]`, clear the expiry with `expires: null`.
  The legacy (pre-2021) key can't carry these restrictions.

> **Careful:** PATCHing the key you are *currently authenticating with* so that it excludes your own IP
> (or gives it a past `expires`) would immediately lock that key — and its tokens — out. Such a change is
> refused with `400` by default. Either include your current IP in `allowed_ips`, make the change from an
> allowed IP, or use another key. If you really mean to (e.g. you are configuring a key for a server that
> runs elsewhere), append `?force=true` to the PATCH URL to override the guard. Restricting a *different*
> key than the one making the request is never blocked.

### Trusted Api Keys

A user with a `read`, `upload` or `sourceimages:read` role is treated as a public user, and all the endpoints
above (plus `GET /user`, `GET /user/memberships` and the MFA endpoints) answer `403` for it. Such a key usually
ends up in a frontend, and whoever has it should not be able to change the keys of that user. The downside is
that such a user can't rotate its own keys either.

Flagging an Api Key as `trusted` is your declaration that *this particular key* is never handed to end users —
no frontend JavaScript, no mobile app; a key that stays on your server, in your deployment or in your CI. Such a
key is exempt from that guard and can manage the Api Keys of its user, even when the user has a read-only role.
[Try it out.](https://api.rokka.io/doc/#/admin/patchUserApiKey)

```bash
curl -X PATCH "https://api.rokka.io/user/apikeys/$ApiKeyId" -H "Content-Type: application/json" -d '{
    "trusted": true
    }'
```

You can also pass `trusted` when [adding a key](#adding-an-api-key-to-a-user), or set it on the initial key of a
new user when [creating it together with a membership](users-and-memberships.html#configuring-the-initial-api-key-of-the-new-user).

- The flag is **per key**, and the key that authenticates the request is what counts. The published sibling key
  of the same user stays locked down exactly as before. A JWT token is checked against the key it was minted
  from, so a token from a trusted key can do the same — and stops being able to, as soon as you clear the flag
  on that key.
- It grants **no organization permissions** whatsoever. The membership roles are untouched: a `read` user with a
  trusted key can still only read images, it just may also manage its own keys, its MFA setup and see its own
  user object and memberships.
- It is independent of [`requires_mfa`](#requiring-mfa-totp-for-an-api-key),
  [`allowed_ips` and `expires`](#restricting-an-api-key-ip-whitelist-%2F-expiry) — a trusted key can carry all of
  them, and they are enforced on it exactly the same way. Restricting a trusted key to the IP of your server is
  a good idea.
- The default is `false`, so nothing changes for keys that were created before. The legacy (pre-2021, 32
  character) key can't be flagged — create a new key instead.
- If rokka marked the whole *user* as read-only, a trusted key doesn't change anything — that flag always wins.

> **Careful:** clearing `trusted` again on the key you are *currently authenticating with* is refused with `400`
> if that would immediately lock it out of key management — that is, if the user is read-only without the flag
> and has no other usable trusted key left. Use another key, or append `?force=true` to the PATCH URL if you
> really mean it. Clearing it on a *different* key is never blocked.

### Getting currently used Api Key Info

If you don't remember, which Api Key ID the currently used Api Key has, you can do the following request.
[Try it out.](https://api.rokka.io/doc/#/admin/getUserApiKeyCurrent)

```bash
curl -X GET "https://api.rokka.io/user/apikeys/current" -H "Content-Type: application/json"  
```

PHP:
```php
$client = \Rokka\Client\Factory::getUserClient('awesomecompany', 'apiKey');
echo $client->getCurrentUserApiKey()->getId();
``` 
JavaScript:
```javascript
console.log((await rokka.user.getCurrentApiKey()).body)
```

### Deleting all Api Keys (except the currently used one)

If you want to delete all Api Keys, except the currently used one, you can use the following code. 
Since you can't delete the currently used Api Key, we have to check for that and not try to delete that one.

Bash:
```bash
CURRENT=$(curl -s -H 'Api-Key: apiKey' 'https://api.rokka.io/user/apikeys/current' | jq -r .id)
for ID in $(curl -s -H 'Api-Key: apiKey' 'https://api.rokka.io/user/apikeys' | jq -r '.[].id'); do
    if [ "$ID" != "$CURRENT" ]; then
        echo "Delete $ID"
        curl -X DELETE -H 'Api-Key: apiKey' "https://api.rokka.io/user/apikeys/$ID"
    fi
done
```

PHP:
```php
$client = \Rokka\Client\Factory::getUserClient('awesomecompany', 'apiKey');
$user = $client->getCurrentUser();
$current = $client->getCurrentUserApiKey()->getId();

foreach ($user->getApiKeys() as $apiKey) {
    $id = $apiKey->getId();
    if ($current->getId() !== $id) {
        echo("Delete $id\n");
        $userClient->deleteUserApiKey($apiKey->getId());
    }
}

```

JavaScript:
```javascript
const currentKey = (await rokka.user.getCurrentApiKey()).body
const apiKeys = (await rokka.user.listApiKeys()).body
for (let key of apiKeys) {
    if (key.id !== currentKey.id) {
        console.log(`Delete ${key.id}`)
        await rokka.user.deleteApiKey(key.id)
    }
}

```


## Creating a new user to get a new Api Key

The other option to get a new Api Key is to create a new user and add it to an organization. You can do this in one call. 

You [create a new user with a membership association](./users-and-memberships.html#create-a-new-user-object-and-automatically-assign-it-to-an-organisation) to the current organization with the same permissions as the one with old key.

```bash
curl -X POST "https://api.rokka.io/organizations/awesomecompany/memberships" -H "Content-Type: application/json"  -d '{ 
    "roles": [ "write" ]
    }'
```

Then copy the `api_key` returned here and change all your keys with it in your applications. When done and deployed, you can [remove the old user from this organization](./users-and-memberships.html#remove-a-user-from-an-organization) with its user_id.

```bash
curl  -X DELETE 'https://api.rokka.io/organizations/awesomecompany/memberships/c8791715-a873-475e-96b2-5ffd488112e7'
```

You can [get the user_id](./users-and-memberships.html#get-the-current-user_id) with the following command, in case you don't have it at hand anymore (while using the old Api-Key for authorization):

```bash
curl -X GET 'https://api.rokka.io/user' -H "Content-Type: application/json" 
``` 

## Rotating the Api Key of a read-only user

Neither of the two methods above works for a user that has a `read`, `upload` or `sourceimages:read` role: its
key management endpoints answer `403`, as [explained above](#adding%2C-listing-and-deleting-api-keys-of-a-user).
Which is unfortunate, since a key published in a frontend is exactly the kind of key you want to rotate
regularly. The way to do that is to give such a user **two keys**: a [trusted](#trusted-api-keys) one that never
leaves your server and is only used to manage keys, and the key you actually publish.

1) Create the user with a trusted initial key:

```bash
curl -X POST "https://api.rokka.io/organizations/awesomecompany/memberships" -H "Content-Type: application/json"  -d '{
    "roles": [ "read" ],
    "api_key": { "trusted": true, "comment": "key management, server side only" }
    }'
```

Keep the `api_key` returned here somewhere safe on your server. It is the only key of that user that can manage
keys, and — like every Api Key — it can't be recovered later.

2) Create the key you actually publish, with the trusted key:

```bash
curl -X POST "https://api.rokka.io/user/apikeys" -H 'Api-Key: theTrustedKey' -H "Content-Type: application/json"  -d '{
    "comment": "public frontend key"
    }'
```

3) Roll that key out to your application. Once it's deployed everywhere, delete the previous published key,
again with the trusted key (if you don't have its id at hand, [list the keys](#listing-api-keys-of-a-user) with
`GET /user/apikeys` first):

```bash
curl -X DELETE "https://api.rokka.io/user/apikeys/$oldKeyId" -H 'Api-Key: theTrustedKey'
```

Repeat steps 2 and 3 whenever you want to rotate — no new user, no membership changes, and the trusted key stays
the same. Keep in mind that a user can have at most 5 Api Keys, so don't leave old ones around.

A few notes:

- An *existing* read-only user can't be upgraded this way. It can't flag any of its own keys (that's the `403`
  again), and nobody else can manage another user's keys. Either create a new user as above and move your
  applications over to it, or ask rokka support to add a trusted key to the existing user.
- If you want the trusted key to also require [MFA](#requiring-mfa-totp-for-an-api-key), pass
  `"requires_mfa": true` next to `"trusted": true` in step 1. `requires_mfa` alone is refused with `400` for a
  read-only membership: a fresh user has no TOTP setup yet, and without the trusted flag the key couldn't even
  reach the endpoints to do that setup.
- The published key from step 2 is a normal read-only key. It can't manage anything, and it never sees the
  trusted key.
