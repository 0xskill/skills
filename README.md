# 0xskill: free agent skills

Ten free agent skills for Claude Code, Codex and Cursor, made and tested by [0xskill](https://0xskill.com).

```sh
npx skills add 0xskill/skills
```

Pick one skill with `--skill`, for example `npx skills add 0xskill/skills --skill youtube-seo-kit`.

`npx skills` needs Node.js 22.20 or later. It installs into the current project; add `-g` to install for every project.

| Skill | What it does | Examples |
| --- | --- | --- |
| `youtube-seo-kit` | Titles, a description with chapters, and tags for one video, written from its transcript | [See it work](https://0xskill.com/skills/youtube-seo-kit) |
| `youtube-script-writer` | A timed, shoot-ready script for a long YouTube video, with cues and a shot list, written from your notes | [See it work](https://0xskill.com/skills/youtube-script-writer) |
| `youtube-transcript-to-shorts` | Finds the Shorts inside your long video from its captions and plans each cut, with optional FFmpeg commands | [See it work](https://0xskill.com/skills/youtube-transcript-to-shorts) |
| `youtube-title-thumbnail-lab` | Ten or more titles, three thumbnail drafts as PNGs and an A/B test plan for one YouTube video. The drafts need the npm package `@resvg/resvg-js` | [See it work](https://0xskill.com/skills/youtube-title-thumbnail-lab) |
| `instagram-caption-hashtag-kit` | Three caption lengths, five hashtags, alt text and a first comment for one post, checked against Instagram's limits | [See it work](https://0xskill.com/skills/instagram-caption-hashtag-kit) |
| `tiktok-hook-generator` | 20 or more hooks for one TikTok, each with the line to say, the on-screen text and the first shot, plus a top three | [See it work](https://0xskill.com/skills/tiktok-hook-generator) |
| `claude-video-prompts` | 23 tested code to video prompts for short clips, from moving titles to narrated Shorts, with a local render to MP4 | [See it work](https://0xskill.com/skills/claude-video-prompts) |
| `watch-video` | Lets Claude look at a video file on your computer: a timed transcript, key frames and answers with timestamps | [See it work](https://0xskill.com/skills/watch-video) |
| `claude-3d-animation` | A short 3D cartoon from one idea: characters with a story, built, animated and rendered by code in Blender on your own computer, with music and sound effects. Needs Blender 5.0 or newer; not an official Blender product | [See it work](https://0xskill.com/skills/claude-3d-animation) |
| `lyric-video-maker` | Your own song and its lyrics as a lyric video: a 3D scene for every line, with the words as things in it, recorded in Chrome on your own computer. Needs FFmpeg and a one-time 1.3 GB download to listen to English singing | [See it work](https://0xskill.com/skills/lyric-video-maker) |

Each skill is plain Markdown with small Node.js or Python scripts, so you can read everything before you install it.

More skills, with the examples they made, are at [0xskill.com](https://0xskill.com/skills).

## Licence

Free to use in your own work, personal or commercial. Reselling, republishing or redistributing the files is not allowed. All rights reserved; see [LICENSE](LICENSE) and the full terms at [0xskill.com/terms](https://0xskill.com/terms).

0xskill is independent of the companies whose products its skills name.
