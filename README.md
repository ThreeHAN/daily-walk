# Daily Walk

A static habit tracker with profiles, a customizable pixel-art traveler, town-help
progression, a people index, leaderboard, and world exploration.

## Run locally

For development with automatic browser refresh:

```sh
npm install
npm run dev
```

Open <http://127.0.0.1:8123/>.

The development command watches Sass, the React source, and the app files.
Saving HTML, CSS, JavaScript, JSX, or SVG changes rebuilds as needed and reloads
the browser. React hot component state is not used.

### Inspect Zustand state

Install the Redux DevTools browser extension and open its panel to select the
`Daily Walk` instance. When opening the site directly from a file, allow the
extension access to file URLs in the browser's extension settings. No extension
is required to run the app.

The DevTools connection shows transient React snapshots, not the authoritative
saved game state. Entries are labeled by the changed store section; globe animation
frames are omitted. Inspection and export are supported, but replay, editing, and
time travel are disabled because snapshots contain callbacks and classic scripts
still own game state. Snapshots can include profile and journal data; treat exported
DevTools history as private.

### A note for Declan

`npm run dev` is like starting your app's workshop. It opens a local web server
for Daily Walk and starts a helper that watches your files for changes. Keep the
terminal running while you work, then open <http://127.0.0.1:8123/> in your
browser.

Whenever you save an HTML, JavaScript, JSX, SVG, or Sass change, the helper notices
and refreshes the browser for you (or updates the CSS directly). That is called
**live refresh**. It means you can change one thing, save it, and immediately see
what happened instead of manually refreshing every time. Make small changes and
save often—it's one of the best ways to learn, experiment, and catch mistakes
quickly. To stop the workshop, press `Ctrl+C` in the terminal.

You can still open `index.html` directly or serve the folder with a normal
static server for a production-like run.

## Publish on GitHub Pages

In the repository's **Settings > Pages**, set **Build and deployment > Source**
to **GitHub Actions**. Push the workflow to `main` to deploy; subsequent pushes
to `main` deploy automatically. You can also run **Deploy to GitHub Pages**
manually from the Actions tab. Four parallel Playwright shards each build and
test the unconfigured app, while a separate job builds the published bundle.
Deployment waits for the build and every test shard to pass.

Once the deployment succeeds, the site should be available at
<https://threehan.github.io/daily-walk/>. Profiles are stored locally; Supabase
sign-in (currently Google and YouVersion) enables synchronization between devices.

## Project structure

```text
.
├── index.html
├── package.json
├── vite.react.config.mjs
└── assets
    ├── css
    │   └── styles.css
    ├── scss
    │   ├── main.scss
    │   └── partials
    │       ├── _accounts.scss
    │       ├── _collection.scss
    │       ├── _dashboard.scss
    │       ├── _foundation.scss
    │       ├── _habits.scss
    │       ├── _leaderboard.scss
    │       ├── _navigation.scss
    │       ├── _pixel.scss
    │       ├── _planets.scss
    │       └── _town.scss
    ├── react
    │   ├── app.jsx
    │   ├── app-shell.jsx     # Page containers and shared navigation root
    │   ├── app-store.js      # Shared transient React and classic-script state
    │   ├── auth              # Onboarding, sign-in, and profile sync
    │   ├── habits            # Dashboard, habits, water, and journal
    │   ├── leaderboard
    │   ├── navigation
    │   ├── profile           # Profile and wardrobe
    │   ├── progress          # Levels and streak celebration
    │   ├── shared            # Shared React helpers
    │   ├── tutorial
    │   └── world             # Town, people, and travel
    └── js
        ├── app.js
        ├── generated
        │   └── react-ui.js
        ├── core
        │   ├── accounts.js
        │   ├── runtime.js
        │   ├── state.js
        │   └── storage.js
        ├── features
        │   ├── buddies.js
        │   ├── buddy-art.js
        │   ├── buddy-render.js
        │   ├── collection.js
        │   ├── habits.js
        │   ├── pets.js
        │   ├── profile.js
        │   ├── town-data.js
        │   ├── town-progress.js
        │   ├── town-scene.js
        │   ├── town.js
        │   ├── tutorial.js
        │   └── world-map.js
        └── ui
            ├── icon-art.js
            └── icons.js
```

- `index.html` contains the app mount and remaining screen templates.
- `assets/scss/` contains the editable Sass source, split into ordered feature
  partials.
- `assets/css/styles.css` is generated from Sass and remains the stylesheet
  loaded by Chrome and other browsers.
- `assets/react/` groups React components and their supporting modules by feature.
  `app.jsx` exports their render bridges to the classic scripts.
  Their generated classic script,
  `assets/js/generated/react-ui.js`, is checked in so the site also works
  directly from `index.html`. The bundle includes the MIT licenses for React,
  React DOM, Scheduler, and Zustand.
