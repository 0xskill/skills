# 0xskill: free agent skills

Twenty-six free agent skills for Claude Code, Codex, Cursor and Antigravity, made and tested by [0xskill](https://0xskill.com).

```sh
npx skills add 0xskill/skills
```

Pick one skill with `--skill`, for example `npx skills add 0xskill/skills --skill youtube-seo-kit`.

`npx skills` needs Node.js 22.20 or later. It installs into the current project; add `-g` to install for every project.

In Claude Code you can also install all twenty-six as one plugin:

```
/plugin marketplace add 0xskill/skills
/plugin install free-skills@0xskill
```

| Skill | What it does | Examples |
| --- | --- | --- |
| `youtube-seo-kit` | Titles, a description with chapters, and tags for one video, built on phrases checked against YouTube's search suggestions. The check needs network access | [See it work](https://0xskill.com/skills/youtube-seo-kit) |
| `youtube-script-writer` | A timed, shoot-ready script for a long YouTube video, with cues and a shot list, written from your notes | [See it work](https://0xskill.com/skills/youtube-script-writer) |
| `youtube-transcript-to-shorts` | Finds the Shorts inside your long video from its captions and plans each cut, with optional FFmpeg commands | [See it work](https://0xskill.com/skills/youtube-transcript-to-shorts) |
| `youtube-title-thumbnail-lab` | Ten or more titles, three thumbnail drafts as PNGs and an A/B test plan for one YouTube video. The drafts need the npm package `@resvg/resvg-js` | [See it work](https://0xskill.com/skills/youtube-title-thumbnail-lab) |
| `instagram-caption-hashtag-kit` | Three caption lengths, five hashtags, alt text and a first comment for one post, checked against Instagram's limits | [See it work](https://0xskill.com/skills/instagram-caption-hashtag-kit) |
| `instagram-reel-script-writer` | A Reel script you can film today: hook options, a beat sheet timed to the second, a shot list and the caption | [See it work](https://0xskill.com/skills/instagram-reel-script-writer) |
| `instagram-carousel-builder` | Designs an Instagram carousel slide by slide and draws it as PNGs ready to upload, with caption and alt text. Needs Chrome, Edge, Chromium or Brave on your computer | [See it work](https://0xskill.com/skills/instagram-carousel-builder) |
| `instagram-content-calendar` | Two to four weeks of dated Instagram posts, each with its complete caption, exported to your calendar app | [See it work](https://0xskill.com/skills/instagram-content-calendar) |
| `tiktok-hook-generator` | 20 or more hooks for one TikTok, each with the line to say, the on-screen text and the first shot, plus a top three | [See it work](https://0xskill.com/skills/tiktok-hook-generator) |
| `tiktok-script-writer` | A timed TikTok script to film from: an opening with alternates, a beat sheet with shots and voiceover, and the caption | [See it work](https://0xskill.com/skills/tiktok-script-writer) |
| `tiktok-app-marketing-kit` | Angles, hooks, UGC-style scripts, carousels and a dated two-week plan for marketing an app on TikTok, with posts to boost | [See it work](https://0xskill.com/skills/tiktok-app-marketing-kit) |
| `tiktok-trend-remix-planner` | Turns a TikTok trend you describe into 3 to 5 versions for your niche, each storyboarded and checked for safety | [See it work](https://0xskill.com/skills/tiktok-trend-remix-planner) |
| `tiktok-caption-hashtag-kit` | Three captions for one TikTok video, each with a search phrase in its opening line, hashtags and a character count checked by a script | [See it work](https://0xskill.com/skills/tiktok-caption-hashtag-kit) |
| `tiktok-profile-kit` | Eight or more username ideas, three nicknames with matching bios and a website line for a TikTok profile, with every length checked by a script | [See it work](https://0xskill.com/skills/tiktok-profile-kit) |
| `tiktok-slideshow-maker` | Turns notes into a TikTok photo post: 1080×1920 slides as PNG and JPEG, an overview, a margin preview and a counted title and description. Needs the npm packages `@resvg/resvg-js`, `fontkit` and `jpeg-js` | [See it work](https://0xskill.com/skills/tiktok-slideshow-maker) |
| `x-post-writer` | One post for X in three takes, or a thread, with a weighted character count for every post checked by a script | [See it work](https://0xskill.com/skills/x-post-writer) |
| `x-post-image-maker` | Turns a line or a thread into PNG cards for X in two sizes, with alt text and an overview sheet, in four looks or your brand colours. Needs the npm packages `@resvg/resvg-js` and `fontkit` | [See it work](https://0xskill.com/skills/x-post-image-maker) |
| `x-profile-kit` | Three display names and bios, a pinned post and a 1500×500 header for an X profile, in a pattern and palette you pick or your brand colours. Needs the npm packages `@resvg/resvg-js` and `fontkit` | [See it work](https://0xskill.com/skills/x-profile-kit) |
| `x-content-calendar` | Two weeks of finished X posts with counts, as Markdown, a CSV and an ICS file for your calendar app | [See it work](https://0xskill.com/skills/x-content-calendar) |
| `linkedin-post-writer` | One idea or article as three LinkedIn posts, each with a character count checked by a script, and a plain copy of any bold lettering you ask for | [See it work](https://0xskill.com/skills/linkedin-post-writer) |
| `linkedin-profile-kit` | Five headlines, two About sections, an Experience entry and public URL ideas for a LinkedIn profile, or taglines and descriptions for a company Page, with every length checked by a script | [See it work](https://0xskill.com/skills/linkedin-profile-kit) |
| `linkedin-banner-maker` | Three LinkedIn banners as PNGs, 1584×396 for a profile or 1512×256 for a company Page, with an overview and a preview of where the photo or logo may sit, in patterns and a palette you pick or your brand colours. Needs the npm packages `@resvg/resvg-js` and `fontkit` | [See it work](https://0xskill.com/skills/linkedin-banner-maker) |
| `linkedin-carousel-maker` | Turns notes or an article into a LinkedIn document post: one PDF with a PNG of each page, an overview and a counted title, post and page transcript. Needs the npm packages `@resvg/resvg-js` and `fontkit` | [See it work](https://0xskill.com/skills/linkedin-carousel-maker) |
| `claude-video-prompts` | 23 tested code to video prompts for short clips, from moving titles to narrated Shorts, with a local render to MP4 | [See it work](https://0xskill.com/skills/claude-video-prompts) |
| `watch-video` | Lets Claude look at a video file on your computer: a timed transcript, key frames and answers with timestamps | [See it work](https://0xskill.com/skills/watch-video) |
| `lyric-video-maker` | Your own song and its lyrics as a lyric video: a 3D scene for every line, with the words as things in it, recorded in Chrome on your own computer. Needs FFmpeg and a one-time 1.3 GB download to listen to English singing | [See it work](https://0xskill.com/skills/lyric-video-maker) |

Each skill is plain Markdown with small Node.js or Python scripts, so you can read everything before you install it.

More skills, with the examples they made, are at [0xskill.com](https://0xskill.com/skills).

## Licence

The twenty-three YouTube, Instagram, TikTok, X and LinkedIn skills are released under the [MIT License](LICENSE): use, copy, change and share them, commercially too, as long as the copyright and licence notice stays with them. Our name, our logo and the examples on [0xskill.com](https://0xskill.com) are not covered by it.

Three skills are not under MIT: `claude-video-prompts`, `watch-video` and `lyric-video-maker`. You may use them in your own work, personal or commercial, but not resell, republish or redistribute their files; see [LICENSE-VIDEO-SKILLS](LICENSE-VIDEO-SKILLS).

0xskill is independent of the companies whose products its skills name.
