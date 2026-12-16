---
title: Source Images
slug: source-images
description: All about the basic concept of source images in rokka, how to upload, delete, restore, etc. them
---

## Intro

Source images are your original images you upload to Rokka. You should always select the highest quality you can, Rokka will take care of the rest. Usually it's best to use PNG files, as they are not compressed. 
Rokka can handle PNG, JPEG, (animated) GIF, HEIC, WebP, JPEG XL, AVIF, TIFF, PSD, EPS, PDF and SVG files (more possible, just inquire). It also can deliver videos, see the [video chapter](videos.html) for more.
 
 To ensure the best possible results, we recommend to upload the pictures in sRGB (with or without alpha channel) and not for example in CMYK.



## The source image object

| Attribute | Description |
| -------------- | ------------- |
| organization | Name of the organization that the image belongs to |
| hash | Hash to access the image with, based on metadata. 40 characters long |
| short_hash | A shorter, still unique version of the hash. Can be used instead of the hash. 6-40 characters |
| binary_hash | Sha1 hash of image binary data [(1)](#about-the-usage-of-sha1-in-hashes) |
| name | Original filename |
| format | Original format as common file extension|
| mimetype | Original mime type |
| size | Size of images in bytes |
| width | Width of image in pixels |
| height | Height of image in pixels |
| dynamic_metadata | Can contain data that will alter the image identifying hash if altered. See [dynamic metadata](dynamic-metadata.html) |
| user_metadata | Contains custom meta data set by the API user that is returned when requesting the source image and can be used for searching. Changing this will not alter the main hash identifying the image. See [user metadata](user-metadata.html) |
| created | When this image was created on rokka |
| static_metadata | Read-only metadata extracted from the image ([EXIF, IPTC](#exif-and-location-metadata), XMP, colours, [content credentials](#content-credentials-c2pa-and-ai-generated-images), etc.). See [dynamic metadata](dynamic-metadata.html) for the difference to dynamic metadata |
| protected | `true` if the image is a [protected image](protected-images-and-stacks.html) |
| locked | `true` if the image is locked against deletion (see below) |
| opaque | `true` if the image has no (semi-)transparent pixels |
| animated | `true` if the image is animated (e.g. an animated GIF or WebP) |
| link | Backlink to itself, useful when you have lists or search by binary hash |

## Create a source image

You can create a source image with a post to the `/sourceimages` route and your organization name. It's a simple post with the file data in the body.

In the following example, __image.png__ is an image file in your current working directory and the organization is set to __mycompany__.

```bash
curl -X POST -F filedata=@image.png 'https://api.rokka.io/sourceimages/mycompany'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$sourceImages = $client->uploadSourceImage(file_get_contents('image.png'), 'image.png');

var_dump($sourceImages);
```

 
It will return the same meta data as you get from retrieving a single image, with the only difference that it is wrapped in an array. You can also upload [multiple files in a single request](#supplying-metadata-while-creating-a-source-image) (or several remote URLs with `url[0]`, `url[1]`, …), in which case you get one array entry per uploaded file. For larger amounts of images, we recommend single uploads in parallel instead, see [Uploading many images at once](#uploading-many-images-at-once).

The current limit for uploading images is about 1180 MB in file size (about 1.8 GB when `optimize_source` is used). For source images not in the JPEG format there's
 an additional limit of 225 Megapixels (equals an image of 15'000 x 15'000 size). rokka checks it against the size in the
 file header before decoding the image. For a GIF, a frame larger than the GIF's declared size counts too. Images with a
 width or height of 0 are rejected, and so is a GIF that takes longer than 30 seconds to decode.

If you only want one rendering of an image and have no use for the image itself afterwards, you don't
have to create a source image at all — see
[Render an image without storing it](./render.html#render-an-image-without-storing-it).

### Create a source image with a remote URL

Instead of directly uploading an image within the POST request, you can also provide an URL to a remote image, which then will be 
downloaded by rokka and inserted into your repository. This happens synchronously, so you will get the same hashes and metadata back as with directly uploading an image.

The image at the URL has to be publicly accessible. There's currently no way to add authentication. If you need that, [talk to us](https://rokka.io/en/contact/).
rokka only fetches from the default ports (80 for `http`, 443 for `https`), and a URL with a user name or password in it (`https://user:password@example.com/…`) is rejected. Both get a `400`, also when the URL redirects there.

```bash
curl -X POST \
-F url[0]='https://rokka.rokka.io/dynamic/noop/f4d3f334ba90d2b4b00e82953fe0bf93e7ad9912.png' \
'https://api.rokka.io/sourceimages/mycompany'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$sourceImages = $client->uploadSourceImageByUrl('https://rokka.rokka.io/dynamic/noop/f4d3f334ba90d2b4b00e82953fe0bf93e7ad9912.png');

var_dump($sourceImages);
```

### Uploading many images at once

If you have a lot of images to upload, for example for an initial migration of tens of thousands of images, we recommend
__one image per request, with several requests running in parallel__, instead of putting many files into a single request.

- __Failures are easy to pin down.__ Every upload gets its own HTTP status, so when one image fails (corrupt file,
  unsupported format, too large, a timeout, a `429`), you know exactly which one it was and only retry that one. With
  many files in one request, it's harder to tell which file caused a problem, and a timeout leaves you not knowing which
  of them made it.
- __Retries are cheap.__ Retrying a single image costs one image, not the whole batch.
- __Requests stay small and short__, so you don't run into upload size limits or long-running requests.

Some recommendations for such an import:

- __Limit the concurrency.__ Start with about 5 to 10 parallel uploads and only go higher as long as you don't get `429`
  responses or noticeably slower responses. The [rate limiting](../guides/api-rate-limiting-and-throttling.html) chapter
  explains how rokka throttles bulk uploads.
- __Retry `429` and `5xx` responses__ with a pause that grows with each attempt. Our client libraries already retry a `429` for you.
- __Set generous timeouts__, as throttled requests take longer than usual.
- __Store the returned `hash`__ (or `short_hash`) together with your own ID or the original filename. That's what you need to render the image later.
- __Make the import restartable.__ Keep a record of what was uploaded and what failed, so you can resume after an
  interruption and retry the failures separately. Uploading the same image again is harmless, rokka returns the existing
  source image with the same hash. You can also check whether an image is already there by [its binary hash](#finding-with-binary-hash).

A minimal example with `curl` and `xargs`, uploading every file in `images/` with 8 parallel requests, writing the
response of each upload next to the file and the name of each failed file to `failed.txt`:

```bash
export ROKKA_API_KEY=myKey
find images/ -type f ! -name '*.json' -print0 | xargs -0 -P 8 -I{} sh -c '
  curl -sS --fail --retry 5 --retry-delay 5 --max-time 300 \
    -H "Api-Version: 1" -H "Api-Key: $ROKKA_API_KEY" \
    -F filedata=@"$1" \
    https://api.rokka.io/sourceimages/mycompany > "$1.json" \
  || echo "$1" >> failed.txt' _ {}
```

`--retry` makes `curl` retry `429` and `5xx` responses and timeouts. Afterwards, run the same command over the files in
`failed.txt` again. For more control (resuming, logging, mapping hashes to your own IDs), write the same pattern with
one of the [client libraries](../guides/get-started.html) and their async or parallel HTTP support.

If you plan to import a very large number of images, [let us know](https://rokka.io/en/contact/) beforehand, so we can make sure enough capacity is available.

### Supplying metadata while creating a source image

You can also directly add [user metadata](user-metadata.html) or [dynamic metadata](dynamic-metadata.html) while creating an image.

```bash
curl -X POST -F filedata=@image.png \
             -F 'meta_user[0]={"foo":"bar"}' \
             -F 'meta_dynamic[0][subject_area]={"x":100,"y":100}' \
             'https://api.rokka.io/sourceimages/mycompany'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$sourceImages = $client->uploadSourceImage(file_get_contents('image.png'), 'image.png', null, ['meta_user' => ['foo' => 'bar'], 'meta_dynamic' => ['subject_area' => ['x'=> 50, 'y' => 100]]]);

// you can also use a metadata object for dynamic metadata instead eg.
// $sourceImages = $client->uploadSourceImage(file_get_contents('image.png'), 'image.png', null, ['meta_user' => ['foo' => 'bar'], 'meta_dynamic' => [new SubjectArea(50, 100)]]);

var_dump($sourceImages);
```

In case the source image already exists and there are metadata fields which are not defined in the upload, they are not deleted.

The response returns them as `user_metadata` and `dynamic_metadata`. The upload accepts these names too, so
`user_metadata[0]` works like `meta_user[0]` and `dynamic_metadata[0]` like `meta_dynamic[0]`. Use one name per
request, sending both answers `400`.

#### Metadata for several images in one request

Files, URLs and their metadata are matched by their index: `meta_user[0]` belongs to `filedata[0]`, `meta_user[1]` to
`filedata[1]`, and so on.

```bash
curl -X POST -H "Api-Key: $ROKKA_API_KEY" \
             -F 'filedata[0]=@image1.png' \
             -F 'meta_user[0]={"foo":"bar"}' \
             -F 'filedata[1]=@image2.png' \
             -F 'meta_user[1]={"foo":"baz"}' \
             -F 'meta_dynamic[1][subject_area]={"x":100,"y":100}' \
             -F 'url[2]=https://example.org/image3.jpg' \
             -F 'meta_user[2]={"foo":"qux"}' \
             'https://api.rokka.io/sourceimages/mycompany'
```

- Files and URLs share the indexes, `url[1]` next to `filedata[1]` answers `400`.
- Give several files an index (`filedata[0]`, `filedata[1]`) or send them as `filedata[]`. A plain `filedata` sent
  twice only keeps the last file.
- Metadata for an index without a file or URL answers `400`, e.g. "meta_user[2] has no file or url with the same
  index." The images don't need metadata, `filedata[0]` alone next to `filedata[1]` with `meta_user[1]` is fine.

### Optimizing source images before saving

Sometimes source images contain too much data not really needed for just rendering images. 
Setting the `optimize_source` parameter to `true` can save you some storage space for such cases. 

When this parameter is set, rokka  (losslessly) recompresses TIFF and PSD (to PNG) images when this is set, but leaves the other formats 
alone (may be extended to other formats in the future). Helpful if you for example have layers from Photoshop. After setting this parameter, the original image (the PSD/TIFF one) 
will be gone and not retrievable anymore, just the optimized ones.

Additional you can set this parameter to `jpg` or `png`. Then rokka will convert TIFF and PSD files to high quality JPEG (or WebP, 
if the image is not opaque) or PNG before storing, saving even more space.

The binary hash generated for that source image is the one of the original image (before the recompression), and not the one actually stored. 
So you still can search for that image if you have to, using the original binary hash generated from the image.

### Protecting images

See the [Protected Images and Stacks chapter](./protected-images-and-stacks.html) for details. 


### Uploading non image type files

Paying rokka customers can also upload certain types of non-image files, like Word, Text, etc. This can be helpful, if you want to
provide some downloads for such files and don't wanna setup another CDN/file storage just for that.

You can't do image operations on them (it will just show a placeholder image instead), but you can
[configure a stack to just deliver the original file](./stacks.html#configuring-a-stack-to-just-deliver-the-original-source-file)
and use that one. 

If you want to start a direct download of such an image and not being opened in the browser, 
you can set `content_disposition: attachment` as stack option.

The allowed file types for this is whitelisted on our side. Ask us, if you need more available.

## Retrieve data about a source image

You can retrieve meta data about a source image by providing the identifying hash on the `/sourceimages` route.

In the following example the organization is set to __mycompany__ and the hash is set to __c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5__.

```bash
curl -X GET 'https://api.rokka.io/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$sourceImage = $client->getSourceImage('c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5');

var_dump($sourceImage);
```

An example response would be:

```js
{
    "hash": "c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5",
    "short_hash": "c03683",
    "binary_hash": "03b3e8a0bdd76ef55c021066642c9d2fa9c02799",
    "created": "2015-08-24T12:17:12+0000",
    "name": "image1.png",
    "mimetype": "image/jpeg",
    "format": "png",
    "size": 131284,
    "width": 800,
    "height": 1160,
    "organization": "mycompany",
    "link": "/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5"
}
```


## EXIF and location metadata

When you upload a JPEG, rokka reads some of its EXIF and IPTC data and puts it into the static metadata of the source image: camera data under `exif`, where the picture was taken under `location`. Images in other formats don't get them. Each part only contains the fields found in the image.

```js
{
    "hash": "c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5",
    "static_metadata": {
        "exif": {
            "taken": "2015-08-12T17:29:16+02:00",
            "make": "Apple",
            "model": "iPhone 5s",
            "exposure_with_unit": "1/10309 s",
            "exposure": 9.700261907071492e-05,
            "aperture": 2.2,
            "focallength": 4.15,
            "focallength_35mm": "29",
            "iso": "32"
        },
        "location": {
            "coordinates": "52.5216472, 13.413375"
        }
    }
}
```

The `exif` part:

| Attribute | Read from | Search field |
| -------------- | ------------- | ------------- |
| taken | EXIF `DateTimeOriginal`, when the picture was taken, in the time zone of `OffsetTimeOriginal` | `static:date:exif:taken` |
| make | EXIF `Make`, the camera manufacturer | `static:str:exif:make`, `static:str:exif:make_lower` |
| model | EXIF `Model`, the camera model | `static:str:exif:model`, `static:str:exif:model_lower` |
| artist | EXIF `Artist` | `static:str:exif:artist`, `static:str:exif:artist_lower` |
| description | EXIF `ImageDescription` | `static:text:exif:description` |
| copyright | EXIF `Copyright` | `static:text:exif:copyright` |
| exposure | EXIF `ExposureTime`, in seconds | `static:double:exif:exposure` |
| exposure_with_unit | The exposure time as a fraction, eg. `1/125 s` | `static:str:exif:exposure_with_unit` |
| aperture | EXIF `FNumber` | `static:double:exif:aperture` |
| focallength | EXIF `FocalLength`, in millimetres | `static:double:exif:focallength` |
| focallength_35mm | EXIF `FocalLengthIn35mmFilm`, in millimetres | `static:double:exif:focallength_35mm` |
| iso | EXIF `ISOSpeedRatings` | `static:int:exif:iso` |
| keywords | IPTC keywords | `static:array:exif:keywords`, `static:array:exif:keywords_lower` |
| title | IPTC object name | `static:text:exif:title` |

The `location` part:

| Attribute | Read from | Search field |
| -------------- | ------------- | ------------- |
| coordinates | EXIF GPS position, as `latitude, longitude` | can't be searched |
| country | IPTC country name, in lowercase | `static:str:location:country` |
| state | IPTC province or state, in lowercase | `static:str:location:state` |
| city | IPTC city, in lowercase | `static:str:location:city` |

A `str` field only matches the exact value: `static:str:exif:make=Apple` finds the pictures taken with an iPhone, `static:str:exif:make=apple` finds nothing. The `_lower` fields hold the same value in lowercase, for searching regardless of case. They are only in the search index, not in the source image object.

When the camera stored no time zone (EXIF `OffsetTimeOriginal`), rokka reads `taken` as UTC, so it can be off by a few hours. Images uploaded before 2026-12-16 keep their old `taken`, which ignored the time zone the camera stored.

### Searching and sorting by EXIF data

Use the search fields from the tables above like any other field, see [filtering for particular images](searching-images.html#filtering-for-particular-images). The following returns the pictures taken with an Apple device in 2015:

```bash
curl -G 'https://api.rokka.io/sourceimages/mycompany' \
  --data-urlencode 'static:str:exif:make=Apple' \
  --data-urlencode 'static:date:exif:taken=[2015-01-01,2016-01-01}'
```

And this one the pictures taken at ISO 100 or less:

```bash
curl -G 'https://api.rokka.io/sourceimages/mycompany' --data-urlencode 'static:int:exif:iso=[,100]'
```

To list your images by when they were taken, sort by `taken_or_created`, see
[sorting by the date a picture was taken](searching-images.html#sorting-by-the-date-a-picture-was-taken).

## Content Credentials (C2PA) and AI generated images

rokka reads [C2PA / Content Credentials](https://contentcredentials.org/) manifests embedded in uploaded images. Most notably this tells you if an image declares itself as AI generated &mdash; images created with OpenAI's ChatGPT / DALL&middot;E for example carry such a signed manifest.

This happens automatically on every upload, you don't have to ask for it. The result is in the `content_credentials` part of the static metadata. Images without a manifest (the vast majority) simply get `"present": false`.

```js
{
    "hash": "c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5",
    "static_metadata": {
        "content_credentials": {
            "present": true,
            "ai_generated": true,
            "digital_source_type": "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia",
            "generator": "gpt-image",
            "signed_by": "OpenAI OpCo, LLC",
            "validation_state": "Valid"
        }
    }
}
```

| Attribute | Description |
| -------------- | ------------- |
| present | `true` if the image carries a C2PA manifest at all |
| ai_generated | `true` if the manifest declares the image as AI generated, ie. its digital source type is `trainedAlgorithmicMedia` |
| digital_source_type | The full IPTC NewsCodes "digital source type" of the `c2pa.created` action, if there is one |
| generator | The software which produced the image (eg. `gpt-image`), if stated in the manifest |
| signed_by | Who cryptographically signed the manifest (eg. `OpenAI OpCo, LLC`), if stated |
| validation_state | The validation result of the manifest, eg. `Valid` |

The manifest is always read from the original file you uploaded, never from an optimized or rendered copy, since re-encoding an image strips it. Which also means: if you take a render of an AI generated image and upload that again, the new source image has no content credentials anymore.

A manifest only says what the producing tool put in there. Absence of one is no proof that an image is not AI generated, and a present one is only as trustworthy as its signer.

### Searching for AI generated images

The `present`, `ai_generated` and `generator` fields are indexed, so you can [search](searching-images.html) for them like any other static metadata:

```bash
curl -X GET 'https://api.rokka.io/sourceimages/mycompany?static:boolean:content_credentials__ai_generated=true'
```

### Reading the content credentials of an already uploaded image

Images which were uploaded before we added this have no `content_credentials` metadata. To read the manifest of such an image after the fact, do a POST on its `contentcredentials` route. It returns the source image object with the metadata added, and stores it. This needs the `sourceimages:write` (or `write`) role.

```bash
curl -X POST 'https://api.rokka.io/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5/contentcredentials'
```

## Delete a source image

To delete a source image, you do a delete call on the source images url.

In the following example the organization is set to __mycompany__ and the hash is set to __c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5__.

```bash
curl -X DELETE 'https://api.rokka.io/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$isDeleted = $client->deleteSourceImage('c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5');

var_dump($isDeleted);
```

Deleting a source image immediately removes its already rendered images from rokka's own caches, but not from the CDN edge caches. Access to it will therefore fade out as the CDN cache becomes stale, and any new access to a render of a deleted source image will result in a 404 error. If you need the renders gone from the CDN right away (for copyright or privacy reasons for example), see the [render caches and invalidation guide](../guides/render-caches-and-invalidation.html#deleting-images-and-stacks). It also deletes the caches of up to 100 images in one call.

Note: If the image you try to delete does not exist, the API responds with a 404 status code. This 404 can be ignored, though it might indicate a logic error in the client application.

## Deleting source images with binary hash

The same binary hash can have different entries in rokka, if they have different [dynamic metadata](dynamic-metadata.html). With this command you can delete all of them at once

```bash
curl -X DELETE 'https://api.rokka.io/sourceimages/mycompany?binaryHash=03b3e8a0bdd76ef55c021066642c9d2fa9c02799'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$isDeleted = $client->deleteSourceImagesWithBinaryHash('03b3e8a0bdd76ef55c021066642c9d2fa9c02799');

var_dump($isDeleted);
```

With the [PHP CLI](https://github.com/rokka-io/rokka-client-php-cli) you can also delete all source images from one organization. 
Be aware that this may take a while, if you have many images.

```bash
./bin/rokka-cli image:delete-all 
```


## Restore a source image

To restore a deleted image and its metadata,  do a `POST`request to `/sourceimages/{org}/{hash}/restore`.

Returns a 200 http code and the meta data for the image, if the image could be restored. Also if the image wasn't deleted and didn't need to be restored.
Returns a 404, if the image could not be restored or was not found.

Images can be restored for 30 days after their deletion.

You can also search for deleted images, if you add the search parameter "?deleted=true" to your searches. See [searching for images](searching-images.html) for more details.

```bash
curl -X POST 'https://api.rokka.io/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5/restore'
```

```php
$client->restoreSourceImage($hash);
```



## Copy a source image to another organization

To copy a source image to another organization (for example for copying images from a production to a test environment),
you can do a `COPY` request to  `/sourceimages/{org}/{hash}` and send the `Destination` header with the destination organization.
If you send a `Overwrite: F` header with it, it won't copy it, if it already exists at the destination.
Your API user needs to have read permissions on the source organization and write permissions on the destination organization. 
The [memberships endpoint](users-and-memberships.html) has methods to give an API user access to more organizations.

Returns the following http status codes:

* 201, if the image was newly created at the destination.
* 204, if the image was overwritten at the destination.
* 400, if the destination organization does not exist.
* 403, if you're not allowed to write to the destination organization.
* 404, if the source image was not found.
* 412, if `Overwrite: F` was sent and the destination exists already.

```bash
curl -X COPY -H 'Destination: mycompany-stage' 'https://api.rokka.io/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5' 
```

```php
$client->copySourceImage($hash, $destinationOrg)
```

You can also copy up to 100 images at once for a little bit better performance.

```bash
curl -X POST -H 'Destination: mycompany-stage' 'https://api.rokka.io/sourceimages/mycompany/copy' -d '["abcdef","fedcba"]' 
```


With the [Go CLI](https://github.com/rokka-io/rokka-go) you can also copy all source images from one organization to another, without having to down- and upload them again. 
Be aware that this may take a while, if you have many images. If that's the case and you need it to be faster, talk to us, we can increase some limits.

```bash
rokka sourceimages copy-all $SOURCE_ORG $DESTINATION_ORG
```

You can also use the [PHP CLI](https://github.com/rokka-io/rokka-client-php-cli) for copying a whole organization. But it may be slower than the Go CLI, as it doesn't do parallel copying. 

```bash
./bin/rokka-cli image:copy-all $DESTINATION_ORG
```

If you just want to have a fallback organisation, while rendering images (but not for API operations), see the [Use another organization as fallback for rendering images chapter](./render.html#use-another-organization-as-fallback-for-rendering-images).

## List source images

See [searching for images](searching-images.html) for more details about how to get a list of your images.

## Finding with binary hash

You can limit the outputs of the list by using limit and offset parameters to page through them.

| Attribute | Description |
| -------------- | ------------- |
| binaryHash | SHA1 hash of the binary file, lowercase hex |

In the following example the organization is set to __mycompany__ and the binary hash is set to __03b3e8a0bdd76ef55c021066642c9d2fa9c02799__.

```bash
curl -X GET 'https://api.rokka.io/sourceimages/mycompany?binaryHash=03b3e8a0bdd76ef55c021066642c9d2fa9c02799'
```
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');

$sourceImage = $client->getSourceImageWithBinaryHash('03b3e8a0bdd76ef55c021066642c9d2fa9c02799');

var_dump($sourceImage);
```

The result is a list with one item in it if anything is found.

## Downloading a source image

Should you have a need to download the source image again, you can do so, using this call. This is the only way to get the exact image back. Even if you choose "noop" as a stack operation, rokka will process the image which may alter it.

```bash
curl -X GET 'https://api.rokka.io/sourceimages/mycompany/c412d8d6e4b9b7b058320b06972ac0ec72cfe6e5/download'
```

It will return the binary data as the response and contain the name of the file in the header of the response.

To download all images of an organization, for a backup or a migration, see
[Download all images of an organization](../guides/download-all-images.html).

## Change the name of a source image

If you want to update the name of a source image, you can  do this by making a PUT request to
`https://api.rokka.io/sourceimages/{organization}/{hash}/name` and include the
JSON encoded name in the body:

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/sourceimages/myorganization/0dcabb778d58d07ccd48b5ff291de05ba4374fb9/name' -d '"somenewname.jpg"'
```

## Lock a source image to prevent deletion

A source image can be locked to prevent deletion of a source image. It also prevents changes to user metadata. 
Only users with an `admin` or `sourceimages:unlock` role can change this.

If an image is locked, no one can delete an image before it's not unlocked, not even an admin.

Bash:
```bash
curl -X PUT 'https://api.rokka.io/sourceimages/mycompany/0dcabb778d58d07ccd48b5ff291de05ba4374fb9/options/locked' \
      --data-raw 'true'
```

PHP:
```php
$client = \Rokka\Client\Factory::getImageClient('mycompany', 'apiKey');
$newHash = $client->setLocked(
    true, 
    '0dcabb778d58d07ccd48b5ff291de05ba4374fb9' 
);
```

JavaScript:
```javascript
import { Rokka } from 'rokka'
const rokka = new Rokka({apiKey: 'apiKey'})
const response = rokka.sourceimages.setLocked(
    org, 
    '0dcabb778d58d07ccd48b5ff291de05ba4374fb9', 
    true 
)
```

## About the usage of sha1 in hashes

We use sha1 for generating hashes and binary hashes of sourceimages, but not for cryptography or other security related matters.
All rokka needs is an unique hash per source image and sha1 does guarantee that.

We also separate the storage of images by organization. Images with the same hash in different organizations are treated separately and would not influence each other.