- `assets/js/app.js` is the final bootstrap and bridges dashboard state and
  actions to React. It calls feature initializers once, after
  classic scripts and the React bundle have loaded, before the first save and
  render; the tutorial initializes after icon hydration. The legacy app remains
  the owner of persisted game state.
- `assets/js/core/` contains application state, shared UI helpers, profile
  storage, account UI, and leaderboard logic.
- `assets/js/features/` contains the habits, profile, buddy, collection,
  streak, town, globe, and graduation feature code.
- `assets/js/features/habits.js` handles habit completion, rewards, group
  progress, and the habit editor.
- `assets/js/features/town-data.js` defines towns, dialogue, and rewards.
- `assets/js/features/town-scene.js` draws the town and creates its cast.
- `assets/js/features/town.js` handles walkers, companions, sleep, and interactions.
- `assets/js/features/world-map.js` handles the globe and travel.
- `assets/js/features/town-progress.js` handles town and planet progression.
- `assets/js/features/buddies.js` defines appearance options and legacy kinds;
  `buddy-art.js` contains legacy artwork, and `buddy-render.js` renders people
  and defines pets.
- `assets/js/features/pets.js` handles pet unlocks and rendering.
- `assets/js/features/tutorial.js` implements the guided introduction.
- `assets/js/ui/icon-art.js` contains shared SVG icon artwork;
  `icons.js` handles icon lookup and hydration.
