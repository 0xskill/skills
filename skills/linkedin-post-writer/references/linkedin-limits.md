# LinkedIn limits for offline drafts

Checked **2027-01-01** for every entry below. These are ordinary feed posts, member
profiles and company Pages. Ad creative and article specifications have different scopes.
Where a number is unconfirmed, show the count and ask the user to check the editor.

## Feed posts

- [Post and share updates](https://www.linkedin.com/help/linkedin/answer/a528176)
  says “Posts can contain up to 3,000 characters.” This includes posts made as a Page.
  No definition of character, emoji weight, newline rule or fixed “…see more” cutoff
  was found in the post guides. Don't promise where a preview will break.
- **Our counting policy** for text fields is to save LF line breaks, count Unicode
  code points and UTF-16 code units in the exact final text, and compare the larger
  value with the limit. For example, LF counts once in each, 😺 counts as one and
  two respectively. Include spaces, tags and complete URLs. Recount after styling.
  This is a conservative local check. Confirm the pasted version in the editor.
- **Post formatting.** The [post guide](https://www.linkedin.com/help/linkedin/answer/a528176)
  lists options like “Emoji Face icon to add emojis”. It doesn't document bold,
  italics, lists or Markdown rendering for post text. Use plain text. In contrast,
  [Publish articles](https://www.linkedin.com/help/linkedin/answer/a522427) explicitly
  offers “bold or italicize any text, add ordered or unordered lists”. Don't transfer
  the article toolbar to a post.

No universal per-post quantity limit for hashtags, mentions or links was found in
these sources. The relevant advice and behavior, in LinkedIn's words:

| Scope                                                                                                 | Official wording                                                                                                   |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [Hashtags for Pages](https://business.linkedin.com/advertise/linkedin-pages/best-practices), guidance | “Identify 3-5 hashtags that are top of mind for your organization and add them to your posts when relevant.”       |
| [Mentions](https://www.linkedin.com/help/linkedin/answer/a525082)                                     | “Type "@" and then begin typing a name.” “we may limit your ability to mention members you’re not connected with.” |
| [Link entry](https://www.linkedin.com/help/linkedin/answer/a525301)                                   | “Paste the link or type the URL”                                                                                   |
| [Spaces](https://www.linkedin.com/help/linkedin/answer/a525063)                                       | “URLs with spaces in them can't be shared on LinkedIn”                                                             |
| [Shortening after submission](https://www.linkedin.com/help/linkedin/answer/a521889)                  | “When you share a link that's longer than 26 characters, we automatically shorten it once you click Post”          |

## Personal profiles

| Field                            | Evidence and scope                                                                                                                                                                                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Headline                         | **220**. [LinkedIn Sales guide](https://business.linkedin.com/sell/resources/effective-sales-profile) says “headlines can be up to 220 characters”.                                                                                                                                   |
| About                            | **2,600**. The [LinkedIn Talent Blog](https://www.linkedin.com/business/talent/blog/product-tips/linkedin-profile-summaries-that-we-love-and-how-to-boost-your-own) says “2,600 characters max”. [Edit About](https://www.linkedin.com/help/linkedin/answer/a553140) gives no number. |
| Experience title and description | Neither maximum was found in [Manage Experience](https://www.linkedin.com/help/linkedin/answer/a593695). Associations “must be accurately labeled”.                                                                                                                                   |
| First and last name              | No verified maximum for either. [Names allowed](https://www.linkedin.com/help/linkedin/answer/a1337288) refers to “your real or preferred professional name”.                                                                                                                         |
| Skills                           | **100**. [Add and remove skills](https://www.linkedin.com/help/linkedin/answer/a549047) says “You can add up to 100 skills to your profile.”                                                                                                                                          |

[Manage your public profile URL](https://www.linkedin.com/help/linkedin/answer/a542685)
applies to the custom suffix after `/in/`. It specifies “3-100 characters”, excludes
“spaces, symbols, special characters, or the word LinkedIn”, and says “case insensitive”.
You can change it “up to five times within six months”. After the fifth, another six
months must pass before changing it again. Our candidate generator uses a conservative
subset of ASCII letters and digits and excludes LinkedIn anywhere in the suffix. Try
the choices in settings. Syntax alone cannot establish availability.

## Company Pages

- **Name, 100**. [Changing a Page name](https://www.linkedin.com/help/linkedin/answer/a566295)
  says “There is a 100-character limit on the company name.”
  [Page name rules](https://www.linkedin.com/help/linkedin/answer/a1400469) include
  “Must accurately reflect the organization represented by the page” and
  “Can't use any variation of "LinkedIn"”. Check identity and spelling by hand.
- **Tagline**. [Page language fields](https://www.linkedin.com/help/linkedin/answer/a1399484)
  lists “name, description, and tagline”. No verified tagline maximum found.
- **About / Overview description, 2,000**. The [LinkedIn Pages Playbook, p. 8](https://business.linkedin.com/content/dam/lem/business/en/advertise/linkedin-pages/linkedin-pages-playbook.pdf#page=8)
  specifies “company description (250-2,000 characters including spaces)” for publishing
  a Page. Use that ceiling. Flag shorter options for review when creating a Page.
  [Complete your Page](https://www.linkedin.com/help/linkedin/answer/a553372) lists
  “Overview” and “Description” without confirming a minimum for every edit.

## Images

- **Personal background**. [Cover image](https://www.linkedin.com/help/linkedin/answer/a568217)
  lists “1584 (w) x 396 (h) pixels (recommended)”, “JPG or PNG file” and “Lesser than 8MB”.
  [Upload troubleshooting](https://www.linkedin.com/help/linkedin/answer/a549049) says
  “Maximum file size is 8MB.” Stay **below 8 MB** to satisfy both.
- **Avatar overlap**. The [cover guide](https://www.linkedin.com/help/linkedin/answer/a568217)
  says the image “appears behind your profile photo”. The [intro example](https://www.linkedin.com/help/linkedin/answer/a547248)
  shows overlap at the lower left. Neither specifies fixed coordinates, a displayed
  diameter or a safe rectangle. Upload dimensions for a portrait don't measure this
  overlap. Label any reserved margins as our design choices and explain their basis.
- **Company Page**. [Image specifications, Page rows](https://www.linkedin.com/help/lms/answer/a567368)
  give both minimum and recommended cover as “1512 (w) x 256 (h) pixels”. Logo minimum
  “268 (w) x 268 (h) pixels”, recommended “400 (w) x 400 (h) pixels”. Both use
  “PNG or JPEG” with a “maximum size of 3MB”. The same guide recommends minimal
  text and centering important details away from the edges, especially the lower
  right. Covers can be cropped horizontally or vertically on different screens.

## Document posts (often called carousels)

- [Upload and share documents](https://www.linkedin.com/help/linkedin/answer/a519831)
  lists “PPT, PPTX, DOC, DOCX, and PDF” and “cannot exceed 100MB and 300 pages”.
  It requires mixed-size PDF pages to “fit to the same page size”. No specific pixel
  dimensions, orientation, paper size or aspect ratio was found for organic posts.
- [Supported media](https://www.linkedin.com/help/linkedin/answer/a564111) confirms
  “PPT, PPTX” and says “The word count limit is one million words.”
  [Documents API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/documents-api)
  also lists “PPT, PPTX, DOC, DOCX, and PDF”. Use those matching lists despite
  “PPTS” in the [FAQ](https://www.linkedin.com/help/linkedin/answer/a523054), which
  also says “You can only add one document to a post.”
- [Document title](https://www.linkedin.com/help/linkedin/answer/a517910) should be
  “clear, concise, and accurately describe the content”. No numeric title limit found.
  Count it separately and verify it during upload. Don't use an ad headline limit.

## Account access

[User Agreement §8.2, Don’ts](https://www.linkedin.com/legal/user-agreement)
prohibits “Use bots or other unauthorized automated methods to access the Services,
… create, comment on, like, share, or re-share posts”. This kit only prepares local
files. The user reviews, pastes and publishes or saves changes personally.
