---
layout: home
title: Realtime BPM Analyzer Documentation
titleTemplate: false
description: Guides, API reference and examples for realtime-bpm-analyzer, the open-source library that reads the tempo of a file, a microphone or a stream.

hero:
  name: Realtime BPM Analyzer
  text: Library documentation
  tagline: Read the tempo of a file, a microphone or a stream in the browser, with no dependencies and full TypeScript types.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Examples
      link: /examples/basic-usage
    - theme: alt
      text: API reference
      link: /api/

features:
  - title: Live audio
    details: Follow a playing track, a microphone or a stream with an AudioWorklet, and know when the tempo locks.
    link: /guide/realtime-bpm-detection
  - title: React
    details: useBpm, a typed hook for a file, the microphone or a stream, with a cleanup that is safe in StrictMode.
    link: /guide/react-bpm-hook
  - title: Node.js, Deno and Bun
    details: Read the tempo of decoded samples outside the browser, one file or a whole folder.
    link: /guide/node
  - title: Command line and MCP server
    details: Read the BPM of the files on your computer from a terminal, or let an AI assistant do it.
    link: /guide/cli
  - title: Python, Java, Kotlin, C# and Swift
    details: Ports of the same analysis for decoded samples, held to the same readings by shared conformance vectors.
    link: /guide/python
  - title: Coming from version 5
    details: What replaced each option, event and type, with the code before and after.
    link: /guide/migration-v6
---

## Install

```bash
npm install realtime-bpm-analyzer
```

## Read the tempo of a playing track

```typescript
import { createRealtimeBpmAnalyzer } from 'realtime-bpm-analyzer';

const audioContext = new AudioContext();
const analyzer = await createRealtimeBpmAnalyzer(audioContext);

const track = document.getElementById('audio') as HTMLAudioElement;
const source = audioContext.createMediaElementSource(track);

// The analyzer's input holds whatever its engine needs in front of it
source.connect(analyzer.input);
source.connect(audioContext.destination);

analyzer.on('reading', ({ bpm }) => console.log('Current BPM:', bpm));
analyzer.on('statechange', ({ to }) => {
  if (to.status === 'locked') console.log('Locked BPM:', to.reading.bpm);
});
```

## Read the tempo of a whole file

```typescript
import { analyzeFullBuffer } from 'realtime-bpm-analyzer';

const audioContext = new AudioContext();
const arrayBuffer = await (await fetch('/song.mp3')).arrayBuffer();
const buffer = await audioContext.decodeAudioData(arrayBuffer);
const reading = await analyzeFullBuffer(buffer);
console.log('BPM:', reading?.bpm ?? 'no tempo found');
```

[Getting started](/guide/getting-started) goes through both, and the microphone. To find the BPM of a
song without writing code, use the [free BPM tools](https://www.realtime-bpm-analyzer.com/).
