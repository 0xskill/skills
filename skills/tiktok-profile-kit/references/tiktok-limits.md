# TikTok limits and sources

Checked 2027-01-01. These are separate publishing surfaces. Recheck the fields in
the app before posting. None of the scripts connects to TikTok.
Where the live Help Center served an empty shell, we checked the original TikTok
HTML preserved in Common Crawl CC-MAIN-2025-30. Dates in parentheses identify
those snapshots. Links go to TikTok.

## Video copy

- [Direct Post, video title](https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post)
  allows **2,200 “UTF-16 runes”** for the whole caption. It recognizes #hashtags and
  @mentions separated by spaces or line breaks. [Mentions](https://support.tiktok.com/ja/using-tiktok/messaging-and-notifications/mentions-on-tiktok)
  (2025-07-13) require the recipient's permission. [Controls](https://newsroom.tiktok.com/marking-data-privacy-day?lang=en)
  let people restrict who can mention them, down to nobody. Confirm the account and
  permission in the composer. No verified per-post number for either hashtags or mentions
  in these sources. [Creator guidance](https://newsroom.tiktok.com/5-tips-for-tiktok-creators?lang=en)
  discusses relevance. It gives no guaranteed reach or optimum number.
- [In-app announcement, October 2022](https://newsroom.tiktok.com/inspiring-creativity-with-our-new-editing-tools?lang=en-ZA)
  described **2,200 characters** for video and carousel descriptions then. It gave no
  counting algorithm. The historical video number matches Direct Post. Current app
  parity and the app's unit are unconfirmed. See the later photo guidance below.
- For the video and photo API fields we interpret the unusual term “UTF-16 runes”
  conservatively as UTF-16 code units (JavaScript string length). TikTok gives no
  surrogate-pair example there. Count the saved text, including spaces, LF breaks,
  prefixes and handles. A 😺 costs two units. No fixed first-line cutoff was verified.
  First-line phrase matching and keeping tags together on a separate line are editorial
  checks. Our tag format uses # plus letters, numbers and combining marks, without
  punctuation or spaces. We count distinct tags and honor a supplied brief's ceiling.

## Search

- [Search in TikTok recommendations](https://support.tiktok.com/en/using-tiktok/exploring-videos/how-tiktok-recommends-content)
  (indexed Help Center text) — “How well the content matches your search inquiry, hashtags, and the sound used.”
- [Content Suite for advertisers](https://ads.tiktok.com/help/article/about-tiktok-content-suite?lang=en)
  — “via captions (including tagging a brand's Business Account), hashtags, voiceover (via automatic speech recognition), and text within the video (via optical character recognition).”

No verified general-search promise for repeating a keyword across those three places.

## Photo Mode

- [Making a post](https://support.tiktok.com/hr/using-tiktok/creating-videos/making-a-post)
  (2025-07-11) allows up to **35** photos in the app.
- [TikTok Japan, Photo Mode](https://newsroom.tiktok.com/tiktok-photo-mission?lang=ja-JP)
  describes **2–35** images per carousel and a description up to **4,000 characters**.
  It does not specify a Unicode unit or an in-app title limit.
- [Post or Upload Photos](https://developers.tiktok.com/docs/en/content-posting-api-reference-photo-post)
  accepts up to **35** photo URLs. The title cap is **90** and the description cap
  **4,000**, both in “UTF-16 runes”. The caption file uses these API budgets.
- [Photo requirements](https://developers.tiktok.com/docs/en/content-posting-api-media-requirements)
  list **JPEG or WebP**, up to **1080p** and **20 MB per photo**. PNG is absent from
  that API list. We supply PNG originals and matching JPEGs, with a conservative
  20,000,000-byte ceiling per image. We found no exhaustive organic in-app format,
  aspect-ratio or file-size list. **1080 × 1920 (9:16)** is our portrait design.
- [Auction in-feed ad templates](https://ads.tiktok.com/help/article/tiktok-auction-in-feed-ads?lang=en)
  vary by ad format, dimensions and caption. For these organic slides we reserve
  **200 px top, 440 bottom, 80 left and 180 right** on our own canvas. These are our
  conservative allowances for top controls, description and dots, edge clearance
  and right-side buttons. Preview on a phone. Expanded copy and device crops can vary.

## Profile

The following quotes were read in a browser on the live TikTok Help Center
pages on **2027-01-01**, after the pages rendered.

- [Username length and changes](https://www.tiktok.com/support/faq_detail?id=7581821550156962315)
  — “Your username must contain 2 to 24 characters” and
  “Your username can be changed once every 30 days”.
- [Changing account bio](https://www.tiktok.com/support/faq_detail?id=7096681482017692162)
  — “Bios cannot exceed 80 characters.”

Neither page defines “character”. We conservatively count UTF-16 code units
(JavaScript string length) for usernames, nicknames and bios. A 😺 counts as two.
Keep usernames within **2–24**. Use **80** for bios unless the buyer reports
a higher limit shown in their own Edit profile screen. Record the number and
source and apply that exception only to their account.

- [Username](https://support.tiktok.com/id/getting-started/setting-up-your-profile/changing-your-username)
  (2025-07-11) — letters, numbers, underscores and periods. Never end with a period.
  Changing the username changes the profile URL too. Omit the display @.
  No availability check is possible offline.
- [Nickname](https://support.tiktok.com/da/getting-started/setting-up-your-profile/changing-your-nickname)
  (2025-07-13) — **30 characters**, once every **7 days**.
  [TikTok for Business](https://ads.tiktok.com/business/creativecenter/quicktok/online/tiktok_creative_jumpstart/mobile/en)
  also gives 30. Neither nickname source defines “character”.
- [Website field](https://support.tiktok.com/ja/getting-started/setting-up-your-profile/linking-another-social-media-account)
  (2025-07-11) — at least **1,000 followers** or a **Registered Business Account**.
  See also [business registration](https://ads.tiktok.com/business/library/TTBA_Registration_one_pager_final_ver.pdf).
  Confirm Website is present in Edit profile before directing people there.
