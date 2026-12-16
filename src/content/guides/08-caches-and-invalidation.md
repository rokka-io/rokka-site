---
title: Render caches and invalidation
slug: render-caches-and-invalidation
description: In depth info about rokka's render caches
---

## General info about rokka's render caches

rokka assumes that a picture rendered and delivered via a unique URL never changes and be cached for a long time. That's one of the reasons, why we use unique hashes for an image and its output-changing metadata (like subject areas). This has some implications you should be aware of.

With this assumption that the output for a unique URL never changes, we send very long expiry times in the HTTP headers (immutable, resp. one year), so that end-users (eg. browsers) can keep them in their local cache. It also tells the content delivery network (CDN) the same for the best end user experience and keep those images close to the end user in the CDN edge caches and never hits the backend again.

## Updating stacks

As rokka assumes that a unique URL always delivers the same image, it also assumes that a stack, once defined with a specific name, does not change significantly and suddenly delivers a totally different style of pictures. If you do that, images already rendered with that stack will not change in the CDN edge caches nor in browsers that already requested those images (we do have some control over edge caches, but the browsers also cache the images and never request it again).

If you need to change a stack that has already been used in production, we highly recommend to create a new stack with a different name. This will change the render URL, and therefore guarantee that the effects of the new stack rules are seen by all clients.

However, you can get a fresh render of an image with appending the "filename" part with a `v` and some numbers. If you already fetched an image with eg. `https://rokka.rokka.io/plain/68e13ab4522ccd1084e21b721c2b626f5c2634ef.jpg` and then update that stack, you can get a fresh copy from the backend with `https://rokka.rokka.io/plain/68e13ab4522ccd1084e21b721c2b626f5c2634ef/v1.jpg` or also with `https://rokka.rokka.io/plain/68e13ab4522ccd1084e21b721c2b626f5c2634ef/some_name-v1.jpg`. As long as the number after the `v` is different, it gets a new render from the backend. But it needs to be at the very end of the filename. This can help when you overwrite a stack and want to test the new output. Or you wanna make sure all your clients get a fresh copy.

Nevertheless, there are situations where overwriting a stack with the same name may be useful. Basically, if you are fine when already delivered images stay the same and only newly generated get the new options/operations (eg. for changing the quality). Or you want to base an existing stack on a base stack to reorganize your stack with less repetition.

While we can delete the CDN caches, there's no way to delete a browser cache without a new URL (or appending versioned query parameters, for example).

For paying customers there's a rate limited [API endpoint](https://api.rokka.io/doc/#/stacks/deleteStackCache) to invalidate the CDN caches for a stack. See [the Stacks chapter](../references/stacks.html#invalidating-the-cdn-cache-for-a-stack) for more details. If it doesn't work for you, get in contact with us.

The CDN invalidation happens **asynchronously**. A `200` response (with `"status": "ok"` in the body) means the paths were accepted for invalidation, not that the CDN cache is already cleared. It usually completes within a few seconds.

The CDN only works on 15 wildcard paths of an organization at a time, and needs about half a minute for them. Stacks, aliases and source images share that. While it's busy with 15 paths of your organization, the cache endpoints answer `429` with a `Retry-After` header, the number of seconds to wait. Should the CDN refuse anyway, they answer `503`, also with `Retry-After`.


## Deleting images and stacks

If you delete a source image (or a stack) on the backend via the API, images already rendered with it will still remain in the CDN caches, until they expire. So people still can access the rendered output of it. This usually is not a problem, but may be if you for example have to delete an image for copyright or privacy reasons.  

For paying customers there are two API endpoints to delete the renders of such images from all caches, see the API docs of [deleteSourceImageCache](https://api.rokka.io/doc/#/sourceimages/deleteSourceImageCache) for one image and [deleteMultipleSourceImageCaches](https://api.rokka.io/doc/#/sourceimages/deleteMultipleSourceImageCaches) for up to 100.

They invalidate one CDN path per stack and options the image was rendered with (`/mystack/resize-width-200/c412d8…*`), usually 1 to 6 per image, but one per size if you render many sizes with dynamic stacks. The limit counts these paths: an organization can invalidate 300 of them per hour, at most 15 at a time (see above). `X-RateLimit-Limit` and `X-RateLimit-Remaining` count paths too. If you need more, talk to us.

We're moving organizations to CDN cache tags, one by one. After the switch, an image is invalidated with one cache tag per hash it was rendered with, `#h:` and the full or the short hash, usually 1 or 2 per image, instead of one path per stack and options. A cache tag reaches every render of the image, including the ones through an [alias](../references/source-images-aliases.html). It counts as one path for the hourly limit, but not toward the 15 at a time. `items` and `attempted_paths` list cache tags like paths. Images uploaded before the switch get their paths as well for a year, since the CDN may still hold renders of them from before.

### Several images

Send the hashes as a JSON array:

```bash
curl -X POST -H 'Content-Type: application/json' -H 'Api-Key: …' \
  https://api.rokka.io/sourceimages/myorg/cache/delete \
  -d '["c412d8…", "9f13a2…", "0b7e55…"]'
```

rokka takes the images in order, as many as fit into one invalidation, and answers with what it did and what's left:

```js
{
    "items": [ "/mystack/resize-width-200/c412d8…*", "/mystack/c412d8…*", "/other/9f13a2…*" ],
    "done": [ "c412d8…", "9f13a2…" ],
    "pending": [ "0b7e55…" ],
    "invalid": []
}
```

Wait the seconds in the `Retry-After` header and send `pending` again, until it's empty. `Retry-After` says when the next image fits, so expect several short rounds: 20 images take a few minutes. `invalid` lists entries that aren't a hash. If nothing could be done in a call, the answer is a `429`, again with `pending` and `Retry-After`. An image whose caches were deleted already, and that wasn't rendered since, has nothing left to invalidate and doesn't count against the limit.

### One image

An image rendered with more than 15 stacks and options doesn't fit into one invalidation. The response then has `"truncated": true`: call the endpoint again after the `Retry-After` seconds for the rest, until you don't get `truncated` anymore.

```js
{
    "items": [ ... ],
    "truncated": true,
    "message": "This image has more CDN paths than fit into one invalidation. Call this endpoint again after the Retry-After seconds for the rest."
}
```

If the CDN refuses the invalidation, both endpoints answer with a `503` and `Retry-After`, and list the paths in `attempted_paths`. Calling again later with the same hashes sends them again. They also answer `503` with `Retry-After`, and the status `render cache deletion failed`, if rokka couldn't delete one of its own cached renders: then nothing was invalidated, since the CDN would only get that render again. Call again the same way.

```js
{
    "status": "cloudfront invalidation failed",
    "message": "CloudFront invalidation failed: too many invalidations in progress.",
    "attempted_paths": [ "/mystack/c412d8*", "..." ]
}
```

As a sidenote, you're not charged for storage used in the CDN caches, just for the storage on your source images. So if you delete a source image via the API, you won't be charged anymore for that storage .