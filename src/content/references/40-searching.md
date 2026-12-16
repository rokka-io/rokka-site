---
title: Searching Images
slug: searching-images
description: rokka lets you list images and their metadata in your organization and also filter by their metadata.
---

## Intro

It's possible to list images and their metadata in your organization and also filter by their metadata.

## Listing source images

Listing source images allows searching and sorting of images.
The images are by default sorted by their created date in a descending order (latest first).

Be aware: newly uploaded images or changed metadata may take a few seconds until
they appear in the results (usually about up to 10 seconds).

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization'
```

Example JSON response:
```js
{
  "total": 126,
  "links": {
    "next": {
      "href": "/sourceimages/myorganization?limit=100&offset=100"
    }
  },
  "items": [
    {
      "binary_hash": "binaryimage-sha1hash",
      "created": "2017-01-18T14:10:40+0000",
      "dynamic_metadata": {},
      "format": "jpg",
      "hash": "sha1hash",
      "short_hash": "shorthash",
      "height": 42,
      "link": "/sourceimages/myorganization/sha1hash",
      "name": "somename.jpg",
      "organization": "myorganization",
      "size": 84,
      "width": 42
    },
    // ... more images
}
```

Where:
 - `total` is the total amount of items matched by the search;
 - `links` contains helpful links for pagination purposes (like `prev` and `next` for pagination)

## Paging the results

You can limit the number of returned items of the list by using  the `limit` and the `offset` parameters,
those can be used to page through results, too.

| Attribute | Description | Default |
| -------------- | ------------- | ------------- |
| limit | Optional limit | 100 |
| offset | Optional offset | 0 |

Where `limit` must be an integer number between `0` and `2000`.
Please notice that using `limit=0` will return an empty list of items, but can be used to validate the
provided search parameters or for just get the total result count.

```bash
curl -X GET 'https://api.rokka.io/sourceimages/myorganization?limit=20&offset=100'
```

Example JSON response:
```js
{
  "total": 126,
  "links": {
    "next": {
      "href": "/sourceimages/myorganization?limit=20&offset=120"
    },
    "prev": {
      "href": "/sourceimages/myorganization?limit=20&offset=80"
    }
  },
  "items": [
    // ... Image objects
  ]
}
```

### Deep Paging Beyond 10,000 Hits

If you want to page beyond 10'000 hits, you need to use a so-called _cursor_.
With a cursor you can only page forward by one "page" and not randomly access a page.

You can use this cursor value as input for the _offset_ parameter to page to the next page.
A link to the next page is provided in every response.

If you don't submit an _offset_ number and your result has more than 10'000 hits, it will automatically
return a link for the next page with the cursor value in it.

The `next` link only contains `limit` and `offset`. If you [sort](#different-sorting) or [filter](#filtering-for-particular-images),
add your `sort` and search parameters to it again, otherwise the next page comes with the default sorting and
without your filters. When paging with a cursor, the `next` link is also there on the last page, the request after
it returns an empty `items` list.

To go through all images of an organization, for example to download them, see
[Download all images of an organization](../guides/download-all-images.html).

A typical response for an organization with more than 10'000 hits looks like the following:

Example JSON response:
```js
{
   "total" : 74088,
   "links" : {
      "next" : {
         "href" : "/sourceimages/myorganization?limit=100&offset=VX3_3FBUQW9KNDlQYXMyTmtDUHhOd2NtOWtOR0ptTTJRMllURXlZekl5"
      }
   },
   "cursor" : "VX3_3FBUQW9KNDlQYXMyTmtDUHhOd2NtOWtOR0ptTTJRMllURXlZekl5",
   "items": [
    // ... Image objects
  ]
}
```

## Filtering for particular images

You can filter the list by the fields returned by a sourceimage (and its user defined metadata).
Just append the field-name and value to your list request.

The following returns all images with height = 1200.

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?height=1200'
```

In PHP:
```php
$client = \Rokka\Client\Factory::getImageClient('testorganization', 'apiKey');

$sourceImageCollection = $client->searchSourceImages(['height' => 1200]);
```

The following fields are available for each image for filtering:

 - `hash` (string): the image hash;
 - `short_hash` (string): the image short-hash;
 - `binaryhash` (string): the image binary-hash;
 - `mimetype` (string): the image mime type, eg. "image/jpeg";
 - `size` (integer): the image filesize, in bytes;
 - `format` (string): the image format, as the file extension ("png", "jpg");
 - `width` (integer): the image width, in pixels;
 - `height` (integer): the image height, in pixels;
 - `created` (date): the image creation date;
 - `name` (string): the name of the image;
 - `name_text` (string): the name of the image tokenized and decompounded for better searching within the name;
 - `user:xxx:xxx`: user metadata fields, see below;
 - `static:xxx:xxx` / `dynamic:xxx:xxx`: static and dynamic metadata fields, addressed the same way as user metadata (eg. `dynamic:str:version:text`, see [dynamic metadata](dynamic-metadata.html)). The fields read from EXIF and IPTC data are listed in [EXIF and location metadata](exif-and-content-credentials.html#exif-and-location-metadata);

You can filter by fields defined in the [User Metadata](/documentation/references/user-metadata.html),
those fields are accessible by using the `user:` and the correct [field type](user-metadata.html) prefixes.
The same works for [static](source-images.html#the-source-image-object) and [dynamic](dynamic-metadata.html) metadata with the `static:` and `dynamic:` prefixes.
Location fields (`latlon:`, e.g. `static:latlon:location:coordinates`) can't be searched, sorted by or used as [facets](#facets): a filter, `sort` or `facets` with one answers `400`.

The following example will return all images where the field `my_integer_field` has a value of `3`:

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?user:int:my_integer_field=3'
```

## Prefix filtering

Returning all images which start with a certain value in a field is as easy as appending a star:

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?name=plan*'
```

Returns all images having their name starting with "*plan*", such as "*plan*t", "*plan*e".

## Range filtering

If you want to filter for certain ranges or "greater than, less than", you can use the
[Lucene range query syntax](http://lucene.apache.org/core/6_4_1/queryparser/org/apache/lucene/queryparser/classic/package-summary.html#Range_Searches). 
Range queries use the mathematical notation of sets. Square brackets are `[]` inclusive, curly 
brackets `{}` are exclusive. You can omit one of the values when you only want to specify a minimum 
or maximum. You can also mix inclusive and exclusive limits. Some examples:

- `size=[30000,40000]`: Matches images with a size value between `30000` and `40000` (extremes included)
- `size=[30000,}`: Returns images with a size value equal or bigger than `30000`:
- `size={30000,}`: Matches images with a size value bigger than `30000`
- `created=['2017-01-01T00:00:00Z',}`: Images created from `2017` to now

## AND filtering

You can filter in different fields at once, eg. `size=[30000,}&name=foo*` returns all images greater than
`30000` and with a name starting with _foo_.

## OR / NOT filtering

You can add `operator=or`, if you want to do an OR filter over all mentioned fields.

NOT filters are currently not possible. Also combining AND and OR is not possible yet.

If you have a need for that, get in contact with us and we'll see what we can do.

## Search for deleted images

You can add the parameter `deleted=true` for searches and it will return deleted images, which then can be restored, 
if needed. It only returns deleted images and only for 30 days after their deletion. See the "[Restore a source image](source-images.html#restore-a-source-image)" for details.

## Different sorting

You can change the sort field by using the `sort` parameter, it accepts a field name and
(optionally) the sorting direction (as "desc" or "asc").

The following will return the items sorted by the image size, ascending:

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?sort=size'
```

Without a direction a field is sorted ascending; if you want to change it, add `desc` or `asc` to
your sort field, eg. the biggest images first:

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?sort=size%20desc'
```

in PHP:
```php
$client = \Rokka\Client\Factory::getImageClient('testorganization', 'apiKey');

$sourceImageCollection = $client->searchSourceImages([], ['size' => 'desc']);
```

Sorting by multiple fields is possible, just add multiple sorting criteria separated by comma.
The following example will sort images first by `create` descending and later by `size` ascending: 

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?sort=created%20desc,size%20asc'
```

User-Metadata fields can be used for sorting by using the prefix naming convention as for the
filtering: both the `user:` and the field type prefix must be specified. Location fields (`latlon:`) can't be used for sorting.

The following will sort by the user defined field `my_integer_field` in a descending order: 

```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?sort=user:int:my_integer_field%20desc'
```

### Sorting by the date a picture was taken

[Static metadata](exif-and-content-credentials.html#exif-and-location-metadata) fields can be used for sorting as well.
`static:date:exif:taken` sorts by the date in the EXIF data of a picture. Images without that date
come last, in both directions.

`taken_or_created` sorts by the same date, but uses the `created` date for images which don't have one.
This gives a useful order for a mix of photos and other images, eg. the latest first:

```bash
curl -G 'https://api.rokka.io/sourceimages/myorganization' --data-urlencode 'sort=taken_or_created desc'
```

## Facets

You can also get facets for [user defined metadata](./user-metadata.html) stored as `String` or `Array with String`.
This is for example useful, if you label your images and want to get a list of all used labels.
To get facets for a search query, use the `facets` parameter and a comma separated list of the fields
you'd like to have facets for. 


```bash
curl -H 'Content-Type: application/json' -X GET 'https://api.rokka.io/sourceimages/myorganization?facets=user:array:labels'
```

This will return something like (it returns currently up to 1000 facets) and you can also add "limit=0", if you don't need the actual sourceimages.

```json
{
    "total": 1905,
    "items": [
        {
           "...."
        }
    ],
    "cursor": "VaOsN4hoQW9KdzVQKzQ1TzBDUHlSd2NtOWtMV2RzYjJKaGJEUTRPVFF6WkdJMVkyWmlNRE0zTm1WaU4yRTBNVGt3WVdWbE1ESXdPRGN6TWpka05ESTFaalZzYVdsd0xXUmxkbVZzYjNCdFpXNTAB",
    "facets": {
        "user:array:labels": [
            {
                "value": "mountain",
                "count": 4
            },
            {
                "value": "lake",
                "count": 3
            },
            {
                "value": "river",
                "count": 1
            }
        ]
    }
}

```



