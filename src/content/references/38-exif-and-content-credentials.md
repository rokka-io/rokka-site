---
title: EXIF, Location and Content Credentials
slug: exif-and-content-credentials
description: Which EXIF, IPTC and location data rokka reads from uploaded images, how to search and sort by it, and how rokka handles C2PA content credentials and AI generated images.
---

rokka reads some metadata out of the images you upload and stores it with the [source image](source-images.html), next to the [dynamic](dynamic-metadata.html) and [user](user-metadata.html) metadata.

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
