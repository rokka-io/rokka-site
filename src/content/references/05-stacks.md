---
title: Stacks
slug: stacks
description: All about the basic concept of stacks in rokka, how to create and delete them and all the options you have with them
moved_to: [stack-expressions, output-formats-and-optimizations, remote-images]
---

## The stack object

| Attribute | Description |
| --------- | ----------- |
| organization | Name of the organization that the stack belongs to |
| name | Name of the stack |
| description | Optional description of a stack. For documentation purposes |
| created | When this stack was created |
| stackOperations | List of operations for this stack |
| options | Optional options that influence the entire stack |

## Create a stack

You can create a stack by providing an organization, the name and operations to apply on the stack.
In the following example, the stack applies a resize of 200 x 200 and rotates it by 45 degrees. It's created in the testorganization and given the name teststack.

The _options_ parameter is optional. You can use the following options in there.

| Attribute | Default | Minimum | Maximum | Description                                                                                                                                                                                                                                                                       |
| --------- | ------- | ------- | ------- |-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| basestack | - | - | - | Name of existing stack that will be executed before this stack. See the [Basestacks chapter](#basestacks) below.                                                                                                                                                                  |
| optim.quality | 5 | 0 | 10 | General image quality setting. If `jpeg.quality` resp. `webp.quality` is not set explicitly, rokka tries to find the best possible compression automatically.  See the [optimizations chapter](output-formats-and-optimizations.html#additional-image-optimizations).                                           
| jpg.quality | 80 | 1 | 100 | Jpg quality setting, lower number means smaller file size and worse lossy quality. For high-DPR (`dpr > 1.5`) renders the default is lowered by 10, see the [DPR chapter](output-formats-and-optimizations.html#device-pixel-ratio-dpr).                                                                          |
| webp.quality | 80 | 1 | 100 | WebP quality setting, lower number means smaller file size and worse lossy quality. Choose a setting of 100 for lossless quality. For high-DPR (`dpr > 1.5`) renders the default is lowered by 10, see the [DPR chapter](output-formats-and-optimizations.html#device-pixel-ratio-dpr).                          |
| heif.quality | 40 | 1 | 100 | Heif/Heic quality setting, lower number means smaller file size and worse lossy quality.                                                                                                                                                                                          |
| avif.quality | 45 | 1 | 100 | AVIF quality setting, lower number means smaller file size and worse lossy quality.                                                                                                                                                                                               |
| jxl.quality | 70 | 1 | 100 | JPEG XL quality setting, lower number means smaller file size and worse lossy quality.                                                                                                                                                                                            |
| gif.quality | 70 | 1 | 100 | Gif quality setting in the [optimization phase](output-formats-and-optimizations.html#additional-image-optimizations). Choose a setting of 100 for lossless quality. Lower values also means lower file size. See the [rendering animated GIFs chapter](./render.html#rendering-animated-gifs).                        |
| jp2.quality | 40 | 1 | 100 | JPEG 2000 quality setting, lower number means smaller file size and worse lossy quality.                                                                                                                                                                                          |
| av1.quality | 70 | 1 | 100 | AV1 video quality setting, lower number means smaller file size and worse lossy quality. See the [video chapter](videos.html).                                                                                                                                                    |
| webm.quality | 50 | 1 | 100 | WebM video quality setting, lower number means smaller file size and worse lossy quality. See the [video chapter](videos.html).                                                                                                                                                   |
| mp4.quality | 50 | 1 | 100 | MP4 video quality setting, lower number means smaller file size and worse lossy quality. See the [video chapter](videos.html).                                                                                                                                                    |
| pngquant.quality | 98 | 10 | 100 | We lossy compress (PNG and lossless WebP) images by default to make them much smaller (and hardly noticable). You can try some quality setting with this option. If set to 100, we don't apply any lossy compression.                                                             |
| png.compression_level | 7 | 0 | 9 | Higher compression means smaller file size but also slower first render. There is little improvement above level 7 for most images.                                                                                                                                               |
| source_file | false | - | - | For outputting just the original unprocessed source file, set this to true and configure an empty operations collection. Can not be used together with other stack options. See the [source_file chapter](#configuring-a-stack-to-just-deliver-the-original-source-file) below.   |
| remote_fullurl_allow | false | - | - | To load images directly from a remote URL instead of uploading them to rokka via the API first. See the [remote_basepath chapter](remote-images.html#loading-images-from-a-remote-url).                                                                                                       |
| remote_fullurl_whitelist | null | - | - | To only allow certain domains to be used with the remote image feature. See the [remote_basepath chapter](remote-images.html#loading-images-from-a-remote-url).                                                                                                                               |
| remote_basepath | - | - | - | To load images directly from a remote URL with a basepath instead of uploading them to rokka via the API first. See the [remote_basepath chapter](remote-images.html#loading-images-from-a-remote-url).                                                                                       |
| autoformat | false | - | - | If set, rokka will return WebP/AVIF/JPEG XL instead of PNG/JPEG, if the client supports it. See the [autoformat chapter](output-formats-and-optimizations.html#autoformat).                                                                                                                                      |
| autoformat.exclude | null | - | - | You can exclude some autoformat operations. See the [autoformat chapter](output-formats-and-optimizations.html#autoformat).                                                                                                                                                                                      |
| autoformat.include | null | - | - | You can opt some formats into autoformat. Currently only `avif` is supported. See the [autoformat chapter](output-formats-and-optimizations.html#autoformat).                                                                                                                                                    |
| dpr | 1.0 | 1.0 | 10.0 | Sets the desired device pixel ratio of an image. See the [DPR chapter](output-formats-and-optimizations.html#device-pixel-ratio-dpr).                                                                                                                                                                            |
| content_disposition | inline | - | - | Sets a "Content-Disposition: attachment", if value is set to "attachment".                                                                                                                                                                                                        |
| optim.disable_all |false| - | - | Disables all additional enhanced image size optimizations. See the [optimizations chapter](output-formats-and-optimizations.html#additional-image-optimizations).                                                                                                                                                |
| optim.immediate |false| - | - | Immediately runs the enhanced image size optimizations instead of doing it later asynchronously. See the [optimizations chapter](output-formats-and-optimizations.html#additional-image-optimizations).                                                                                                            |
| transparency.color | -  | - | - | Always replaces an alpha channel with this color, even if the image format supports transparency.                                                                                                                                                                                |
| jpg.transparency.color | FFFFFF | - | - | The background color used to replace the alpha channel.                                                                                                                                                                                                                           |
| jpg.transparency.autoformat | false | - | - | Delivers the best possible, alpha channel capable format instead of jpg (webp, svg or png), in case the rendered image has a visible alpha channel.  See the [transparency chapter](output-formats-and-optimizations.html#delivering-a-transparency-capable-format-instead-of-jpeg-jpg.transparency.autoformat). |
| jpg.transparency.convert | false | - | - | Force converting an alpha channel to a jpg.transparency.color. Very rarely needded, as rokka will figure that out automatically.                                                                                                                                                  |
| timestamp | - | - | - | Use a thumbnail from a video at this timestamp for rendering. See the [video chapter](videos.html#generating-a-thumbnail-from-an-imported-video-for-rendering) for details.                                                                                                       | 
| fps | 10 | 1 | 25 | Sets frame per second for movie to animated gif conversion.                                                                                                                                                                                                                       |
| dpi | - | 10 | 5000 | Sets some dpi metadata info to an image, but doesn't resize them. It only works for PNG and TIFF (but not JPEG), currently, and you do have to set `optim.disable_all` to true. DPI doesn't matter in the web context, usually you don't need this.                               |
| pdf.dpi | 200 | 10 | 1000 | Define the DPI a PDF is converted to a bitmap image. If the result would be smaller than 1000px wide, rokka doubles it automatically. The default value is usually fine. |
| pdf.page | 1 | 1 | 1000 | Which page of a PDF to render. Defaults to the first page.                                                                                                                                                                                                                       |
| pdf.pages | - | - | - | Which pages of a PDF to render, as a comma separated list of page numbers and `..` ranges (`1,3,5..7`), or `all`. Only works on the [render without storing](render.html#rendering-pdfs%2C-and-several-pages-at-once) endpoint, where it returns a ZIP with one image per page; at most 50 pages. On a stored PDF use `pdf.page` instead. Note `..` and not `-`, which separates stack options in the URL. |
| min_video_width | - | 0 | 6000 | Minimum width a generated video should have. See the [video chapter](videos.html).                                                                                                                                                                                               |
| min_video_height | - | 0 | 2200 | Minimum height a generated video should have. See the [video chapter](videos.html).                                                                                                                                                                                              |
| protected | false | - | - | If a stack should be protected and [needing signed urls](./protected-images-and-stacks.html)                                                                                                                                                                                      |

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/stacks/testorganization/teststack' -d '{ 
    "description" : "This stack does resize and rotate",
    "operations":
    [
        {
            "name": "resize",
            "options": {
                "width": 200,
                "height": 200
            }
        },
        {
            "name": "rotate",
            "options": {
                "angle": 45
            }
        }
    ],
    "options": {
        "jpg.quality": 60
    }
}
'
```

```php
use Rokka\Client\Core\Stack;
use Rokka\Client\Core\StackOperation;

$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$stack = new Stack(null, 'teststack');

$stack->addStackOperation(new StackOperation('resize', ['width' => 200, 'height' => 200]));
$stack->addStackOperation(new StackOperation('rotate', ['angle' => 45]));
$stack->setStackOptions(['jpg.quality' => 80]);

$stack = $client->saveStack($stack);

echo 'Created stack ' . $stack->getName() . PHP_EOL;
print_r($stack);

```

Note: The name "dynamic" (used for dynamic rendering) and names starting with "_" are reserved and can't be chosen as stack names.

### Using a temporary "_preview" stack

If you want to try out different stack configurations during development, you can name a stack starting with `_preview`. All requests
to those stacks are not cached anywhere, not on our servers, not on the CDN nor in the browser. Ideal to test different
settings until you have the perfect one and not to think about caching. And once you're satisfied, you can create
the "real" stack. **Do not use `_preview` stacks on live websites!**. It will be slow and more importantly, they get
deleted automatically after a few days.

### Updating existing stacks

Please read the [Render caches and invalidation document](../guides/render-caches-and-invalidation.html) carefully, if you want to update an existing stacks with new options/operations, since it may not work like you'd expect.

To update an existing stack, just append `?overwrite=true` to your URL. Or use the corresponding parameters in one of the rokka client libraries.

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/stacks/mycompany/teststack?overwrite=true' -d '{
    "operations":
    [
        {
            "name": "resize",
            "options": {
                "width": 200,
                "height": 200
            }
        },
        {
            "name": "rotate",
            "options": {
                "angle": 45
            }
        }
    ],
    "options": {
        "jpg.quality": 60
    }
}
'
```

In the PHP client add the key `overwrite` with value `true` to the second parameter array of `saveStack`:

```php
$stack = $client->saveStack($stack, ['overwrite' => true]);
```

#### Invalidating the CDN cache for a stack

For paying customers, it's possible to invalidate the cache of a stack at the CDN. This should only be used rarely and not be used on a regular basis, see again
the [Render caches and invalidation document](../guides/render-caches-and-invalidation.html) for how our caching works.

To invalidate the CDN cache for a stack, call the [https://api.rokka.io/stacks/$NAME/cache](https://api.rokka.io/doc/#/stacks/deleteStackCache) endpoint with a DELETE http method.

```bash
curl -H 'Content-Type: application/json' -X DELETE 'https://api.rokka.io/stacks/mycompany/teststack/cache' 
```

This endpoint is rate limited, you can do max 10 calls to this per hour. If you need more or need to clear the whole cache, please get in contact with us. While the CDN is still working on other invalidations of your organization, it answers `429` with a `Retry-After` header, the number of seconds to wait (see [Render caches and invalidation](../guides/render-caches-and-invalidation.html)).

The invalidation is processed **asynchronously**: a `200` response (with `"status": "ok"` in the body) means the paths were accepted for invalidation, not that the CDN cache is already cleared. It usually completes within a few seconds.


### Best practices for configuring a stack

There's a whole page for that. We highly recommend reading this "[Best practices for stack configurations](../guides/best-practices-for-stack-configurations.html)" chapter.


### Configuring a stack with no operations

If you want to deliver an image without any image altering stack operations, you can configure a stack without any operations, just an empty collection with `"operations": []`. This stack configuration still loads the image into our processing engine and converts them to the requested image format (even if input and output image are the same). It will also apply optimizations to make the image as small as possible for delivering to endusers.

This configuration is useful if you want to deliver an image in its original size, don't want to have to take care about the input format and most importantly, want to profit from our image optimizations. No matter in what format an image is uploaded, it will always be converted to your requested output format and made as small as possible.

### Configuring a stack to just deliver the original source file

Sometimes you want rokka to just deliver the exact original file you uploaded without any conversion and optimizations. For example delivering a PDF or SVG file in their original formats. Or a manually highly optimized PNG.

To get such a stack, create a stack with an empty operations collection and the stack option `source_file: true`. Such a configuration can't have any stack operations or any other stack options, otherwise the creation of the stack will fail.

```json
{
    "operations": [],
    "options": {
        "source_file": true
    }
}
```

Be aware that if you configure such a stack, everyone can download the original source file of all your uploaded images 
(as long as they know the hash of an image). If you want to avoid that, you can use
the [Protected Stacks feature](./protected-images-and-stacks.html#protected-stacks) to limit access with signed URLs.

### Basestacks

Basestacks make it easy to create new stacks with the same base options. Basestacks can keep your stack configuration much simpler, but also have the advantage of making your first-hit responses faster, since the output of basestacks are stored internally. This is especially useful if you use computational expensive stack operations like "dropshadow".

We recommend to not use basestacks as output stacks, for internal caching reasons. In case you want to deliver an image from a basestack, the best-practice way is to add another stack with no stack operations and use this stack for delivering your images.

One way to build such a stack config would then be the following configurations:

  * "base" with expensive stack operations like a rotation and a dropshadow
    * "original" stack with no stack operations and "base" as basestack
    * "large" stack with a "resize" operation and a size of 1000x1000 and "base" as basestack
    * "medium" stack with a "resize" operation and a size of 500x500 and "base" as basestack
    * etc..

Later, if you want to add another size, you just base them on the same basestack and you don't have to repeat the same rotation/dropshadow options. Furthermore the rokka servers don't have to recalculate the expensive operations, just the quite simple resize operations for the new stack. Leading to much faster response times for your end users on the first hits.

## More stack features

These have their own pages:

* [Stack Expressions and Variables](stack-expressions.html): expressions, stack variables you can set in the render URL, and stack options that change with the image or the request, e.g. for high-DPR screens or the `Save-Data` header.
* [Output Formats and Optimizations](output-formats-and-optimizations.html): `autoformat` (WebP, AVIF, JPEG XL), transparency, the device pixel ratio (`dpr`) and the background image optimizations.
* [Remote Images](remote-images.html): render images straight from a URL with `remote_basepath` or `remote_fullurl_allow`, without uploading them first.

## Retrieve a stack

You can retrieve a stack by providing the organization and stack name. This example gets the stack teststack from the organization testorganization.

```bash
curl -X GET 'https://api.rokka.io/stacks/testorganization/teststack'
```

```php
$client = \Rokka\Client\Factory::getImageClient('testorganization', 'apiKey');

$stack = $client->getStack('teststack');

echo 'Displaying stack ' . $stack->getName() . PHP_EOL;
print_r($stack);
```

An example JSON response looks like this.

```js
{
    organization: "testorganization",
    name: "teststack",
    created: {
        date: "2015-08-20 08:50:32.000000",
        timezone_type: 3,
        timezone: "UTC"
    },
    stackoperations: [
        {
            name: "resize",
            options: {
                width: 200,
                height: 200
            }
        },
        {
            name: "rotate",
            options: {
                angle: 45
            }
        }
    ],
    _links: {
        self: {
            href: "/stacks/testorganization/teststack"
        }
    }
}
```


## Delete a stack

Deleting a stack works like this.

```bash
curl -X DELETE 'https://api.rokka.io/stacks/testorganization/teststack'
```

```php
$client = \Rokka\Client\Factory::getImageClient('testorganization', 'apiKey');

$deleted = $client->deleteStack('teststack');

if (true === $deleted) {
    echo 'Deleted stack';
} else {
    echo 'Did not delete stack!';
}
```

## List stacks

It is possible to list all stacks for an organization.

```bash
curl -X GET 'https://api.rokka.io/stacks/testorganization' -H 'Api-Key: key'
```

```php
use Rokka\Client\Core\Stack;

$client = \Rokka\Client\Factory::getImageClient('testorganization', 'apiKey');

$stacks = $client->listStacks();

foreach ($stacks as $stack) {
    /** @var Stack $stack */
    echo 'Stack ' . $stack->getName() . PHP_EOL;
}
```

An example JSON response looks like this.

```js
{
    "items": [
        {
            "created": "2017-11-01T16:10:43+00:00",
            "name": "test-stack",
            "organization": "example",
            "stack_operations": [
                {
                    "name": "resize",
                    "options": {
                        "height": 100,
                        "width": 1000
                    }
                }
            ],
            "stack_options": {
                "source_file": true
            }
        }
    ]
}
```
