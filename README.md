# LOAD SHEDDING

Hillbrow, Johannesburg. Flat 06. Three in the morning. Mom has just sent a voice note.

## Run locally

Extract the whole ZIP and open index.html in desktop Chrome or Edge with WebGL and hardware acceleration enabled. The separately supplied LOAD-SHEDDING.html bundles the same game in one file. Neither version needs a network connection.

If the browser restricts pointer capture or microphone access on local files, open a terminal in this directory, run `python -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/. Windows users can substitute `py` for `python`.

Start at low volume with headphones. The warning screen offers reduced flash before play. It removes the torch cutouts around the face encounter and softens the capture lighting. Sudden faces and sounds remain.

## Phones

Rotate to landscape. Use the left stick to move and drag on the right to look. Run toggles sprint, and crouching cancels sprint. Use the notebook and pause icons at the top right. Switching away or rotating into portrait pauses active play. Tap Resume after returning. The 844 × 390 touch layout, simultaneous gestures, buttons, rotation and background pause were tested in Chromium emulation. Physical phones were not tested.

## Controls

| Input | Action |
| --- | --- |
| WASD, mouse | Walk, look. Arrow keys or mouse drag also look if capture fails. |
| Shift, C | Hold to run, tap C to toggle crouching. Crouch to move and open doors quietly. |
| E | Use the object in the crosshair. Also leave a cupboard or close a keepsake. |
| F | Toggle the phone torch. |
| Q | Throw one of three pieces of glass in the direction you face. It breaks on impact and attracts the hunter. |
| N | Open or close notes, review the floor plan and marks, replay the latest voice note. |
| 0–9 | Enter the four digits at a safe, or click the keypad. |
| Esc or P | Pause. Click Resume to recapture the mouse. |

## Getting through the night

Head down the passage toward the red lamp. The first safe is in the kitchen on the left. Other rooms are identified on the doorframes. Aim at a safe to read its list, then inspect the four keepsakes in the rooms it names. Look on the small tables. Use N to check the order. Enter the digits at the safe and take its key to the north gate. Turn the lock with E. Repeat for the next two locks. Interact once more after the third turn.

The countdown beside your key count is a fictional backup power timer. Each lock takes 4½ minutes to charge, including time spent searching. If you find a key early, keep out of sight until the timer expires. A ringing landline has a red indicator just inside a room by the doorway. Silence it with E before your phone answers and betrays your position, or accept the risk and move away. Amber power banks on the floor by cupboards restore 25 percentage points. You can still search with a dead torch.

## Design decisions

- The first 180 seconds of active play are safe. A silhouette and a brief face can appear during this time. Later, footsteps, breathing and a crossed phone line give you information about risks. The second voice note arrives 125 seconds into the second cycle.
- Three charge cycles give 13½ minutes of minimum active play. Reading, decisions and time spent searching after each release are intended to bring the run to 15–25 minutes. There is no upper time limit. Menus, notes and reading screens freeze the simulation. No progress is saved across page reloads.
- Twelve keepsakes are split across three shuffled combinations with randomized digits. Only the current safe's marks are legible. The hunter uses a 30 cm navigation grid, tracks audible events and pursues at close range. Reusing a cupboard puts it on the hunter's search list. Being caught preserves marks, keys and learned hiding places, with ten seconds of recovery. Restart clears everything.
- Microphone mode defaults to off. Enabling it in Settings requests browser permission. The game samples waveform amplitude in memory and does no speech recognition, recording or uploading. Turning it off, reaching an ending or leaving the page releases the stream. Browser support and environmental noise vary.
- Rendering uses batched static geometry, one shadow-casting torch, a 768 px shadow map and a render width capped at 1440 px. On a slower machine, reduce the browser window size. Desktop keyboard and mouse and landscape touch controls are supported.
- The endings are short narrated-in-text epilogues with distinct sound cues. There are two ordinary choices and one hidden choice.

## Testing and limitations

Chromium was used for local-file rendering, menus, input and gameplay checks. Run the optional tests from this directory with Python, Playwright and Chromium installed (`python -m pip install playwright`, then `python -m playwright install chromium`). Set CHROME to a custom executable path if needed.

- `python test.py` runs three fresh randomized games. It checks navigation and aiming positions, grace, capture, retry, cupboard memory, keepsakes, keypad input, lock timers, the second message and all ending buttons. It positions the camera programmatically and advances the clock between interactions.
- `python survival.py` tests movement and inputs, a simulated microphone and 9,300 accelerated simulation steps including pursuit, calls and repeated capture. The deliberately noisy movement stresses retries. This is not a typical player route.

All three ending paths passed. Physical microphone behaviour, frame rate on an i3 with a GT 1030 and typical human completion time remain unmeasured.

## Credits

Three.js 0.160.0 is bundled locally under MIT. See THREE-LICENSE.txt. The voice notes are original speech generated with OpenAI Sound, embedded in voice.js. All other sound is synthesized with Web Audio. Geometry, title lettering treatment, portrait, skyline, grain and materials are generated by the game. No external asset downloads or music.

<details>
<summary>Ending verification and spoilers</summary>

1. **The fourth key** — open the gate.
2. **Daybreak** — break the key.
3. **No subscriber** — after the first turn, look away from the family portrait on the west passage wall between your room and the bathroom. Return after a face has disappeared. Switch the torch off and interact with the portrait, then choose to give it the phone at the gate.

</details>
