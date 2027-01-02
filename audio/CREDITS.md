# Warbot Hullbreaker audio

## Source and rights

The same source and usage statement applies to **every MP3** enumerated in [sounds.json](sounds.json), including each numbered variation. The source recordings and instrumental performances were generated for Hullbreaker with OpenAI Sound. The effects combine edits of those recordings with custom synthesis, filtering, pitch changes, layering and dynamics processing. The adaptive score uses edited drum, bass, guitar, lead and drone recordings, arranged on a 120 BPM grid. No third-party sample packs, songs, recordings or voice performances were imported.

These are project assets made for use, modification and distribution with Hullbreaker, including its public repository and browser build. The generated material is subject to the account holder’s applicable [OpenAI terms](https://openai.com/policies/terms-of-use/) on output ownership and use. No separate third-party asset licence or attribution requirement was identified. No standalone public sample-library licence is granted here.

## Bank

| Batch | Cues | Files | Use |
| --- | ---: | ---: | --- |
| 1 | 138 | 342 | Combat, rooms, interface, workshop and adaptive score |
| 2 | 90 | 174 | Wreck and arrival events are connected. Map, launch before impact, other environments and mechanical dinosaurs are staged for later features. |
| 3 | 100 | 100 | Provisional mission cues based on the planning list. No automatic downloads. |

Each entry names the files in take order. Effects use 128 kbps MP3 and music uses 160 kbps at 44.1 kHz. Spatial effects are mono. Environments, score and interface cues use stereo. The game uses the MP3s directly. The production archive retains the 24-bit PCM masters separately.

The full first batch occupies 12,527,744 bytes. Combat takes load after the first gesture, with priority for common events and the first take of each sound. Room beds, repair yard and wreck audio load as needed. Existing synthesised effects and music cover missing assets and cold starts. New events without a synthesised equivalent stay silent if unavailable.

## Timing and mix

- For a loop, play the interval in `loop` in seconds, excluding one second of matching audio on each side. The seven combat layers share the same start time and repeat from 1 to 33 seconds. Heat fades in drums and bass above 0.25, drive above 0.55, lead above 0.70 and peak above 0.88. Slow motion switches to its own pulse without resetting the playhead.
- `gain` is the per-event linear level. `bus` routes music to the music slider. `fixed` keeps interface, timed sequences and selected transitions at their authored speed. Spatial loops follow distance, direction and time scale.
- `G.sound(name, position, volume, take)` accepts a one-based take for specific variations such as the indoor and outdoor torpedo, the three loader sizes and combo milestones. Other events rotate through available takes.
- Batch 2 uses the current brief and animation timings. Check them again when final animations land. Batch 3 has one take per cue and provisional lengths. Load a staged cue with `await G.snd.bank.prepare([name])` after audio starts. Trigger one-shots at the event and manage continuous cues in `SoundBank.update`.
- Run `node test/bank.mjs` for list coverage and MP3 headers. Run `node test/audio.mjs` with the test dependencies and Chrome installed for browser playback checks. Set `CHROME_PATH` for another Chromium executable.
