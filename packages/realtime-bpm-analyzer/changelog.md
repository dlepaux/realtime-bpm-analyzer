# Changelog

## [6.3.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v6.3.1...v6.3.2) (2027-01-01)


### Documentation

* say on the npm pages of the library, the CLI and the MCP server where key detection is ([#508](https://github.com/dlepaux/realtime-bpm-analyzer/issues/508)) ([af5533f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/af5533f01468fd25452e5fc526a95b97d544f1e1))

## [6.3.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v6.3.0...v6.3.1) (2026-11-26)


### Bug Fixes

* **clock:** stop booking the start-up queue of clock reports as lost audio ([#478](https://github.com/dlepaux/realtime-bpm-analyzer/issues/478)) ([d6430e3](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d6430e368da01819b03127cf84e90f1dfafaba1e))

## [6.3.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v6.2.2...v6.3.0) (2026-11-17)


### Bug Fixes

* **tempogram:** refuse sample rates under 122.97509238026915 Hz with a RangeError, where its FFT has no bin above DC (RBA-261) ([923a207](https://github.com/dlepaux/realtime-bpm-analyzer/commit/923a2075cf1cc89d296a54a1ef6a6c749c421f30))
* **tempogram:** refuse sample rates under its FFT's floor, 122.97509238026915 Hz, in the library and every port (RBA-261) ([61603fc](https://github.com/dlepaux/realtime-bpm-analyzer/commit/61603fc8cc17b967f303f3f3fbf262bdf10ca593))

## [6.2.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v6.2.1...v6.2.2) (2026-11-17)


### Bug Fixes

* **peaks:** keep RBA-221's level-relative readings out of the calibration fit's samples ([b9b57fa](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b9b57fae51803d3f2152cbcacc2becf2729f0fdb))
* **peaks:** read quiet and bass-light files instead of returning no tempo (RBA-221) ([9ab7612](https://github.com/dlepaux/realtime-bpm-analyzer/commit/9ab761296a6643f668f60ef6379253ba3f8ac354))
* **peaks:** read quiet and bass-light files that returned no tempo, in the library and its four ports (RBA-221) ([b76386a](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b76386aec8f34895cfd766ecbba522fc05c36e91))

## [6.2.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v6.2.0...v6.2.1) (2026-11-17)


### Bug Fixes

* dead README links, and link checks so they are caught ([bdd1be5](https://github.com/dlepaux/realtime-bpm-analyzer/commit/bdd1be5948cbe424be4a6cea5cb8341b97597d99))

## [6.2.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v6.1.0...v6.2.0) (2026-11-16)


### Features

* 6.2, the BPM engine in Java and Python, held to the JS readings by shared conformance vectors ([a040a22](https://github.com/dlepaux/realtime-bpm-analyzer/commit/a040a22eff70aa137050da1bb633d5a1f579592c))


### Bug Fixes

* **analyze:** bound tempoRange deliberately, at a finite max / min and a 32-bit max ([d581be8](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d581be89efa0f6cdb2d12a7de367974e880805dc))
* **analyze:** check the peaks lowpass before the 2 Hz floor, as 6.1.0 ordered its checks ([abc13d7](https://github.com/dlepaux/realtime-bpm-analyzer/commit/abc13d7b803b9194a246cbfceff2f1708141918e))
* **analyze:** refuse a NaN or infinite sample in whole-buffer analysis ([1728bab](https://github.com/dlepaux/realtime-bpm-analyzer/commit/1728bab05ff57804f781232961a29fc61e9ea347))
* **peaks:** refuse a sample rate under 2 Hz instead of hanging ([68e240c](https://github.com/dlepaux/realtime-bpm-analyzer/commit/68e240c59a2b5a426bb7913197ac5972bea0120b))
* refuse peaks under 2 Hz, bound tempoRange, refuse non-finite samples, and pin the edges in the vectors (RBA-260) ([1407ee7](https://github.com/dlepaux/realtime-bpm-analyzer/commit/1407ee7c5d1568bd8ccacf3e14506ad6ebbcdc37))

## [6.1.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.6.1...v6.1.0) (2026-11-16)


### ⚠ BREAKING CHANGES

* **api:** BiquadFilterOptions is now LowpassOption, and getBiquadFilter's and applyLowpass's settings are {frequency, q}.
* carry the exact tempo and the room beat events need in the v6 contract
* the events `bpm`, `bpmStable` and `analyzerReset` are removed. Listen to `reading` for each measurement, and to `statechange` for listening, settling, locked and stopped; `reset()` is a `statechange` with reason `reset`. the `detector` option is removed: use `engine` ('peaks', 'tempogram', or an object with the engine's settings). `continuousAnalysis`, `stabilizationTime`, `muteTimeInIndexes` and `tempogramMode` are gone with it: `engine: {name: 'peaks', restartAfterSeconds}` and `engine: {name: 'tempogram', mode: 'extension'}` replace the ones that still mean something. `analyzeFullBuffer` and `analyzeChannelData` return an OfflineResult (a Reading, or null) instead of an array of Tempo, and take `engine` with the lowpass settings instead of `frequencyValue`/`qualityValue`/`detector`. the fields `threshold` and `count` and the types `Threshold`, `Peaks`, `BpmCandidates`, `Tempo`, `BpmProgress`, `ProcessorInputEvent`, `ProcessorOutputEvent`, `BpmAnalyzerEventMap`, `RealTimeBpmAnalyzerParameters`, `CreateRealtimeBpmAnalyzerOptions`, `Detector`, `TempogramMode` and `AnalyzeFullBufferOptions` are removed: they described the 5.x events. A reading's candidates carry their `relation` to the top tempo instead. `RealTimeBpmAnalyzer` and the `createRealTimeBpmProcessor` alias are removed, and `once()` is replaced by `on(type, listener, {once: true})`; `on()` now returns its unsubscribe function, and `off()` exists. the factory waits for the processor's `ready` and rejects after 5 s without one, so a processor file from 5.x served through `processorUrl` fails at startup instead of staying silent.

### Features

* **analyzer:** expose the tempogram's frame tempo and lead in debug steps ([6186038](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6186038552ab7963f48812829057d7e5f158b6a5))
* **analyzer:** make the tempogram the default engine, realtime and offline ([af1f973](https://github.com/dlepaux/realtime-bpm-analyzer/commit/af1f973df70b29b019b42f257f2342c5e715c73f))
* **analyzer:** report confidence as the chance the reading is right ([e70a4f5](https://github.com/dlepaux/realtime-bpm-analyzer/commit/e70a4f5d8031b7c98750695fbf18fd30cb3baaae))
* **benchmark:** record the raw score beside the calibrated confidence, and add the held-out calibration check ([edc9403](https://github.com/dlepaux/realtime-bpm-analyzer/commit/edc9403b52996e58d9da32f8574224d31b19b250))
* carry the exact tempo and the room beat events need in the v6 contract ([2eaa882](https://github.com/dlepaux/realtime-bpm-analyzer/commit/2eaa8822eeeb8cef0a2619232e3af3f87a5eb795))
* **contract:** version the worklet protocol as major and minor ([27dc828](https://github.com/dlepaux/realtime-bpm-analyzer/commit/27dc8285311616a2047d06cd4bf4ba9c155496a7))
* **kick:** hear a quieter track's kicks within 3.5 s of a drop, and start over after a sample that is not finite ([d458604](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d458604a776fe7897698223de26dddd16d96907d))
* report each kick the live analyzer hears, as a kick event (RBA-243) ([b7d7698](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b7d76985af45bdfffdb13aab536068a2df01fbb7))
* report each kick the live analyzer hears, as a kick event (RBA-243) ([3d2309f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/3d2309f2f54cc28aca580d2af542c41951a44833))
* run both engines through the v6 contract ([07bf5cc](https://github.com/dlepaux/realtime-bpm-analyzer/commit/07bf5ccd80edd52416b63c822c37e4a2cd663a12))


### Bug Fixes

* **analyzer:** anchor reset() on the last message heard, as Firefox froze the output timestamp too ([c393330](https://github.com/dlepaux/realtime-bpm-analyzer/commit/c393330d2d1f74a0367415155488b4466d156b3a))
* **analyzer:** anchor the epoch watchdog on the output clock, not a frozen currentTime ([7971067](https://github.com/dlepaux/realtime-bpm-analyzer/commit/797106792f8375a198eb0a5d99bf5352048f67d7))
* **analyzer:** judge stale epochs by send time, and close the review's contract gaps ([bbb418a](https://github.com/dlepaux/realtime-bpm-analyzer/commit/bbb418aaafded985458fae405f7de3490e44f01c))
* **analyzer:** keep the lock peaks offers while listening ([a767c49](https://github.com/dlepaux/realtime-bpm-analyzer/commit/a767c49b6f5fced72f8cf700fdafdf2333e272c2))
* **analyzer:** keep v6 locks, relocks and failures true under real timing ([980e78f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/980e78ff8dec000da159c20eb032ce28bc7a9a08))
* **analyzer:** read a non-number score as no evidence, and pin the calibration tables to the committed results ([e7c0ba2](https://github.com/dlepaux/realtime-bpm-analyzer/commit/e7c0ba24e335870859d2410975d103c4ac8e8cee))
* **analyzer:** read currentTime while the output timestamp is still zero ([edb98cd](https://github.com/dlepaux/realtime-bpm-analyzer/commit/edb98cda9ea40e4f646083f7d529a7176ace4acf))
* answer the PR review: keep the MCP's queued signal required, and true messages and docs ([516982f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/516982f55fad9e395cda09a1b83349a9ce67541a))
* answer the review of the RBA-228 fixes, so the docs claim no more than CI and the benchmark show ([42cf318](https://github.com/dlepaux/realtime-bpm-analyzer/commit/42cf3182174425375a900d82fd681e079ca0035e))
* **api:** give the lowpass settings one shape, {frequency, q}, typed LowpassOption ([613090e](https://github.com/dlepaux/realtime-bpm-analyzer/commit/613090ec1d4e2100e438f7296b1819e542eaf089))
* **api:** refuse the DOM's detune in the lowpass settings, since it would move the cutoff without a word, and correct the CLI-major rule ([5d51bbc](https://github.com/dlepaux/realtime-bpm-analyzer/commit/5d51bbc56ca80685faaf78b277e11d357b783182))
* **api:** refuse the DOM's Q in the lowpass settings, and tighten the tests that pin them ([ad04f18](https://github.com/dlepaux/realtime-bpm-analyzer/commit/ad04f18922faa5c8dd42f1a05aab4264d37717d8))
* **api:** settle v6's public names and docs before 6.1.0 freezes them ([0101d5c](https://github.com/dlepaux/realtime-bpm-analyzer/commit/0101d5c30097709a467d1f620b96c89d15acf578))
* **benchmark:** judge only this attempt's verdict, and keep held-out values out of the job's log ([ffc12df](https://github.com/dlepaux/realtime-bpm-analyzer/commit/ffc12dfcfed1659416a6bff9a0383d236d8be3bd))
* **benchmark:** judge the held-out check at the shipped hysteresis, and never record a refusal as a fail ([29072aa](https://github.com/dlepaux/realtime-bpm-analyzer/commit/29072aac55c93d0fd25aac212b07a84dee1736e9))
* **benchmark:** name peaks on the peaks reference rows ([c1f0d7b](https://github.com/dlepaux/realtime-bpm-analyzer/commit/c1f0d7b8a925b6173e3e4b3b39ac331d47408948))
* **benchmark:** read 5.5.0's tempogram off its v6 option in the free look ([12107ab](https://github.com/dlepaux/realtime-bpm-analyzer/commit/12107ab0de7a0327ec9eafd25278cbd125b2895f))
* **benchmark:** run the browser cost harness on the v6 processor ([324f974](https://github.com/dlepaux/realtime-bpm-analyzer/commit/324f9749e87d3bdc618d3368eb4c159788430367))
* **build:** give the declaration emit the target the lib already assumes ([f36fbe8](https://github.com/dlepaux/realtime-bpm-analyzer/commit/f36fbe84447747467b60055d662563840959e29e))
* **cli:** let the host alone end the analysis worker, and bound every Node test and CI job (RBA-241) ([ca5d1de](https://github.com/dlepaux/realtime-bpm-analyzer/commit/ca5d1de8e24238597e2bd50722ce4d5a0e2b85e5))
* **confidence:** give null on any custom tempo range, since the tables were fitted only on 90 to 180 ([ad1804d](https://github.com/dlepaux/realtime-bpm-analyzer/commit/ad1804dfa2410018135136710c5c068db0cdda38))
* **confidence:** null on any custom tempo range, and main with [#400](https://github.com/dlepaux/realtime-bpm-analyzer/issues/400) into v6 ([47f488b](https://github.com/dlepaux/realtime-bpm-analyzer/commit/47f488bf50c3ae1a8e8eb15d6ea98df09d90a061))
* **confidence:** say on each range input that another range gives null, and pin a test to a number ([b144b91](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b144b915b33e82fc1e4851c947eacb274f58ec2d))
* **contract:** keep the main thread's protocol minor in the processor ([4e33f31](https://github.com/dlepaux/realtime-bpm-analyzer/commit/4e33f31a391b492ba545f810383d55c443bb8182))
* **engine:** refuse any engine key outside its engine's set, and say the async functions reject ([df57247](https://github.com/dlepaux/realtime-bpm-analyzer/commit/df5724737de739aaf32b0a32e6750304ef92db2c))
* **engine:** refuse unknown engine keys, and the release review's can-follows 1 to 5 (RBA-108) ([b982801](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b982801cccce62c637b50c43188ec03d3d471f0e))
* fold the Show HN audit's fix list into v6 (RBA-228) ([58ed033](https://github.com/dlepaux/realtime-bpm-analyzer/commit/58ed033fec81d90aeedb105ce365d13eb68266d6))
* give v6's lowpass settings one shape, test the Node floor and polish the docs before 6.1.0 (RBA-228) ([06c5e22](https://github.com/dlepaux/realtime-bpm-analyzer/commit/06c5e2262d1b197eca60ccfe1cfe209ed8ace230))
* **kick:** start the kicks over when the input comes back after a gap ([4f0c1df](https://github.com/dlepaux/realtime-bpm-analyzer/commit/4f0c1dfe8b7c3d09d1eab3646cc669df2e01a24d))
* **lowpass:** accept only frequency and q, and name any other key ([6c9d7c3](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6c9d7c3cceb0baaa1398f548541159c012417fbb))
* **lowpass:** refuse a q outside -758 to 770 dB, since outside it Web Audio's 32-bit resonance term is no longer a normal finite float and Chrome renders NaN (RBA-228) ([5b3e365](https://github.com/dlepaux/realtime-bpm-analyzer/commit/5b3e36554b61a0f008c36eb10fc5fa09caef0b9d))
* **packaging:** publish v6's three packages with the README, one bin and a tested Node floor ([799d484](https://github.com/dlepaux/realtime-bpm-analyzer/commit/799d484af8ccce652cac49e8d29a374f0c2802f3))
* **peaks:** fold the exact tempo's window across the octave at the range edges ([6f8d7f5](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6f8d7f5804a9184ffed3cff2ecc8d8dd416ab6d0))
* **processor:** fail on a delivered count that is not a finite number ([a35aff6](https://github.com/dlepaux/realtime-bpm-analyzer/commit/a35aff61cf4ac7a2051c5cd1af551bc436d9bd67))
* **reading:** answer the review: pin null over 180 end to end, and true messages and docs ([49bce71](https://github.com/dlepaux/realtime-bpm-analyzer/commit/49bce71bfb855b195c7872d9e441ca65576429f0))
* **reading:** claim nothing unmeasured about custom ranges, and one reason per refusal ([3076d77](https://github.com/dlepaux/realtime-bpm-analyzer/commit/3076d77470d86ad83fd4998d9e98d6b4d96546a8))
* **reading:** null confidence outside the measured range, and strict options (RBA-108) ([4553c7b](https://github.com/dlepaux/realtime-bpm-analyzer/commit/4553c7b29beee74889a427087e464879e64601b4))
* **reading:** null confidence outside the measured range, and strict options, before v6 freezes ([86e258d](https://github.com/dlepaux/realtime-bpm-analyzer/commit/86e258da13462751156401ec2551623127fed2ae))
* **site:** v6 release fixes: the first-publish runbook, the browser check and the Developers menu (RBA-247) ([b7233e9](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b7233e9e5e362352dd7577706cd785d2f99a92a1))
* **tempogram:** keep reading the tempo after an infinite sample ([cd63cfa](https://github.com/dlepaux/realtime-bpm-analyzer/commit/cd63cfab8f29356228da5571d516f875ec7fee82))
* **v6:** check the lowpass cutoff as the 32-bit float Web Audio stores, so no value slips past the check and is clamped ([c3e7c10](https://github.com/dlepaux/realtime-bpm-analyzer/commit/c3e7c10dc9c920fac3c6da6969455673d3b2023a))
* **v6:** check the lowpass values at the boundary ([1d4949b](https://github.com/dlepaux/realtime-bpm-analyzer/commit/1d4949bd46f91bc1e6c5ac4305c508ec1d3ac033))
* **v6:** name the float32 rounding only when it is what put the cutoff out of range ([48826a7](https://github.com/dlepaux/realtime-bpm-analyzer/commit/48826a7826cec9046fc82a947c938932012cc901))
* **v6:** refuse lowpass values the filter would clamp or ignore, on every path ([b8803b1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b8803b1bad7a53fab58b38b3c2dba17257afeb2e))

## [5.6.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.6.0...v5.6.1) (2026-11-03)


### Bug Fixes

* **analyzer:** peaks bpmStable waits 10 s, exact thresholds, bounded peak lists ([#321](https://github.com/dlepaux/realtime-bpm-analyzer/issues/321)) ([a004780](https://github.com/dlepaux/realtime-bpm-analyzer/commit/a004780b36e7291216c039e77bb8acdeedfdf242))

## [5.6.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.5.0...v5.6.0) (2026-11-02)


### Features

* **analyzer:** follow a live input's clock so lost audio is never marked stable ([#309](https://github.com/dlepaux/realtime-bpm-analyzer/issues/309)) ([d377038](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d377038d09acc416cce36cf8dbf3d1420805c83b))

## [5.5.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.4.0...v5.5.0) (2026-11-01)


### Features

* **cli:** add --detector peaks or tempogram ([8dab6e1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/8dab6e129db685cc4c94368831385533a0b0862f))
* **mcp:** add the detector argument ([8dab6e1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/8dab6e129db685cc4c94368831385533a0b0862f))
* **realtime:** add BpmAnalyzer.input, the node to connect a source to with either detector ([8dab6e1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/8dab6e129db685cc4c94368831385533a0b0862f))
* **realtime:** add tempogramMode 'extension', which refuses any option that would leave those settings, for a browser extension listening to a tab ([8dab6e1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/8dab6e129db685cc4c94368831385533a0b0862f))
* **realtime:** add the opt-in tempogram detector's locked settings, searching 90 to 180 BPM on real-time audio and whole files, where a tempo over 180 reads half ([8dab6e1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/8dab6e129db685cc4c94368831385533a0b0862f))
* **realtime:** opt-in tempogram detector and streaming tempo benchmark ([#285](https://github.com/dlepaux/realtime-bpm-analyzer/issues/285)) ([dfa68fc](https://github.com/dlepaux/realtime-bpm-analyzer/commit/dfa68fcb26c3097a097db00a52d01ae29aead6c5))

## [5.4.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.3.0...v5.4.0) (2026-10-29)


### Bug Fixes

* **site:** stop the navbar from scrolling the page sideways ([#271](https://github.com/dlepaux/realtime-bpm-analyzer/issues/271)) ([9a7e0db](https://github.com/dlepaux/realtime-bpm-analyzer/commit/9a7e0db0ca9838244473feec13971109ca5e877c))


### Features

* **realtime:** report progress toward the first BPM ([#274](https://github.com/dlepaux/realtime-bpm-analyzer/issues/274)) ([d436284](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d43628414ed44c5b7da4b1e849dfaefc455d3652))

## [5.3.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.2.0...v5.3.0) (2026-10-29)


### Features

* **node:** add a realtime-bpm-analyzer/node entry point ([#270](https://github.com/dlepaux/realtime-bpm-analyzer/issues/270)) ([52abfe8](https://github.com/dlepaux/realtime-bpm-analyzer/commit/52abfe8af9d1414b78909e7e1552a71dc6e91f0e))

## [5.2.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.1.0...v5.2.0) (2026-10-29)


### Bug Fixes

* **site:** send a station id instead of the stream URL to analytics ([#267](https://github.com/dlepaux/realtime-bpm-analyzer/issues/267)) ([27f889a](https://github.com/dlepaux/realtime-bpm-analyzer/commit/27f889a950433fc3ed0bef9e0054607d3fbba16f))


### Features

* **site:** explain platform links and offer tab audio in the stream input ([#266](https://github.com/dlepaux/realtime-bpm-analyzer/issues/266)) ([5848078](https://github.com/dlepaux/realtime-bpm-analyzer/commit/584807815a864d8f58df64585df6b8819e4d9117))
* **worklet:** add a processorUrl option to load the processor without blob: ([#268](https://github.com/dlepaux/realtime-bpm-analyzer/issues/268)) ([d626f4a](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d626f4aecc559b39988afd737cae049311664c0f))

## [5.1.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.17...v5.1.0) (2026-10-29)


### Features

* **tempo:** add a tempoRange option and compute a real confidence ([#264](https://github.com/dlepaux/realtime-bpm-analyzer/issues/264)) ([dde581e](https://github.com/dlepaux/realtime-bpm-analyzer/commit/dde581e8bf9478115a41c84b8d5ac01e2dc0a8d1))

## [5.0.17](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.16...v5.0.17) (2026-10-29)


### Bug Fixes

* **deps:** allowlist npm-bundled undici for two new TLS advisories ([#265](https://github.com/dlepaux/realtime-bpm-analyzer/issues/265)) ([543eeb5](https://github.com/dlepaux/realtime-bpm-analyzer/commit/543eeb51762d4faa93178f14d099df1b18d2b6ae)), closes [#262](https://github.com/dlepaux/realtime-bpm-analyzer/issues/262) [npm/cli#10170](https://github.com/npm/cli/issues/10170)
* **deps:** patch undici and zod advisories that turned the audit gate red ([#262](https://github.com/dlepaux/realtime-bpm-analyzer/issues/262)) ([5484ce6](https://github.com/dlepaux/realtime-bpm-analyzer/commit/5484ce68b4d65e81fcfc23ee1b4a0f2a86df8133))
* **site:** tighten the tempo readouts seen on the live pages ([c8558a3](https://github.com/dlepaux/realtime-bpm-analyzer/commit/c8558a3d2b77b9d7338c3748b18f952b94a95033))

## [5.0.16](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.15...v5.0.16) (2026-10-16)


### Reverts

* Revert "chore(deps): update dependency postcss to ^8.5.30 ([#232](https://github.com/dlepaux/realtime-bpm-analyzer/issues/232))" ([28ae9bf](https://github.com/dlepaux/realtime-bpm-analyzer/commit/28ae9bfa941ff4854f92932ab17cc16205861a71))

## [5.0.15](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.14...v5.0.15) (2026-06-18)


### Bug Fixes

* **deps:** patch dev-tooling security advisories ([17760ca](https://github.com/dlepaux/realtime-bpm-analyzer/commit/17760cacaa3147a56d4b42cb80fd8ef1bf57eafb))

## [5.0.14](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.13...v5.0.14) (2026-06-18)


### Bug Fixes

* **microphone:** disable voice-mode filters for mic capture in examples and docs ([1acc160](https://github.com/dlepaux/realtime-bpm-analyzer/commit/1acc1608b630fdb33be894431ebc9437fc78f3b3))

## [5.0.13](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.12...v5.0.13) (2026-05-06)


### Bug Fixes

* **seo:** emit per-page canonical and og:url tags ([4cc34b2](https://github.com/dlepaux/realtime-bpm-analyzer/commit/4cc34b2ebb68e550cc0a263907a53dec676df0ea))
* **seo:** redirect legacy TypeDoc URLs to closest current page ([ba43578](https://github.com/dlepaux/realtime-bpm-analyzer/commit/ba435787262fd3e3b0d7cdaee33be72de33c2cbe))

## [5.0.12](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.11...v5.0.12) (2026-04-22)


### Bug Fixes

* **ci:** raise tsconfig lib to es2018 for Promise.finally ([b68a979](https://github.com/dlepaux/realtime-bpm-analyzer/commit/b68a9791ff629ea49cae2ee0f95a09ef098e79a0))

## [5.0.11](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.10...v5.0.11) (2026-04-22)


### Bug Fixes

* **analyzer:** remove 0 and NaN intervals from identifyIntervals ([bb1cc02](https://github.com/dlepaux/realtime-bpm-analyzer/commit/bb1cc02ebd245546b3c09062d475222ce18c26f4))
* **ci:** run full-project xo in pre-commit to match CI lint ([4056470](https://github.com/dlepaux/realtime-bpm-analyzer/commit/40564706a41360d983056331fb74962981317bb5)), closes [#112](https://github.com/dlepaux/realtime-bpm-analyzer/issues/112) [#113](https://github.com/dlepaux/realtime-bpm-analyzer/issues/113)
* **examples:** release mic tracks on stop in vanilla-microphone ([2f5566d](https://github.com/dlepaux/realtime-bpm-analyzer/commit/2f5566d4fdcc9d7fa0e9fd57b5fb426ba7631a68))
* **processor:** guard analyzeChunk against re-entrant calls ([bcb4dc9](https://github.com/dlepaux/realtime-bpm-analyzer/commit/bcb4dc9313f8f6f7299fd0a9385862eaeb8700e2))
* **processor:** handle reset and stop messages in onMessage ([0ca2573](https://github.com/dlepaux/realtime-bpm-analyzer/commit/0ca2573c9b4f6f84654e7f27472c32944049c9d3))
* **utils:** eliminate per-frame allocation and overshoot in chunkAggregator ([ed1feda](https://github.com/dlepaux/realtime-bpm-analyzer/commit/ed1feda4c6fa8ff62465e80bdfdc86297f9fd43f))

## [5.0.10](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.9...v5.0.10) (2026-04-22)


### Bug Fixes

* **analyzer:** scan full chunk when nextIndexPeaks is stale ([35ab66f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/35ab66ff88106f425cfe3db19541becd093a3355))
* **analyzer:** scan full chunk when nextIndexPeaks is stale ([275bad0](https://github.com/dlepaux/realtime-bpm-analyzer/commit/275bad05a84269a0b79b7cbafc5fc2e84985fbaf))

## [5.0.9](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.8...v5.0.9) (2026-04-22)


### Bug Fixes

* **analyzer:** correct off-by-one in findPeaksAtThreshold skip-forward ([97492cb](https://github.com/dlepaux/realtime-bpm-analyzer/commit/97492cb2f60ac959d685a39010f1290f517e5487))

## [5.0.8](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.7...v5.0.8) (2026-04-22)


### Bug Fixes

* **deps:** patch vite and serialize-javascript advisories ([45b5f92](https://github.com/dlepaux/realtime-bpm-analyzer/commit/45b5f92e7e38b752ab2a93edf90b674edc3033dc)), closes [#148](https://github.com/dlepaux/realtime-bpm-analyzer/issues/148) [#152](https://github.com/dlepaux/realtime-bpm-analyzer/issues/152)

## [5.0.7](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.6...v5.0.7) (2026-04-14)


### Bug Fixes

* **deps:** regenerate package-lock.json to include rolldown for Vite 8 ([42c13c8](https://github.com/dlepaux/realtime-bpm-analyzer/commit/42c13c8511c988fb17bb8634dce727a7daf6dc36))
* **deps:** regenerate package-lock.json to include rolldown for Vite 8 ([5805f9e](https://github.com/dlepaux/realtime-bpm-analyzer/commit/5805f9e08557ee4f8f950cda2835ab1bd5f5fea9))

## [5.0.6](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.5...v5.0.6) (2026-04-11)


### Bug Fixes

* **ci:** use npm ci with committed lockfile for reproducible builds ([969e86f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/969e86ff246e2ca76521ff6b7ef2d7e5de975633))
* **deps:** bump @vitejs/plugin-react to v6 for Vite 8 compatibility ([61f04e2](https://github.com/dlepaux/realtime-bpm-analyzer/commit/61f04e25d8da18915822e86509ec239b6d95978e))
* **deps:** bump Vite plugins to v6 for Vite 8 compatibility in all examples ([f5b7879](https://github.com/dlepaux/realtime-bpm-analyzer/commit/f5b78793a34210d7ee0574d6c59e523bbfa3a770))

## [5.0.5](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.4...v5.0.5) (2026-04-08)


### Bug Fixes

* **deps:** bump basic-ftp from 5.2.0 to 5.2.1 in the npm_and_yarn group across 1 directory ([6e29a45](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6e29a45e992061e43c1db2cb8b1793805a1e03e1))

## [5.0.4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.3...v5.0.4) (2026-04-02)


### Bug Fixes

* **deps:** bump lodash from 4.17.23 to 4.18.1 in the npm_and_yarn group across 1 directory ([503abd0](https://github.com/dlepaux/realtime-bpm-analyzer/commit/503abd0d101a0e26146a8aede24974314a5eeb58))

## [5.0.3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.2...v5.0.3) (2026-04-02)


### Bug Fixes

* **deps-dev:** bump lodash-es from 4.17.23 to 4.18.1 in the npm_and_yarn group across 1 directory ([2f651ef](https://github.com/dlepaux/realtime-bpm-analyzer/commit/2f651efb5266eb4615011a2a955a7d5a8c5bb2fc))

## [5.0.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.1...v5.0.2) (2026-03-26)


### Bug Fixes

* remove explicit download path to prevent dist/dist/ nesting in npm package ([6648525](https://github.com/dlepaux/realtime-bpm-analyzer/commit/66485255f5c48ce09e9dfa1febb6c27394128a28))

## [5.0.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v5.0.0...v5.0.1) (2026-02-15)


### Bug Fixes

* upgrade minor dev dependencies ([f19547b](https://github.com/dlepaux/realtime-bpm-analyzer/commit/f19547b4b559bcc9196a5fcf3f600c78b0a39e0a))

## [5.0.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v4.0.2...v5.0.0) (2025-11-22)


* feat!: replace documentation generation with improvements BREAKING CHANGE: change api with event emitter ([791fb1e](https://github.com/dlepaux/realtime-bpm-analyzer/commit/791fb1ec091cd743093022fd6d97d2334329a5ee))


### Bug Fixes

* ci ([7cf453a](https://github.com/dlepaux/realtime-bpm-analyzer/commit/7cf453ac724b09b78086b4559455da529951ac6a))


### BREAKING CHANGES

* change api with event emitter

# Changelog

All notable changes to this project will be documented in this file.

This changelog is automatically generated by [semantic-release](https://github.com/semantic-release/semantic-release) based on [Conventional Commits](https://conventionalcommits.org/).

---

### [4.0.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v4.0.1...v4.0.2) (2024-03-30)

### [4.0.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v4.0.0...v4.0.1) (2024-03-30)


### Bug Fixes

* add bash interpreter to script ([3e78924](https://github.com/dlepaux/realtime-bpm-analyzer/commit/3e7892420ec2b8ff2fd965c1026e4b4ec574819a))
* replace static skipForwardIndexes to dynamic computation based on sampleRate ([9c478b1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/9c478b1c00dec91ea2304dee34d46cfa016a1680))

## [4.0.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.3.0...v4.0.0) (2024-02-06)


### Features

* **testing-tools:** add testing tools to challenge bpm accuracy ([1899296](https://github.com/dlepaux/realtime-bpm-analyzer/commit/1899296531b32598c62935adc23cdf8de8c27f4f))
* **testing-tools:** cleanup logs ([6ff5615](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6ff5615e87eadef685cb190653a0753e83a62b7b))

## [3.3.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.2.1...v3.3.0) (2024-01-28)


### Features

* **datasets:** add manifest generator for datasets ([dc927c5](https://github.com/dlepaux/realtime-bpm-analyzer/commit/dc927c50f7e3cb83077a1ad0b90dc7b82c6f5638))

### [3.2.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.2.0...v3.2.1) (2023-06-24)


### Bug Fixes

* better generation of processor from build source ([e63d1e0](https://github.com/dlepaux/realtime-bpm-analyzer/commit/e63d1e0048b95363006ba217950249ed9a7ee13e))
* https://github.com/dlepaux/realtime-bpm-analyzer/issues/55 ([f910fa9](https://github.com/dlepaux/realtime-bpm-analyzer/commit/f910fa9c5f95dd79bafa1cf11f30dfde833d67ea))
* remove useless stable bpm concept ([0142d70](https://github.com/dlepaux/realtime-bpm-analyzer/commit/0142d70162492fe7bc7d2bc0468bf3ff5f631703))

## [3.2.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.1.5...v3.2.0) (2023-04-03)

### [3.1.5](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.1.4...v3.1.5) (2023-04-01)


### Bug Fixes

* https://github.com/dlepaux/realtime-bpm-analyzer/issues/49 ([50f0a8b](https://github.com/dlepaux/realtime-bpm-analyzer/commit/50f0a8b917581a8fc1262955773655929f0664d2))

### [3.1.4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.1.3...v3.1.4) (2023-04-01)

### [3.1.3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.1.2...v3.1.3) (2023-03-21)

### [3.1.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.1.1...v3.1.2) (2023-02-12)

### [3.1.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.1.0...v3.1.1) (2023-02-11)

## [3.1.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.5...v3.1.0) (2023-02-11)

### [3.0.5](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.4...v3.0.5) (2023-02-02)

### [3.0.4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.3...v3.0.4) (2023-02-02)

### [3.0.3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.2...v3.0.3) (2023-01-29)

### [3.0.4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.2...v3.0.4) (2023-01-29)

### [3.0.3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.2...v3.0.3) (2023-01-29)

### [3.0.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.1...v3.0.2) (2023-01-28)

### [3.0.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0...v3.0.1) (2023-01-27)


### Features

* **offline-analyzer:** add offline analyzer, this enable the possibility to detect bpm with a browser (event offline) ([f921ad2](https://github.com/dlepaux/realtime-bpm-analyzer/commit/f921ad25ffc0db893d52a1ada728c229f9e3a8fe))

## [3.0.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-10...v3.0.0) (2022-12-01)

## [3.0.0-10](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-9...v3.0.0-10) (2022-11-30)

## [3.0.0-9](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-8...v3.0.0-9) (2022-11-30)

## [3.0.0-8](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-7...v3.0.0-8) (2022-11-30)

## [3.0.0-7](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-6...v3.0.0-7) (2022-11-30)

## [3.0.0-6](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-5...v3.0.0-6) (2022-11-30)

## [3.0.0-5](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-4...v3.0.0-5) (2022-11-30)

## [3.0.0-4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-3...v3.0.0-4) (2022-11-30)

## [3.0.0-3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-2...v3.0.0-3) (2022-11-30)

## [3.0.0-2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-1...v3.0.0-2) (2022-11-30)

## [3.0.0-1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v3.0.0-0...v3.0.0-1) (2022-11-30)

## [3.0.0-0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.6...v3.0.0-0) (2022-11-30)


### Bug Fixes

* jsdoc ([24d2ff6](https://github.com/dlepaux/realtime-bpm-analyzer/commit/24d2ff6f056bf0ba188d0edebf0a629038f03290))

### [2.1.6](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.5...v2.1.6) (2021-11-28)


### Bug Fixes

* use directly src files for package ([884f22f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/884f22f82f3529cc6b8d5f72b69e5b010c4dd5ff))

### [2.1.5](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.4...v2.1.5) (2021-11-28)

### [2.1.4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.3...v2.1.4) (2021-11-28)

### [2.1.3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.2...v2.1.3) (2021-11-28)


### Bug Fixes

* npmignore typo ([3dbff5a](https://github.com/dlepaux/realtime-bpm-analyzer/commit/3dbff5a9db62193565d3d16338b66d957ed5b864))

### [2.1.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.1...v2.1.2) (2021-11-16)


### Bug Fixes

* typo ([94ec477](https://github.com/dlepaux/realtime-bpm-analyzer/commit/94ec4770d67a60eedf41ed6a381ed280bb6dc31a))

### [2.1.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.1.0...v2.1.1) (2021-11-16)


### Bug Fixes

* package.json main ([a80a757](https://github.com/dlepaux/realtime-bpm-analyzer/commit/a80a75727b46a8d141eac63aa41a67f4bb8c1288))

## [2.1.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.0.4...v2.1.0) (2021-11-16)


### Features

* add audio visualization to each example ([06c4f60](https://github.com/dlepaux/realtime-bpm-analyzer/commit/06c4f60a07c1868eab2d91eaaf264d1274a83bf3))
* add frequency bar graph to see microphone input ([523fff1](https://github.com/dlepaux/realtime-bpm-analyzer/commit/523fff12013a333100f53ec8deedfd07de928b53))


### Bug Fixes

* publicPath for github pages ([0231494](https://github.com/dlepaux/realtime-bpm-analyzer/commit/023149482743fdaba2c5776668ec9d1ce7390924))
* publicPath for github pages ([d7a235c](https://github.com/dlepaux/realtime-bpm-analyzer/commit/d7a235cd480b07d96d1f79e26bf7c5ffd3d1a257))
* publicPath for github pages ([c6a273d](https://github.com/dlepaux/realtime-bpm-analyzer/commit/c6a273d439569a10a08427334c195e4aa6750937))
* stop using microphone properly ([c4d8585](https://github.com/dlepaux/realtime-bpm-analyzer/commit/c4d8585eae87f92eb9d938ba3a96399422eb8df2))

### [2.0.5](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.0.4...v2.0.5) (2021-10-19)

### [2.0.4](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.0.3...v2.0.4) (2021-10-18)

### [2.0.3](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v2.0.2...v2.0.3) (2021-10-17)

### [2.0.2](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v1.1.5...v2.0.2) (2021-10-17)


### Bug Fixes

* revert require process ([6db526f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6db526f2f15ca2a50418aa0c809ad1b917f9b488))

### [2.0.1](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v1.1.5...v2.0.1) (2021-10-17)


### Bug Fixes

* revert require process ([6db526f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6db526f2f15ca2a50418aa0c809ad1b917f9b488))

## [2.0.0](https://github.com/dlepaux/realtime-bpm-analyzer/compare/v1.1.5...v2.0.0) (2021-10-17)


### Bug Fixes

* revert require process ([6db526f](https://github.com/dlepaux/realtime-bpm-analyzer/commit/6db526f2f15ca2a50418aa0c809ad1b917f9b488))


### 1.0.5
- Fix bugs
- Optimisations

### 1.0.0
- Analyze in realtime BPM/Tempo on audio/video node