- `assets/svg/pets/` contains pet SVG assets.
- `assets/svg/level-titles/` contains the supplied artwork for the ten level titles.
- `assets/fonts/tiny5/` contains the Tiny5 pixel font and its SIL Open Font
  License. Tiny5 is copyright 2022–2024 The Tiny5 Project Authors
  ([project](https://github.com/Gissio/font_tiny5)).
- `tests/` contains browser tests for habits, profiles, pets, and town progression.

The scripts in `index.html` are classic scripts loaded in dependency order.
Keep that order when moving code, and update the version in a changed script's
URL so browsers do not use a stale cached copy. The React root uses the shared
`createRoot` helper in `assets/react/shared/react-root.js`, which marks its
container with `data-react-root`. Legacy icon hydration and text replacement
skip marked subtrees except explicitly marked legacy-owned areas such as the
town walkers. Legacy code also updates
shell transition classes, plus the guided tour's
temporary highlights, profile and wardrobe transitions, town building wobble,
and streak flame animation.

The app shell in `assets/react/app-shell.jsx` renders the page containers,
dashboard, buddy widget, bottom navigation, add-habit button, leaderboard, toast,
visual effects, profile, world map, travel overlay, buddy dialogs, People index,
habit editor, celebrations, and World status, scenery, counters, action and
completion cards, daily verse, and guided tour under one root. Overlay containers
are rendered by their feature components, remain mounted, and keep their
visibility and transition classes under legacy control except the world map,
travel overlay, buddy dialogs, People index, habit editor, profile screen, and
streak, level-up, and graduation celebrations, and guided tour, whose visibility
is React-controlled. React also controls the travel background and streak tier class.
The graduation screens, legendary effects, new buddy name draft, and the
currently hidden graduation card render in React. React and Zustand manage chest
selection and reveal timing, cancelling pending reveals when graduation closes
or restarts; town logic retains chest rolls, artwork, effects, rewards, and
saved-state changes. The name draft resets when graduation restarts and blank
names default to Buddy.
The town scene component owns its container, current-town marker, sleep
visibility, and night styling. Town logic still computes day and night and
animates the legacy-owned walkers; guided-tour highlights remain independent.
Onboarding uses a body-level portal to escape the normally hidden profile screen.
The Zustand store in `assets/react/app-store.js`
owns the current page and transient React snapshots; the page selection
starts on Habits and is not saved. React shows
the selected page, and the navigation and add-habit button subscribe to it,
while `habits.js` retains swipe navigation and screen effects.
Navigation buttons stay mounted across page changes so the guided tour can
retain its target and temporary highlight.
The guided tour card is part of the app shell. React and Zustand control its
visibility and the body's tour-open class; its classic controller retains step
transitions, spotlight positioning, interaction gating, and completion.

The dashboard buddy widget is part of the app shell, including its avatar,
streak badge, and message. React and Zustand manage message visibility,
dismissal, fade timing, buddy hops, and streak badge pulses; legacy dashboard
and collection logic still supply the artwork, streak, encouragement content,
and celebration actions.
The habit editor's visibility and backdrop dismissal are controlled through
React and Zustand. Its draft survives unrelated updates and is reset each time
the editor opens; legacy habit logic saves the new habit.
Toast notifications, floating XP, and confetti are part of the app shell,
preserving their stacking order. Profile logic retains toast animation restart
and dismissal timing. Legacy logic supplies effect positions and removes each
XP reward after one second and each confetti burst after 900 milliseconds.

The app shell's daily verse card uses the YouVersion JavaScript SDK and TanStack Query
to retrieve the daily selection and its NIV text, with current version attribution.
Successful requests are cached in memory per local calendar date; opening a town
refreshes the date. Town logic reads the same query cache for traveler speech.
Loading, missing configuration, or API failures show a clearly labeled local
verse instead; failures offer a Retry button. Clicking or keyboard-activating
the card opens its passage through a Bible.com link in the YouVersion Bible app
when the device supports app links, or on the website otherwise. Website links
open in a new tab so Daily Walk stays open. API verses link to NIV; local
fallback verses link to their matching KJV passages. The traveler's automatic
daily verse greeting is unchanged. Verse retrieval does not modify profile storage.
The source/fallback notice and copyright attribution render in a smaller, muted
footer at the end of the World page, below its progression cards.
The World status and its animated counters are children of the app shell, with
the scene between them. Town logic supplies the current town, progress, and
counts when the World page opens; explicit refreshes restart the counters.
The World action and town-completion cards are children of the app shell.
Town logic supplies their snapshots and actions, including updated counts and
rewards, and opens the existing world map when the player chooses the next town.
The leaderboard summary, cards, and friend-code and restore controls are
children of the app shell. Account logic supplies their snapshots and actions;
explicit leaderboard refreshes reset pending removal confirmations as before.
Dashboard profile, index, reset, and add-habit controls render in React. The
profile button receives the same traveler artwork and pet from the legacy
appearance renderer. Dashboard components are children of the app shell; legacy
bridges update their transient snapshots in the shared store without remounting
the page or changing persisted game state.
The User Profiles card, its save status, profile list, and backup controls
render in React while account logic remains responsible for status updates,
storage, and validation.
Buddy details and stats dialogs, including their contents, visibility, and
dismissal controls, are part of the app shell and use transient Zustand state.
Town logic still supplies their data and controls refresh timing.
The People index's visibility and dismissal are controlled through React and
Zustand. Its search remains intact during data and page updates and resets when
the index is reopened.
The town scenery is a child of the app shell; town logic supplies biome artwork,
buildings, and day/night shading. Shading updates preserve bird animations while
explicit scene redraws refresh buildings. Walkers and companions remain managed
by the town animation loop.
The world-map dialog, globe, and town list are part of the app shell. Zustand
owns map visibility, while globe logic supplies projected land and town positions
and retains its pointer and animation loops. Separate transient snapshots keep
globe frames from rerendering the town list and preserve the map controls and
guided tour target.
The travel overlay, including its landscape, balloon, and destination text, is
part of the app shell. Zustand owns its visibility and destination background;
world-map logic supplies the destination and retains the overlay timing and town
transition.
The streak and level-up overlays use Zustand visibility and are part of the app
shell. Collection and profile logic retain celebration timing, flame animation,
and dismissal effects;
the streak Continue button stays mounted for the guided tour, and reopening the
streak overlay restarts its counter and week animation.

The full-screen profile view uses Zustand visibility and opens over the current page. Its always-visible
Back button returns from a section to the profile menu, then closes the profile;
Done also closes the main menu.
Its scrollable content remains centered on wider screens, except for the
edge-to-edge wardrobe. The app shell renders the profile screen's header and section
layouts, including the menu, info, wardrobe, and levels-and-rewards views.
Each section remains mounted while React controls which is visible. The three
traveler previews, pets, User Profiles card, and sign-in are children of the
profile shell and retain their state and DOM across unrelated updates. Startup
still renders above the app through a portal, and the sign-in and sync hooks stay
mounted while profile sections change. The profile shell initializes before the
account controls.
The shell controls which existing profile view is
visible; legacy code supplies avatar artwork and owns account actions.
`profileBridge` supplies current profile snapshots and actions to the profile
UI on explicit refreshes. `refreshProfile` prepares each view through the bridge
and sends its data and navigation together to `renderProfile` in one synchronous
shell update. Data preparation does not save or trigger visual effects; pet
unlock recording and post-render effects remain in the legacy refresh/actions.
The existing state owner, save logic, and sync remain
authoritative. Profile logic supplies level-up rewards and controls the
celebration's timing and dismissal. The wardrobe panels receive their choices and
actions from the legacy state owner. The water tracker and habit list call the same
habit-check action. `dashboardBridge` prepares a shared habit snapshot and React
props and exposes dashboard actions; the legacy owner still saves state and
triggers effects. React owns the complete water card, preserving the cup container
used by the tutorial across updates. The journal keeps an editable React draft
and reloads the saved entry when the profile, backup, or local date changes. The
weekly chart receives current tasks and per-day checks from the legacy state owner.

## Feature map and behavior

| Feature                                         | Main implementation                                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Bottom navigation and swipes                    | [`app-shell.jsx`](assets/react/app-shell.jsx), [`app-store.js`](assets/react/app-store.js), [`bottom-nav.jsx`](assets/react/navigation/bottom-nav.jsx), [`habits.js`](assets/js/features/habits.js) |
| Dashboard heading and clock                     | [`dashboard-heading.jsx`](assets/react/habits/dashboard-heading.jsx), [`habits.js`](assets/js/features/habits.js)                                  |
| Dashboard buddy, messages, and streak badge      | [`buddy-widget.jsx`](assets/react/habits/buddy-widget.jsx), [`app.js`](assets/js/app.js), [`collection.js`](assets/js/features/collection.js) |
| Toast notifications                             | [`toast.jsx`](assets/react/shared/toast.jsx), [`profile.js`](assets/js/features/profile.js) |
| Floating XP and confetti                        | [`visual-effects.jsx`](assets/react/shared/visual-effects.jsx), [`floating-xp.jsx`](assets/react/progress/floating-xp.jsx), [`runtime.js`](assets/js/core/runtime.js), [`profile.js`](assets/js/features/profile.js) |
| Profile status bar                              | [`profile-status.jsx`](assets/react/profile/profile-status.jsx), [`accounts.js`](assets/js/core/accounts.js)                                       |
| Profile banner, menu, pets, and wardrobe        | [`profile-shell.jsx`](assets/react/profile/profile-shell.jsx), [`profile-banner.jsx`](assets/react/profile/profile-banner.jsx), [`profile-menu.jsx`](assets/react/profile/profile-menu.jsx), [`profile-portraits.jsx`](assets/react/profile/profile-portraits.jsx), [`wardrobe-tabs.jsx`](assets/react/profile/wardrobe-tabs.jsx), [`wardrobe-panels.jsx`](assets/react/profile/wardrobe-panels.jsx), [`profile.js`](assets/js/features/profile.js) |
| XP, levels, and rewards                         | [`level-hero.jsx`](assets/react/progress/level-hero.jsx), [`level-list.jsx`](assets/react/progress/level-list.jsx), [`level-title.jsx`](assets/react/progress/level-title.jsx), [`level-up.jsx`](assets/react/progress/level-up.jsx), [`profile.js`](assets/js/features/profile.js) |
| New habit editor                                | [`habit-editor.jsx`](assets/react/habits/habit-editor.jsx), [`habits.js`](assets/js/features/habits.js)                                            |
| Habit checklist, progress, water, journal, and weekly activity | [`dashboard-shell.jsx`](assets/react/habits/dashboard-shell.jsx), [`habit-list.jsx`](assets/react/habits/habit-list.jsx), [`progress-summary.jsx`](assets/react/habits/progress-summary.jsx), [`water-tracker.jsx`](assets/react/habits/water-tracker.jsx), [`journal.jsx`](assets/react/habits/journal.jsx), [`weekly-chart.jsx`](assets/react/habits/weekly-chart.jsx), [`app.js`](assets/js/app.js), [`habits.js`](assets/js/features/habits.js) |
| Pixel traveler and appearance                   | [`buddy-render.js`](assets/js/features/buddy-render.js), [`buddies.js`](assets/js/features/buddies.js), [`profile.js`](assets/js/features/profile.js) |
| Town data, rewards, and progression            | [`town-data.js`](assets/js/features/town-data.js), [`town-progress.js`](assets/js/features/town-progress.js)                               |
| World status and counters                      | [`town-status.jsx`](assets/react/world/town-status.jsx), [`town-scene.js`](assets/js/features/town-scene.js) |
| Town completion and next-town action            | [`town-completion.jsx`](assets/react/world/town-completion.jsx), [`town-scene.js`](assets/js/features/town-scene.js), [`world-map.js`](assets/js/features/world-map.js) |
| Town buildings, scenery, and cast               | [`town-scene.jsx`](assets/react/world/town-scene.jsx), [`town-scene.js`](assets/js/features/town-scene.js), [`town-birds.jsx`](assets/react/world/town-birds.jsx) |
| Town walkers, pets, sleep, and interactions    | [`town.js`](assets/js/features/town.js), [`buddy-details.jsx`](assets/react/world/buddy-details.jsx), [`buddy-stats.jsx`](assets/react/world/buddy-stats.jsx) |
| Daily verse card                                | [`daily-verse.jsx`](assets/react/world/daily-verse.jsx), [`daily-verse-query.js`](assets/react/world/daily-verse-query.js), [`town.js`](assets/js/features/town.js), [`town-scene.js`](assets/js/features/town-scene.js) |
| World map and travel                            | [`world-map-shell.jsx`](assets/react/world/world-map-shell.jsx), [`globe.jsx`](assets/react/world/globe.jsx), [`world-town-list.jsx`](assets/react/world/world-town-list.jsx), [`travel-overlay.jsx`](assets/react/world/travel-overlay.jsx), [`travel-landscape.jsx`](assets/react/world/travel-landscape.jsx), [`world-map.js`](assets/js/features/world-map.js) |
| People met, pet definitions, and unlocks        | [`people-index.jsx`](assets/react/world/people-index.jsx), [`town.js`](assets/js/features/town.js), [`buddy-render.js`](assets/js/features/buddy-render.js), [`pets.js`](assets/js/features/pets.js), [`collection.js`](assets/js/features/collection.js) |
| Shared icon artwork and rendering               | [`icon-art.js`](assets/js/ui/icon-art.js), [`icons.js`](assets/js/ui/icons.js)                                                             |
| Streak celebration                              | [`streak-overlay.jsx`](assets/react/progress/streak-overlay.jsx), [`streak-week.jsx`](assets/react/progress/streak-week.jsx), [`collection.js`](assets/js/features/collection.js) |
| Profiles, backup/restore, and leaderboard       | [`accounts.js`](assets/js/core/accounts.js), [`storage.js`](assets/js/core/storage.js), [`profile-info.jsx`](assets/react/profile/profile-info.jsx), [`user-profiles-card.jsx`](assets/react/profile/user-profiles-card.jsx), [`profile-list.jsx`](assets/react/profile/profile-list.jsx), [`leaderboard-shell.jsx`](assets/react/leaderboard/leaderboard-shell.jsx), [`leaderboard-list.jsx`](assets/react/leaderboard/leaderboard-list.jsx), [`leaderboard-summary.jsx`](assets/react/leaderboard/leaderboard-summary.jsx) |
| Onboarding, Supabase sign-in providers, and profile sync | [`onboarding.jsx`](assets/react/auth/onboarding.jsx), [`supabase-auth.jsx`](assets/react/auth/supabase-auth.jsx), [`auth-providers.js`](assets/react/auth/auth-providers.js), [`auth-provider-options.jsx`](assets/react/auth/auth-provider-options.jsx), [`use-supabase-session.jsx`](assets/react/auth/use-supabase-session.jsx), [`startup-experience.jsx`](assets/react/auth/startup-experience.jsx), [`use-startup-flow.jsx`](assets/react/auth/use-startup-flow.jsx), [`account-panel.jsx`](assets/react/auth/account-panel.jsx), [`use-profile-sync-controller.jsx`](assets/react/auth/use-profile-sync-controller.jsx), [`profile-link.js`](assets/react/auth/profile-link.js), [`profile-sync.js`](assets/react/auth/profile-sync.js) |
| Guided introduction                             | [`tutorial.jsx`](assets/react/tutorial/tutorial.jsx), [`tutorial.js`](assets/js/features/tutorial.js)                                                |
| Defaults, saved-state hydration, and migrations | [`state.js`](assets/js/core/state.js)                                                                                                       |

- Habit checks and awards use the browser's local date. Checking a habit awards
  XP; completing a group or the whole checklist awards bonuses. Each award key
  is granted at most once per day, even if a habit is unchecked and rechecked.
  XP also contributes to the active town's progress. Habit check changes carry
  per-day, per-habit timestamps; resetting the checklist records an uncheck for
  each habit. Completing a habit automatically shows the buddy's Christian
  encouragement for 10 seconds before it fades away. The buddy cycles through
  task-related reflections, remembering the next one locally for each profile
  and task (the rotation is not synced or backed up); completing another replaces
  the message and restarts the timer.
  Tap the message to dismiss it or the buddy to read it again. Removing a custom
  habit from the checklist requires a centered confirmation.
- Your traveler is a pixel-art person, based on the supplied knight sprite.
  The same customizable artwork appears in the wardrobe, profile, and towns.
  The profile's **Wardrobe & traveler** includes an **Appearance** tab for
  gender (Male or Female), skin color, hairstyle, hair color, and eye color
  independently. Gender can be changed at any time and changes the face and
  body without changing the other appearance choices. Saves and backups with
  the old gender lock are unlocked when loaded.
  Clothing, pets, and earned gear are available in the same wardrobe. An
  edge-to-edge layout places a compact, centered live preview directly above the
  choices and keeps it and the category row visible while scrolling. The row below the
  traveler combines appearance, pets, and other sections with filters for hats,
  tops, pants, shoes, and accessories. The
  slightly smaller traveler preview stays at a fixed scale when changing gear. Choices show
  their current selection with larger pixel-styled section headings and provide
  touch-sized controls on mobile. Available items and pets appear before locked
  ones in each category, with equipped items kept accessible; locked-item
  unlock details are visually hidden on mobile but remain available to assistive
  technology.
- The interface, shared icons, town scenery, world map, and streak flame use a
  pixel-art visual style, including habit category and bottom navigation icons.
  Headings and primary labels use the pixel font; descriptions and other
  supporting text use a readable system font. The opening sign-in and
  onboarding screens keep the pixel font, except habit descriptions, which match
  the readable text in the checklist.
  Bottom navigation buttons keep their appearance when switching tabs; the
  current page is identified for assistive technology.
  The world map has pixel land and spins horizontally; drag side to side and
  select a town to travel.
- Every town journey shows a moving natural landscape in the destination's
  colors without buildings; reduced motion keeps it still.
- Town characters walk with alternating pixel-style steps; reduced-motion
  settings disable the walking animation.
- Different pixel birds occasionally fly and flap across town skies, or remain still with reduced motion.
- All pets use pixel-art sprites; an equipped pet sits beside the traveler in
  profile previews and follows them in town. The dashboard streak traveler
  appears without a pet. Pet unlocks and saved selections are unchanged.
  Roughly one-third of town residents have their own stable companions; saved
  residents with a pet keep theirs, independently of the traveler's unlocks.
- From 8 p.m. until 7 a.m. local time, the traveler, residents, and their pets
  sleep indoors and ZZZZ appears above built homes. They return automatically
  in the morning, even if the town stays open overnight.
- Habit XP also builds a warrior's journey. Level 1 starts as a newcomer;
  levels 2, 3, 5, 7, and 9 unlock an optional tunic, training sword, shield,
  armor, and helmet in **Warrior gear**. Level titles use the supplied themed
  artwork, progressing from Noob to Legendary Grandmaster. Equipping gear is a cosmetic choice;
  tap an equipped item again to remove it. Removing a tunic or armor puts on a
  T-shirt; removing a helmet leaves the head uncovered. This does not change
  habit XP or replace town rewards.
- Tap or keyboard-activate a person in a town to meet them. The People Index
  remembers each person and the town where you first met them, per profile;
  arriving in a town alone does not add anyone. The index groups people by
  town and can be searched by name or town. Previously saved residents are
  preserved and distributed among towns, rather than following the traveler.
- Help the current town with 3,000 XP, then choose
  any other town on the world map. You cannot leave before helping it. Returning
  to a town keeps its previous progress; excess XP is not transferred.
- Helping a town unlocks cosmetic gear in **Wardrobe & traveler**, grouped by
  hats, tops, pants, shoes, and accessories. Tap equipped town gear again to
  remove it. Six landscapes also award three pants styles and three boot styles
  alongside their existing rewards; towns with the same landscape share these
  rewards. Previous town progress unlocks them automatically. Older saves and
  backups keep their clothing colors and use classic pants and shoes by default.
  Shirts and pants are always worn; older saves without them receive a T-shirt
  and black pants. Select a shirt, pants, or shoes to reveal its color choices.
  Duplicate hat styles share one wardrobe card and keep their original level or
  town unlocks. Halo, headphones, party hat, and beanie are no longer offered;
  previously saved versions remain visible until replaced or removed.
  Blush is no longer offered or shown; legacy saved values are preserved.
- The world map shows all towns on one globe. Legacy planet and town progress
  and unlocked collectibles are preserved, including a traveler's current
  location. Graduation is unavailable during the traveler journey.
- Water and journal entries are daily. Reaching the water goal checks the water
  habit; the first journal save of the day awards XP. New water totals and
  journal entries are retained in the local profile; earlier entries already
  removed by the former 30-entry limit cannot be recovered.
- A new browser or newly created profile starts at level 1 in Meadow Valley,
  with no progress, journal history, pets, or rewards. Existing local profiles
  and legacy saves are preserved. `freshState()` remains a highly progressed
  development fixture with completed towns, rewards, and historical activity.
- Each profile is stored separately in browser local storage. Export creates a
  JSON backup; restoring a backup replaces the active profile's in-memory state
  and saves it. `hydrateState()` supplies missing fields and migrates older
  data. Preserve existing storage keys and backup compatibility when changing
  the state shape, and test migrations against older saves.
- A new browser starts with full-screen, non-modal welcome, avatar and habit
  setup pages, then Google or YouVersion sign-in or local mode and the guided tour. Avatar
  setup requires a name for a new profile, which can be changed later. Habit setup
  previews the presets in checklist-style groups and lets players edit, delete,
  or add habits, pick illustrated icons, and create or delete groups. Deleting a
  group also deletes its habits after a centered confirmation; at least one group
  must remain. Custom groups remain
  available in the checklist and new-habit editor; checking habits off begins
  after setup. Changes are kept
  temporarily in the browser tab and applied only to a newly created profile;
  signing into an existing cloud profile opens it unchanged. Existing local
  profiles skip these new-user steps. Renaming a preset detaches its original
  advice and schedule; a renamed water habit is no longer checked by the water goal.
- Supabase sign-in options (currently Google and YouVersion) are available in the
  main profile menu on the hosted site or local HTTP server. At launch, signed-out users
  choose either sign-in provider or a local profile. Both use Supabase's existing
  PKCE flow and return to the app's directory, including its GitHub Pages path.
  YouVersion uses the configured `custom:youversion` OIDC provider; Supabase,
  not the browser's YouVersion SDK, exchanges and validates the provider tokens.
  Sign-in opens the account's existing cloud profile
  (or lets the user choose when there are several) without uploading an
  unrelated local profile. If the account has no cloud profiles, users can
  create one or continue locally. Existing local profiles are preserved, and a
  cloud profile is cached locally for offline use. User actions that change a
  profile trigger sync, including queued changes to linked inactive profiles;
  there is no timed cloud polling or retry. Offline changes stay local across
  reloads and retry once when the connection returns. Other sync
  failures remain visible until another profile change or **Sync now**.
  **Sync now** requests an immediate check. **Choose cloud profile** connects
  an existing cloud profile to the current local profile on another device.
  Profile, journal, and habit-check edits are merged using the last shared
  snapshot. For the same habit, the later timestamp wins; equal or unavailable
  timestamps prefer the device copy. Device clocks must be accurate. Other
  overlapping changes prefer the device copy, with the cloud version preserved
  as a separate sync backup in **My info** before upload. Concurrent gameplay
  progress is kept together rather than combining potentially duplicate
  rewards. Connecting another cloud profile first backs up the device copy and
  opens the chosen cloud copy. Unsaved journal drafts remain in the editor while
  sync continues. Direct
  `file://` usage remains available without sign-in. The Supabase project URL
  and publishable key in `auth-providers.js` are public; never add secret or
  service-role keys to the browser bundle. The provider list is centralized in
  `auth-providers.js`, separate from shared session and profile-sync handling.
- The guided tour scrolls to each button, keeps it clear in a slowly flashing
  gold spotlight, and keeps the outline inside the visible area above the fixed
  navigation when page content extends behind it. The prompt stays away from
  the action. Reduced-motion
  settings keep the spotlight still. Once an action opens a highlighted section,
  players can scroll through it if it does not fit alongside the prompt, while
  the tour continues to block other actions. The water and journal step highlights
  both cards together. Fully visible sections stay in place.
  It waits for the user to activate each
  button before continuing; habit creation is covered in setup rather than
  repeated in the tour. Completion is stored per profile; users can
  skip or reopen it from their profile.

## YouVersion verse of the day

Register an application at <https://platform.youversion.com> and accept the
license covering NIV (Bible version 111). Configure your browser App Key in
the ignored `.env.local` file:

```dotenv
VITE_YOUVERSION_APP_KEY=YOUR_APP_KEY
```

Restart `npm run dev`, or run `npm run build:react` for direct-file usage.
Vite embeds this value in the browser bundle: it is visible to site visitors.
Only use a YouVersion App Key intended for browser clients, never a secret or
service credential. Do not commit a configured generated bundle or the key.
The checked-in bundle remains unconfigured and shows the local fallback.

For GitHub Pages, set the repository Actions secret `YOUVERSION_APP_KEY`.
The deployment workflow tests the unconfigured bundle, then rebuilds the
published bundle with this value. Without the setting, the site still works
with a labeled local verse. A configured browser must be online and able to
reach YouVersion; direct-file usage also depends on YouVersion allowing that
browser origin. No sign-in is needed to retrieve verses.

The app requests the daily passage for the browser's local day of year, including
leap years, then plain-text NIV content and version metadata. It never displays
API text without its copyright attribution. API failures are logged and shown
on the card, with explicit retry. TanStack Query automatically persists successful
verse results (including attribution and passage links) in the tab's session
storage under `dailywalk:youversion-daily-verse:v1`. The cache is restored before
the card or traveler greeting can request a verse, so refreshing the same tab
on the same local date makes no additional API calls. A new date requests a new
verse. The cache expires after 24 hours and is discarded when the tab closes;
failed requests and local fallbacks are not cached. Invalid cache data is
discarded with a warning, and unavailable/full storage falls back to the
in-memory cache. Verses are not saved to profiles, backups, or local storage.
Version validation uses Bible ID 111, not the internal abbreviation (`NIV11`),
which differs from the displayed translation label (`NIV`).

### YouVersion sign-in

The sign-in UI uses the custom OIDC provider `custom:youversion` in Supabase.
Its issuer is `https://api.youversion.com/auth/token` and its discovery URL is
`https://api.youversion.com/.well-known/openid-configuration`. Register
`https://dnnpakvhiipflpvmkymf.supabase.co/auth/v1/callback` as the callback in
YouVersion's app settings. Configure provider credentials only in Supabase,
never in the browser bundle. Keep issuer and nonce checks enabled.

Live sign-in is currently blocked: YouVersion's discovery document advertises
`https://login.youversion.com/auth/authorize`, which returns 404. Its
[documented sign-in flow](https://developers.youversion.com/sign-in-apis) instead
uses the API host and a state-only callback followed by a second callback to
obtain the code. Correcting the discovery endpoint alone does not establish
compatibility with Supabase's standard OAuth callback. Provider compatibility
or a separately validated SDK-to-Supabase handoff is required before live login
can be considered working. Authentication tests use mocked provider responses.

Allow the app's local development URL (`http://127.0.0.1:8123/`) and hosted URL
(`https://threehan.github.io/daily-walk/`) in Supabase's redirect URL settings.
Both sign-in buttons use the same Supabase session, profile-selection logic,
and sync. The existing public YouVersion content key is not used to create
Supabase sessions. Direct-file usage remains local-only.

Profiles belong to the Supabase user returned by sign-in. If the providers
resolve to different Supabase accounts, their cloud profiles remain separate;
the app does not merge accounts by email or overwrite unrelated local profiles.

### Temporary SDK-only login test

The SDK-only login test has been confirmed working manually and its controls
are hidden by default. To bring them back, set
`window.DailyWalkShowYouVersionSdkLogin = true` before the React bundle loads.
**Test YouVersion SDK login** then appears at the startup account choice and
in the profile menu on HTTP/HTTPS pages. It uses the existing browser App Key
and YouVersion's SDK directly, independently of Supabase. For local testing,
register `http://127.0.0.1:8123/?auth=youversion-sdk` as the callback in the
YouVersion app settings. For GitHub Pages, use
`https://threehan.github.io/daily-walk/?auth=youversion-sdk` instead.
If only one callback is allowed, temporarily replacing the Supabase callback
also prevents the Supabase YouVersion flow from using that registration.

The SDK handles the state-only first callback, obtains the authorization code,
and exchanges it for a separate YouVersion session. These marked callbacks are
not processed as Supabase OAuth codes. The test requests only `openid profile
email` and reports the SDK's returned profile for diagnostics; this is not a
Supabase-verified identity and cannot access cloud profiles or initiate sync.
The SDK persists its tokens and decoded profile in its own browser-storage
keys. **Sign out of YouVersion SDK test** clears only that SDK session, not
Supabase or local saves. Hiding the controls does not clear existing SDK sessions
or disable callback handling.

## Supabase database foundation

The migration in `supabase/migrations/` defines an initial Supabase schema:
`walk_profiles` holds each account's profiles, habits, appearance, and overall
progress; `walk_daily_activity` holds one row per profile and local calendar
date, including habit checks, water, and journal entries. A null water count
means the value is unknown, rather than zero. Row-level security restricts both
tables to the owning authenticated user; project administrators can still access
the data. The profile foreign key also prevents activity from being assigned to
another user's profile. Deleting a profile removes its daily rows, and deleting
an Auth user removes their profiles.

The sync migrations are deployed to the hosted project. The original save
operation uses a client-supplied timestamp, which alone cannot detect all
concurrent edits and does not remove omitted activity rows. The checked save
operation instead requires the expected cloud version and atomically replaces
the activity snapshot; the read operation returns the profile and activity
together. The app uses these operations for automatic sync and conflict detection.
New sync saves retain a complete state snapshot in the profile progress so that
local state can round-trip without losing daily-history details. Earlier cloud
saves remain readable through the profile and activity fields.

To validate the migration against a local Supabase database:

```sh
supabase db start
supabase migration up
docker exec -i supabase_db_daily-walk psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/cloud_profiles.sql
docker exec -i supabase_db_daily-walk psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/sync_profiles.sql
docker exec -i supabase_db_daily-walk psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/checked_profile_sync.sql
```

The test uses synthetic accounts inside a rolled-back transaction. It does not
connect to the hosted project. The Docker container name is based on the
`project_id` in the local Supabase configuration.

## Test

Install dependencies and the Playwright browser once:

```sh
npm install
npx playwright install chromium
```

Run the browser regression tests with:

```sh
npm test
```

The deployment workflow runs the same full suite with test-level parallelism
across four shards. To run one shard locally, use:

```sh
npm test -- --fully-parallel --workers=2 --shard=1/4
```

Each test uses an isolated browser context and does not change your saved
profiles.
Import `test` and `expect` from `tests/helpers/test.js`; use its `newTestContext`
helper for additional browser contexts. YouVersion is disabled by default,
regardless of the key in the built bundle, and unmocked YouVersion requests
are blocked and fail the test. API integration tests use a fake key and mocked
responses, never the live API.
The `continueLocally` test helper suppresses automatic tour startup, including
after reload, without changing saved tutorial completion. Tests of automatic
tour startup opt in with `{ allowTour: true }`.

## Build styles

Chrome loads the compiled CSS, not Sass directly. After editing an `.scss` file,
rebuild the browser stylesheet:

```sh
npm install
npm run build:css
```

For automatic rebuilding while you work:

```sh
npm run watch:css
```

## Build React

After editing `assets/react/` or the React build configuration, run
`npm run build:react` and include the updated generated bundle. The bundle is
a classic script so direct-file usage does not depend on a module server.
`npm run dev` also rebuilds it automatically while developing.

All user data remains in the browser's local storage. Use the export and restore
controls in the Profile screen to move a save to another browser.
If saving fails, the profile status shows a warning; changes remain in memory
until storage is available and a save succeeds. If saved profiles cannot be
read on startup, saving is disabled to avoid overwriting them. Resolve the
storage issue and reload to try again.
