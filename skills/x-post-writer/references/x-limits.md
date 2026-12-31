# X post length

Checked 2027-01-01. All links below point to X or the official twitter-text project.

## Standard posts

| Item | Rule | Source |
| --- | --- | --- |
| Per post | At most **280** weighted units. Check every member of a thread separately. | [X character counting](https://docs.x.com/fundamentals/counting-characters) and [v3 configuration](https://raw.githubusercontent.com/twitter/twitter-text/master/config/v3.json) |
| Normalization | Count Unicode text after NFC normalization. A decomposed accent may combine with the preceding letter. | [X character counting](https://docs.x.com/fundamentals/counting-characters) |
| Ordinary text | Weight **1** for U+0000–10FF, U+2000–200D, U+2010–201F and U+2032–2037 inclusive. All remaining code points default to **2**, including typical Han, kana and Hangul syllables. The config uses scale 100 and weights 100 and 200. | [v3 configuration](https://raw.githubusercontent.com/twitter/twitter-text/master/config/v3.json) |
| Line breaks | One LF (U+000A) costs **1** by the first range. A blank line between paragraphs uses two LFs and costs **2**. | Derived from [v3 configuration](https://raw.githubusercontent.com/twitter/twitter-text/master/config/v3.json) |
| Emoji | **2** per recognized emoji, including one with skin tone or joined components. Count the sequence once. | [X emoji rules](https://docs.x.com/fundamentals/counting-characters) and [parser](https://github.com/twitter/twitter-text/blob/master/js/src/parseTweet.js) |
| Links | Each recognized URL costs **23**, even a short URL. Count spaces, line breaks and punctuation outside the URL separately. | [X URL handling](https://docs.x.com/fundamentals/counting-characters) and [v3 configuration](https://raw.githubusercontent.com/twitter/twitter-text/master/config/v3.json) |
| Typed text | Manually entered @mentions and hashtags count normally, including the prefix. The script counts all pasted text. | [X special cases](https://docs.x.com/fundamentals/counting-characters) |

## Subscription long posts

The [X Help Center on longer posts](https://help.x.com/en/using-x/types-of-posts) gives eligible
subscribers a maximum of **25,000 characters**. It does not specify a separate weight table
there. Only when explicitly requested, `"limit": 25000` uses the standard weights as a local
estimate. The checker prints a `NOTE` to confirm the result in the composer. A thread alone
does not opt in.

## Scope of the offline check

- The writer converts CRLF or CR to LF **before saving** so both files contain the same line
  breaks. It counts the copy inside each fence. Labels, fences, count lines and `linkReason`
  stay outside it. A visible number in the text counts like other text.
- [twitter-text URL extraction](https://github.com/twitter/twitter-text/blob/master/js/src/extractUrlsWithIndices.js)
  and [domain encoding](https://github.com/twitter/twitter-text/blob/master/js/src/lib/idna.js)
  guide link recognition. The implementation checks encoded labels of up to 63 bytes, the
  parser's 4,096 length test (encoded domain adjustment and scheme allowance), and its
  40-character slug check on explicit t.co links. These are parser details, separate from
  the **23** units charged for a recognized link. The offline suffix list uses the names in
  [the conformance data](https://github.com/twitter/twitter-text/blob/master/conformance/tld_lib.yml).
- The local parser uses Node's Unicode properties and its own URL boundary rules. New emoji,
  unusual joiner sequences, newly delegated domains and punctuation touching links may differ
  from the live composer. Prefer a supplied full URL on its own line. Check ambiguous cases
  in the composer before posting. The script never visits a destination or checks access.
