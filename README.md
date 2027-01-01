# AI Motion Design Studio

A reproducible, JSON-driven motion-design workflow built with Remotion and
TypeScript. Create short-form video projects with a scene plan, explicitly
timed animation, reusable visual components, and a technical review pipeline.

Designed for creators and developers working with AI coding assistants: the
assistant can produce or refine a structured storyboard, while the studio
validates and renders it. No model API key or cloud account is required.
The studio does not itself generate scripts, transcribe speech, or decide
whether a scene is artistically successful.

## Features

- Four layouts: portrait (1080×1920), square (1080×1080), social feed
  (1080×1350), and landscape (1920×1080).
- Statement, product, and comparison scene templates; cut, fade, and wipe
  transitions; still, lift, and anticipation motion presets.
- Frame-accurate scene planning and optional alignment of visual accents
  with supplied speech timestamps (within two frames).
- Separate narration, sound effects, and ambience cues with local assets.
- Validation of timeline continuity, asset paths, cue duration, palette
  contrast, and safe-area text layout.
- H.264 rendering, keyframe proofs, and FFmpeg-based technical quality
  checks (resolution, frame rate, frame count, audio codec and duration,
  true peak, and SHA-256 of the master).

## Quick start

Requirements: Node.js 24 recommended, npm, FFmpeg and ffprobe on PATH.
Remotion needs a compatible Chromium browser, which its CLI can obtain.

From a checkout of this repository:

```sh
cd studio
npm ci
npx remotion browser ensure
npm run check
npm run demo
```

The demo command prints a new local project name, such as `rolik1`.
Substitute that name in the commands below.

```sh
npm run preflight -- rolik1
npm run studio -- rolik1
npm run proof -- rolik1
npm run render -- rolik1
```

The demo is an original silent, three-scene example. No personal recordings,
production assets, external services, or music are needed. Your own projects
can be created with `npm run new`. The output is stored at
`rolik1/out/rolik1.mp4`, relative to the repository root.
Local production projects and rendered media are ignored by Git.

## Workflow

1. **Plan:** Describe your audience, objective, premise, arc, art direction
   and sound. Add contiguous scenes to `plan.json`.
2. **Validate:** Use absolute frame numbers at the selected FPS. Preflight
   checks the plan and verifies the local assets.
3. **Preview:** Review the composition in Remotion Studio or generate
   still-frame proofs.
4. **Render:** Export an H.264 MP4. Existing masters are never overwritten.
5. **Review:** Inspect decoded keyframes, read the QC report and watch and
   listen to the complete master. Correct any issues before release.

## Documentation

- [English guide to the scene and audio contract](studio/docs/guide.en.md)
- [Complete demonstration plan](studio/examples/demo.plan.json)
- [Russian workflow reference](studio/README.md)
- [Russian design and component catalogue](studio/docs/library.md)

## Contributing

Issues and small, focused pull requests are welcome. Explain the use case,
provide a synthetic example instead of confidential media, and add tests
for any changed validation or animation behaviour. Run `npm run check`
inside `studio` before submitting work.

This is an early-stage tool, not an already widely adopted platform.
The automated checks do not replace editorial review, rights clearance,
speech transcription or visual inspection.

## License

The project's original source and documentation are offered under the
[MIT License](LICENSE). Dependencies have their own terms; in particular
review the [Remotion license](https://www.remotion.dev/docs/license) before
commercial use. The Manrope font is distributed by its own font package
under the SIL Open Font License.
