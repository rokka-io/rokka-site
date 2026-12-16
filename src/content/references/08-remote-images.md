---
title: Remote Images
slug: remote-images
description: Let rokka fetch and render images on demand from your own server or any allowed URL, without uploading them first.
---

To upload an image from a URL once, through the API, see [Create a source image with a remote URL](source-images.html#create-a-source-image-with-a-remote-url) instead.

## Loading images from a remote URL

Instead of uploading images to rokka via the API, you can also let them be fetched "on demand" by rokka. There's two different ways to do it, either with a common `remote_basepath` or with the more open option `remote_fullurl_allow` (which then can be restricted again with `remote_fullurl_whitelist`). Both can be defined per stack or globally per org. 

rokka only fetches from the default ports (80 for `http`, 443 for `https`) and rejects URLs with a user name or password in them (`https://user:password@example.com/…`), also when a URL redirects there. This applies to `remote_basepath` too.

If you include a rokka image from your own organisation, that's always allowed, eg. `https://mycompany.rokka.io/dynamic/-https://mycompany.rokka.io/dynamic/abcdef.jpg-.jpg`. Depending on your CMS or system and how you store the image URLs to rokka, this can make your life easier in writing the correct templates.
 
### Using remote_fullurl_allow

With the `remote_fullurl_allow` you basically open up your rokka configuration to include any publicly available image. So be careful. But you can restrict the allowed images with `remote_fullurl_whitelist`, which takes an array of allowed hosts:

- A host name like `example.com` allows that host and all its subdomains, e.g. `images.example.com`, but not `example.com.attacker.net`.
- With a leading dot, `.example.com` allows only the subdomains, not `example.com` itself.
- Any other entry is a regular expression, e.g. `^images\.example\.(com|net)$`, written in JSON as `"^images\\.example\\.(com|net)$"`. It has to match up to the end of the host name, starting at its beginning or right after a dot.

Before 23 October 2026, every entry was a regular expression that could match anywhere in the host name, so `example.com` also allowed `example.com.attacker.net`.

You can configure that option globally on the organisation with the following call (which would allow images from rokka.io and its subdomains to be loaded):

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/organizations/mycompany/options' \
 -d '{
        "remote_fullurl_allow": true,
        "remote_fullurl_whitelist": ["rokka.io"]
     }'
```
You can also set `remote_fullurl_allow` on individual stacks, if you want to have different ones for example.

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/stacks/mycompany/teststack' -d '{
    "operations":
    [
        {
            "name": "resize",
            "options": {
                "width": 200,
            }
        }
    ],
    "options": {
       "remote_fullurl_allow": true,
       "remote_fullurl_whitelist": [".rokka.io"]
    }
}'
```
 
### Using remote_basepath
 
You define the first part of the URL (the `remote_basepath`) in your configuration. Then you give the second part of the path to your image in the rokka URL surrounded with `-` and rokka will automatically fetch that image, insert it into the rokka system and delivers it. It does this only the first time that image is accessed, for later requests it will deliver the image directly from rokka and not hit your backend again.

You can configure that option globally on the organisation with the following call:

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/organizations/mycompany/options' -d '{"remote_basepath": $REMOTE_BASEPATH"}'
```

$REMOTE_BASEPATH can then be for example something like 'https://blog.liip.ch/content/uploads/', basically the place where your images live. A S3 bucket is also an option, but the images have to be publicly available.

You can also set `remote_basepath` on individual stacks, if you want to have different ones for example.

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/stacks/mycompany/teststack' -d '{
    "operations":
    [
        {
            "name": "resize",
            "options": {
                "width": 200,
            }
        }
    ],
    "options": {
        "remote_basepath": $REMOTE_BASEPATH
    }
}'
```

### Rendering a remote image

To render now a remote image, you surround your remote URL with `-` and add that to the rokka URL instead of the rokka-hash and you're done. 

If you use `remote_basepath`, you just add the part after `remote_basepath` of your remote URL, with `remote_fullurl_allow` you add the full URL. 

```
https://{organization}.rokka.io/{stack-name}/{options}/-{remote_image_path}-.{format}

```

All the usual possibilities - like SEO additions, stack options, dynamic stacks, etc. - work like when you would upload the image directly to rokka, eg:

Concerete example with `remote_basepath`:
```
https://mycompany.rokka.io/somestack/-2017/06/Relax_sabbatical.jpg-/some-seo-string.jpg
```
Concerete example with `remote_fullurl_allow`:
```
https://mycompany.rokka.io/somestack/-https://blog.liip.ch/content/uploads/2017/06/Relax_sabbatical.jpg-/some-seo-string.jpg
```

The remote URL (with `remote_basepath`, the base path plus your path) can be at most 500 characters long, and so can every URL your server redirects to. A longer one answers `404` "No image found." and isn't loaded.

Please be aware, that rokka only downloads your image once and never checks again, if it changed. If you change your image, you should therefore also change the filename.

Also be aware, that if you uploaded that same image already via the API and then via this way, then it will have two different hashes. The binary itself is only stored once, 'though. If you delete one of those hashes via the API, the other will still be in rokka.
