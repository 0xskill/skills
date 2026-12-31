# X calendar copy

Checked 2027-01-01.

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

The optional standalone `count-posts.mjs` utility takes a separate writer JSON with three
alternatives or one thread. Its explicit `limit: 25000` mode estimates with ordinary weights.
Use `check-calendar.mjs` for calendar files. It checks each row separately at 280.
