# Warbot Hullbreaker audio

## Source and rights

The same source and usage statement applies to **every MP3** enumerated in [sounds.json](sounds.json), including each numbered variation. The source recordings and instrumental performances were generated for Hullbreaker with OpenAI Sound. The effects combine edits of those recordings with custom synthesis, filtering, pitch changes, layering and dynamics processing. The seven combat layers use edited percussion, bass, down-tuned guitars, low brass and industrial drones on a 120 BPM grid. A four-note brass theme returns in the menu, war map, combat, boss entrance, defeat and victory, with changes in register and pace. Mechanical failures, crowd reactions and the party bomb use the same serious industrial palette. No third-party sample packs, songs, recordings or voice performances were imported.

These are project assets made for use, modification and distribution with Hullbreaker, including its public repository and browser build. The generated material is subject to the account holder’s applicable [OpenAI terms](https://openai.com/policies/terms-of-use/) on output ownership and use. No separate third-party asset licence or attribution requirement was identified. No standalone public sample-library licence is granted here.

## Bank

| Batch | Cues | Files | Use |
| --- | ---: | ---: | --- |
| 1 | 138 | 342 | Combat, rooms, interface, workshop and adaptive score |
| 2 | 90 | 174 | Campaign, launch, wreck, ramming, environmental hazards and mechanical dinosaurs. |
| 3 | 100 | 100 | Includes Gladiator, Patchwork, Labyrinth, Zombie ship, Trojan Horse and Air raid cues. Remaining planned events are staged for future missions. |

Each entry names the files in take order. Effects use 128 kbps MP3 and music uses 160 kbps at 44.1 kHz. Spatial effects are mono. Environments, score and interface cues use stereo. The game uses the MP3s directly. The production archive retains the 24-bit PCM masters separately.

The full first batch occupies 12,527,744 bytes. Combat takes load after the first gesture, with priority for common events and the first take of each sound. Room beds, mission sounds and scene music load as needed. Mechanical synthesis covers missing effects. The exploration drone can start while the other combat layers decode.

## Timing and mix

- For a loop, play the interval in `loop` in seconds, excluding one second of matching audio on each side. The seven combat layers share the same start time and repeat from 1 to 33 seconds. Heat crossfades into drums and bass around 0.25, rhythm guitars at 0.55, riff at 0.70 and brass at 0.88. Slow motion switches to its own pulse without resetting the playhead.
- Bosses use `musPit` after the entrance hit. A scripted `mission.music` loop takes priority, including `musHunt` in Labyrinth. The combat layers keep time underneath. Loud rail shots and large explosions briefly lower the score. Map and yard loops fade out on exit.
- `gain` is the per-event linear level. `bus` routes music to the music slider. `fixed` keeps interface, timed sequences and selected transitions at their authored speed. Spatial loops follow distance, direction and time scale.
- `G.sound(name, position, volume, take)` accepts a one-based take for specific variations such as the indoor and outdoor torpedo, the three loader sizes and combo milestones. Other events rotate through available takes.
- The four launch cues follow the flight clock so skipping the cinematic bypasses the remaining sounds. Batch 3 has one take per cue. Timings for unbuilt missions remain provisional. Load a staged cue with `await G.snd.bank.prepare([name])` after audio starts. Trigger one-shots at the event and return continuous cues from the mission’s `loops()` method.
- Run `node test/bank.mjs` for list coverage and MP3 headers. Run `node test/audio.mjs` with the test dependencies and Chrome installed for browser playback checks. Run `node test/audio-bank.mjs` to decode every take. After packing, run `node test/audio-bank.mjs packed` for the browser packs. Set `CHROME_PATH` for another Chromium executable.
