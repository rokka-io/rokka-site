---
title: Stack Expressions and Variables
slug: stack-expressions
description: Make rokka stacks dynamic with expressions and stack variables, set values from the render URL and change stack options depending on the image or the request.
---

Expressions and stack variables make a [stack](stacks.html) dynamic: a value can come from the render URL, from the source image or from the request, instead of being fixed in the stack configuration.

## Expressions

Expressions can be used to dynamically define [stack operations options](#expressions-in-stack-operation-options), [stack options](#stack-expressions-for-stack-options-and-stack-variables) or [stack variables](#stack-variables). They are quite powerful and are based on [Symfony Expressions](https://symfony.com/doc/current/components/expression_language/syntax.html#component-expression-arrays).

The simplest example of an expression is to just return a [stack variable](#stack-variables) with `$variable`, but you can also do more advanced stuff like `$w < 500 ? $w : 500` and much more.

Expressions in a render URL (like `dynamic/resize-width-[$w * 2]/…`) can't use ranges (`1..10`) or `matches`, and answer `400` if they do. Expressions in the stack itself can.

Besides stack variables you can also use some other properties with  information about the used source image, the current request or any defined stack option. See the following table
for more information. If there's a property missing you'd like to have, we can almost certainly add them.

| Property | Description |
| -------- | ----------- |
| image.width / image.height | Returns the width or height of the current source image. |
| image.format | Returns the format of the current source image, like 'jpeg' or 'gif'. |
| image.hasSubjectArea | Returns true, if the source image has a [dynamic subject area](/documentation/references/dynamic-metadata.html#subject-area). |
| image.isAnimated | Returns true, if the source image is an animated image, like an animated gif. |
| image.hash | Returns the hash of the current source image.|
| image.entropy | Returns the entropy (a measure of "busyness") of the current source image. |
| image.subject_area.* | Returns subject area data for width, height, x and y.  |
| image.hasDetectionFace | Returns true, if the source image has [face detection](dynamic-metadata.html) data. |
| image.face_detection.* | Returns face detection subject area data for width, height, x and y. `image.detection_face.*` is an alias for the same data. |
| image.meta_user.* | Returns a [user metadata](user-metadata.html) field, eg. `image.meta_user.foo`. |
| request.headers.save_data | Returns "on" if the [http header save-data is set](#expression-for-detecting-the-save-data-http-header). |
| options.* | Returns any stack option, eg `options.dpr` returns the currently set "[Device Pixel Ratio](output-formats-and-optimizations.html#device-pixel-ratio-dpr)". |

 
## Stack variables

Variables are defined on the top level of a stack configuration. They have two main functions. You can avoid repeating
definitions in your stack configuration, but more importantly, you can overwrite them via the render URL and then
set some options accordingly (as an additional benefits, it makes your URL shorter than with directly [overwrite stack operation options](/documentation/references/render.html#overwriting-stack-operation-options))
 
To use them in a render URLs as `variables` or `v` to our URL after the stack and followed by '-' for separating the variables and values, eg.:

```bash
https://{organization}.rokka.io/{stack-name}/v-w-200/{hash}.{format}
 
```

Some characters are not suitable for our URL format, like ?, & or /. Therefore you can also encode the variables
as stringified und erlencoded JSON object.  See the [template demo](../demos/template.html) for an example, where this is added
if there's a special character. Our rokka client libraries also have methods for doing that automatically.

```bash
https://{organization}.rokka.io/{stack-name}/{hash}.{format}?v={"text":"Some+%26+Some"}
 
```

Stack variables can be used in stack operation options or in stack expressions, but not stack options yet. If there's a need for that, we maybe can implement it, but see the "[Expressions for Stack Options](#stack-expressions-for-stack-options-and-stack-variables)" below for another way to do that.

You can also use expressions to define stack variables, but if you use another stack variable, that has to be defined first.

The following examples sets two variables, `w` with a value of 500 and `h` with half of that. Now, you can use them in other places of your stack configuration and
overwrite both via the render URL. If you don't set it via the URL, the defined values are taken.   

```json
{
  "operations": [...]
  "variables": {
    "w": 500
    "h": "$w / 2"
  }
}

```

## Expressions in stack operation options

Stack operation options can be configured via stack variables and expressions. This can be useful if 
you need to use the same value at different options and want to overwrite that via the render URL. Or need some
dynamic options.

To make this work, you need to define those options in an `expression` property of an operation. You can use any 
[expression](#expressions) supported by rokka, which also can be just a stack variable.

One example is a resize & crop stack:


```json
{
  "operations": [
    {
      "name": "resize",
      "options": {
        "mode": "fill"
      },
      "expressions": {
        "width": "$w",
        "height": "$h"
      }
    },
    {
      "name": "crop",
      "expressions": {
        "width": "$w",
        "height": "$h"
      }
    }
  ],
  "variables": {
    "w": 500
    "h": "$w / 2"
  }
}
```

If you call this stack, it will return an image resized and cropped to 500 x 250px. But if you overwrite that variable in a render URL like: `https://org.rokka.io/resizecrop/variables-w-800/abcdef.jpg`,
it would return an image sized 800 x 400px.

Options set via `expressions` will always take precedence over options set via the `options` property.

## Stack expressions for stack options and stack variables

rokka can change stack options based on other parameters dynamically with expressions. A typical usecase is that usually images for high resolution screens don't need a very high jpeg quality setting. With a lower setting, they still look much better than delivering an image in non-high-resolution dimensions, but also aren't that much bigger in file size.

Currently you can't use stack variables or expressions to directly define stack options (like with stack operations options). But you can use them in a stack expression for evaluating, if 
stack options should be defined with other values. 

To apply that on a stack, provide an expression configuration during creation of the stack in the following format:

```json
{
     "operations": [
         {
             "name": "resize",
             "options": {
                 "width": 200,
                 "height": 200
             }
         }
     ],
     "options": {
         "optim.quality": 4
         "autoformat": true
     },
     "expressions": [ {
         "expression": "options.dpr >= 2",
             "overrides": {
                "options": {
                   "optim.quality": 2
                }
             }
         }
     ]
}
```


And then, whenever you add "/options-dpr-2/" to your rokka URL, it will use the lower optim.quality. Eg. `https://org.rokka.io/stackname/somehash.jpg` will return a 200x200 image with a optim.quality of 4, and `https://org.rokka.io/stackname/options-dpr-2/somehash.jpg` will return a 400x400 image with a optim.quality of 2.

You can also change stack variables this way, use the property `variables` instead of `options` within `overrides`.

Expressions are applied from top to bottom and all the matching ones will be applied, the last one applying for a certain option winning.

```bash
curl -H 'Content-Type: application/json' -X PUT 'https://api.rokka.io/stacks/mycompany/stackname?overwrite=true' -d '{
     "operations": [
         {
             "name": "resize",
             "options": {
                 "width": 200,
                 "height": 200
             }
         }
     ],
     "options": {
         "optim.quality": 4,
         "autoformat": true
     },
     "expressions": [ {
         "expression": "options.dpr >= 2",
             "overrides": {
                "options": {
                   "optim.quality": 2
                }
             }
         }
     ]
}'
```

With the PHP client, the code would be the following

```php
use Rokka\Client\Core\Stack;
use Rokka\Client\Core\StackOperation;
use Rokka\Client\Core\StackExpression;

$stack = new Stack(null, 'stackname');
$stack->addStackOperation(new StackOperation('resize', ['width' => 200, 'height' => 200]));
$stack->setStackOptions(['optim.quality' => 4, 'autoformat' => true]);

$e = new StackExpression("options.dpr > 2");
$e->setOptionsOverrides(['optim.quality' => 2]);
$stack->addStackExpression($e);

$stack = $client->saveStack($stack);

print_r($stack);
```


### Expression for detecting the Save-Data HTTP Header 

Some browsers (mainly chrome based ones currently) support the HTTP Client Hint Header "Save-Data". It's supposed to indicate that either the end user wants to save bandwidth because they are on a bandwidth capped connection or the connection is slow and using less bandwidth may help with faster delivery of a webpage. See [this article by Google for more details](https://developers.google.com/web/fundamentals/performance/optimizing-content-efficiency/save-data/).

With rokka you can define a stack expression to apply different stack options when this header is set. For example define a lower image quality or force a DPR of 1, even on retina screens. The config would look like the following (be aware that you need to write `save_data` in the expression and not `save-data`)

```json
{
     "operations": [
         {
             "name": "resize",
             "options": {
                 "width": 200,
                 "height": 200
             }
         }
     ],
     "options": {
         "autoformat": true
     },
     "expressions": [ {
         "expression": "request.headers.save_data == 'on'",
             "overrides": {
                "options": {
                   "optim.quality": 2,
                   "dpr": 1
                }
             }
         }
     ]
}
```

The first time you define an expression for Save-Data, we update your CDN config, so it may take some minutes until it is actually available.

If you want to test it in your desktop browser, you can install a browser extension: [Chrome](https://developer.chrome.com/multidevice/data-compression), [Firefox](https://addons.mozilla.org/en-US/firefox/addon/save-data/). 
