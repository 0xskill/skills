# X profile fields

Checked 2027-01-01.

| Field | Published guidance | Source |
| --- | --- | --- |
| Display name | Up to **50 characters**. A handle is a separate field. | [Display name and username](https://help.x.com/en/managing-your-account/change-x-handle) |
| Bio | Up to **160 characters**. | [Customize your profile](https://help.x.com/en/managing-your-account/how-to-customize-your-profile) |
| Header and profile photo | Recommended **1500×500** and **400×400** pixels respectively. | [Customize your profile](https://help.x.com/en/managing-your-account/how-to-customize-your-profile) |
| Cropping | X mentions a possible **60 px** crop at the top and bottom depending on browser and monitor. | [Header troubleshooting](https://help.x.com/en/managing-your-account/common-issues-when-uploading-profile-photo) |

For names and bios the script counts Unicode code points after NFC, including literal
link characters. The cited profile pages give no detailed Unicode algorithm. Leave
room around complex emoji and check borderline cases in the editor.

## Our conservative preview

The tinted edges reserve **90 px** above and below, **480 px** on the left and **100 px**
on the right. The dashed box spans x = 480–1399 and y = 90–409. The pink disk centered at
(230, 480) with radius 198 sketches possible avatar overlap. These are our design choices.
The recommended avatar file size gives no on-screen coordinates. X gives no fixed phone
crop or avatar placement in these sources. Review both desktop and phone previews before use.

## Post text

- [X character counting](https://docs.x.com/fundamentals/counting-characters) gives **280**
  weighted units per standard post, normalized to NFC. Each recognized URL costs **23**.
  An emoji sequence including a skin tone or a joiner costs **2**. Count typed mentions,
  hashtags, spaces and punctuation outside links normally.
- In the [official v3 table](https://raw.githubusercontent.com/twitter/twitter-text/master/config/v3.json),
  U+0000–10FF, U+2000–200D, U+2010–201F and U+2032–2037 cost **1** each. Other code points
  default to **2**, including common Han, kana and Hangul syllables. One LF costs **1**.
  [The parser](https://github.com/twitter/twitter-text/blob/master/js/src/parseTweet.js)
  handles URLs and emoji sequences before ordinary characters.
- [X lists longer posts separately](https://help.x.com/en/using-x/types-of-posts).
  Eligible subscribers can write up to **25,000 characters**. That page gives no separate
  weight table. Subscription access is never assumed.

## Offline counts

The delivered copy uses NFC and LF. Each count covers the text inside one fence.
The working limit here is 280, including for posts with links. The URL recognizer uses
the [official suffix data](https://github.com/twitter/twitter-text/blob/master/conformance/tld_lib.yml)
and follows the [URL parser](https://github.com/twitter/twitter-text/blob/master/js/src/extractUrlsWithIndices.js)
and its [domain handling](https://github.com/twitter/twitter-text/blob/master/js/src/lib/idna.js).
New emoji, uncommon domains or punctuation touching a URL may differ in the live composer.
Prefer the exact supplied URL on its own line. The checker never opens a link.
