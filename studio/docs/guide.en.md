# Scene and audio guide

## A new project

From the studio directory, run `npm run new` and note the generated
`rolikN` directory in the parent directory. Edit its `plan.json`.
The empty starter is intentionally invalid until you fill it in. Keep
permitted assets inside that project's `public/` directory and use
relative paths. Each job is local to your machine, not committed to Git.

## JSON contract

The root document contains a `project` object. The executable schema
is in [plan.ts](../src/plan.ts). Unknown fields are rejected.

| Field | Meaning |
| --- | --- |
| concept | audience, objective, premise, arc, artDirection, sound |
| format | portrait, square, feed, or wide |
| fps | 24, 25, 30, 50, or 60 |
| palette | paper, ink, accent (hex colors, 4.5:1 text contrast) |
| scenes | consecutive scenes starting at frame zero |
| audio | local voice, sfx and ambience cues; empty for silence |

Scene intervals are half-open: `from` is included, `to` is excluded.
`hit` is the frame for the visual accent. Allow at least 0.25 seconds
of lead time for a lift or transition and 0.4 seconds for anticipation.
Each scene has a unique id, a narrative beat, a visual plan, a motivation,
a title, a template, a transition, and a motion preset.

Templates:
- **statement:** headline, accent rule, and optional detail.
- **product:** headline and a local image, with optional detail.
- **comparison:** headline and required detail; they are side by side
  in wide video and stack in narrow video.

Motion: still, lift, anticipate. Transitions: cut, fade, wipe.

An optional `speech` object has `line`, `word`, and `at` (absolute frame).
Supply word timing from your transcription or editing process. The word
must appear in the line and fall inside a voice cue, with the hit at most
two frames away. The engine validates the timestamp relationship, not
whether the source recording actually contains the word.

Each audio cue accepts `kind`, `src`, `from`, `to`, `gain`, `purpose`
and `rights`. Its source starts at the beginning of the file; crop
before import when necessary. Use a linear gain greater than zero and
no more than one. The tool rejects music as a cue kind. Label sources
accurately and listen to all audio, because the validator cannot detect
music or ascertain copyright ownership.

## CLI reference

| Command | What it does |
| --- | --- |
| npm run new | create a new local project with a starter plan |
| npm run demo | create a new local project from the silent demo |
| npm run preflight -- rolikN | check plan, asset paths and audio duration |
| npm run studio -- rolikN | open the interactive composition |
| npm run proof -- rolikN | render sample frames to a fresh proof folder |
| npm run render -- rolikN | create a master and run technical QC |
| npm run qc -- rolikN | check an existing master and extract keyframes |
| npm run check | typecheck, unit tests and browser still-render smoke tests |

Preflight checks the declared structure and actual assets. Proof renders
keyframes before encoding. QC looks at decoded frames after encoding, with
a JSON report and the master's SHA-256. Always watch the full result at
normal speed, inspect text and transitions, listen to each source, and
complete the manual review checklist.

The reusable components live in `src/components.tsx`, animation timing
in `src/motion.ts`, templates in `src/templates.tsx`, and audio/visual
sequencing in `src/timeline.tsx`.
