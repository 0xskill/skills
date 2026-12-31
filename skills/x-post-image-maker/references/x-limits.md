# X image cards

Checked 2027-01-01.

| Item | Published guidance | Source |
| --- | --- | --- |
| Description | Up to **1,000 characters** per image. | [Accessible images](https://help.x.com/en/using-x/picture-descriptions) |
| Photos | **1–4** photos per post when attaching photos. PNG is supported. Photos can be up to **5 MB** each. | [Posting photos](https://help.x.com/en/using-x/posting-gifs-and-pictures) |
| Single photo | X describes full display for a single standard-ratio photo between **2:1 and 3:4**. This does not describe a multi-image grid. | [Posting photos](https://help.x.com/en/using-x/posting-gifs-and-pictures) |

## Our exports

Both canvases fall inside that single-photo range. We chose **1600×900** (16:9) and
**1080×1350** (4:5) pixels. Choose one per post. X does not prescribe these resolutions
on the cited page. The overview is a review sheet. Each pair occupies 756×310 pixels
plus a 40 px outer allowance in each dimension.

The checker uses 5,000,000 bytes per post image and counts Unicode code points in each
NFC description. X gives no specific Unicode counting method for descriptions here.
Keep a margin for complex emoji. Words drawn in the PNG are artwork. The post rules
below apply to accompanying typed copy.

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
