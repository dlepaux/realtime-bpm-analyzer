# realtime-bpm-analyzer-cli

Detect the tempo (BPM) of audio files from the command line, with the
[realtime-bpm-analyzer](https://www.npmjs.com/package/realtime-bpm-analyzer) engine.

**Privacy:** it runs on your computer, makes no network calls and sends no telemetry: your
audio never leaves the machine. Formats the bundled decoders don't read go to your own local
ffmpeg. `npx` itself contacts npm to fetch the package.

```bash
npx realtime-bpm-analyzer-cli song.mp3
```

```text
song.mp3: 128 BPM (tempogram, confidence 0.87)
  candidates: 128, 171, 96
```

Installed (`npm install -g realtime-bpm-analyzer-cli`), the command is
`realtime-bpm-analyzer`. It needs Node.js 22.12 or later.

## Usage

```bash
realtime-bpm-analyzer song.mp3 other.flac           # several files
realtime-bpm-analyzer --json ./music                # every audio file of a folder, as one JSON document
realtime-bpm-analyzer -r --min-bpm 70 --max-bpm 140 ./music
```

| Option            | Meaning                                                        |
| ----------------- | -------------------------------------------------------------- |
| `--json`          | Print one JSON document instead of text                        |
| `-r, --recursive` | Walk sub-folders (up to 32 levels)                             |
| `--min-bpm <bpm>` | Lowest tempo reported (default 90)                             |
| `--max-bpm <bpm>` | Highest tempo reported (default 180, at least 2 × `--min-bpm`). Any range other than 90 to 180 gives `confidence` null |
| `--engine <name>` | `tempogram` (default) or `peaks`. The tempogram searches `--min-bpm`..`--max-bpm` instead of folding into it: from about twice `--min-bpm` a tempo can read half, as over about 179 BPM does by default |
| `-h, --help`      | Show the help                                                  |
| `-v, --version`   | Show the version                                               |

A folder is read one level deep unless `-r` is given, and only files with an audio
extension are picked up. Files are analysed one at a time, in a stable order. A file
that fails is reported and the batch goes on.

Exit codes: `0` when every file was analysed, `1` when at least one failed, `2` for a
usage error.

## Formats

MP3, WAV, FLAC, OGG Vorbis and Opus decode in pure JavaScript and WebAssembly, so
no system tool is needed. M4A/AAC and other formats go through
[ffmpeg](https://ffmpeg.org) when it is on the `PATH` (or set `FFMPEG_PATH`).

Audio that decodes to more than 2048 MB in its first channel (202 minutes at 44.1 kHz) is
refused, not truncated. A file that fits peaks at about 4.2 GB of memory.

The JSON output, the decoders and their licences are described in the
[CLI guide](https://www.realtime-bpm-analyzer.com/guide/cli).

## Programmatic use

The package also exports the function the command runs on each file, for Node.js tools
that want the same decoding (the [MCP server](https://www.npmjs.com/package/realtime-bpm-analyzer-mcp) uses it):

```js
import {analyzeFile, resolveTempoRange} from 'realtime-bpm-analyzer-cli';

const result = await analyzeFile('song.mp3', {tempoRange: await resolveTempoRange(70, undefined)});
// {file, ok: true, bpm, bpmExact, confidence, candidates, engine} or {file, ok: false, error}: it never throws
```

`analyzeFile`'s options are typed `AnalyzeFileOptions`: `tempoRange`, `engine`, `ffmpegPath`,
`signal`, `timeoutMs` and `maxDecodedBytes`. `resolveTempoRange(min, max)` fills a missing bound
with the default, and its promise rejects on an invalid range. `audioExtensions` is the set of
extensions folder mode picks up.

The confidence is the estimated chance the reading is right, calibrated on licence-clean dev
data from 90 to 180 BPM, so inside that range it means the same whichever engine measured it.
`null`: unmeasured, when the tempo is outside 90 to 180 BPM or when the analysis ran on a custom
range, since the calibration ran only on the default one. Also `null` for a `peaks` reading of a
quiet or bass-light file, whose beats the engine found only relative to the file's own level: the
calibration never saw one, and such a file may hold no beat at all.

Need musical key too? [Tessarel](https://tessarel.io/?utm_source=npm&utm_medium=dev_channel&utm_campaign=tessarel_waitlist&utm_content=cli) is a key detection SDK from the same maker, licensed for closed-source commercial products.

## Licence

Apache-2.0. The FLAC, Vorbis and Opus decoders depend on `codec-parser`
(LGPL-3.0), installed unmodified as a separate package.
