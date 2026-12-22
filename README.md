# Study-Flow

Study-Flow is a browser-based study planner. It runs locally in the browser and does not require a build step or a server.

## Run it

Open [Study-Flow.html](./Study-Flow.html) in a browser. The page loads its styles from [styles.css](./styles.css) and its application code from [app.js](./app.js). Inter is loaded from Google Fonts when an internet connection is available; system fonts are used as a fallback.

## Project files

| File | Purpose |
| --- | --- |
| [Study-Flow.html](./Study-Flow.html) | Page structure, forms, navigation, and the links to the stylesheet and script |
| [styles.css](./styles.css) | Layout, responsive rules, animation, glass surfaces, and light/dark theme colors |
| [app.js](./app.js) | App state, browser storage, rendering, event handling, and study features |
| [README.md](./README.md) | Project overview and usage notes |

## Features

- **Courses and assignments:** organize courses and track assignments through To do, In progress, and Done, including subtasks and due dates.
- **Notes:** write Markdown-style notes, link notes with `[[Note title]]`, and create flashcards from lines formatted as `Term: meaning`.
- **Library and flashcards:** save study materials and review flashcards with Again, Good, and Easy scheduling.
- **Focus timer:** start, pause, resume, or end a focus session; completed time is recorded in the study history.
- **Analytics:** review study activity, time by course, weekly focus progress, streaks, and a credit-weighted grade projection.
- **Theme:** switch between dark amber and light gold/slate glass themes using the theme button on the sign-in card or app header. The choice is saved between visits.
- **Backup:** export workspace data as JSON or restore it from JSON in Settings.
- **Quick search:** use the search control or press **Ctrl+K** (or **Command+K** on macOS) to search sections and study items.

## How the code works

### HTML and CSS

The HTML contains the sign-in screen and app sections. Buttons and form controls use `data-go`, `data-act`, and related data attributes so the script can handle interactions consistently. The stylesheet defines shared color tokens, responsive layouts, glass-like cards, and theme-specific overrides.

### JavaScript

- `signIn()`, `enter()`, and `signOut()` manage the local username session. Optional PINs are stored as SHA-256 digests when Web Crypto is available, with a base64 fallback; this local PIN is not strong authentication.
- `save()` writes the active workspace to browser storage. `paintMe()` updates the profile details in the header.
- `go()` and `refresh()` switch sections and update their rendered content. The `R` object contains the renderers for Today, Courses, Assignments, Notes, Library, Analytics, and Settings.
- `startTimer()`, `finishTimer()`, and `tick()` control focus sessions and log study time.
- `makeCards()`, `dueCards()`, and `gradeCard()` create and schedule flashcard reviews. `md()` renders the supported note formatting.
- `gpa()` calculates the credit-weighted grade projection.
- `openPal()`, `palRender()`, and `closePal()` control quick search.
- `setTheme()` and `paintTheme()` apply the selected theme and update the toggle labels.
- `importBackup()` validates and restores a workspace backup.

Most interactions are wired through delegated `click`, `change`, `input`, and `submit` event listeners in `app.js`, so dynamically rendered controls use the same handlers.

## Browser storage and privacy

All account and workspace data stays in this browser's `localStorage`; there is no server-side account or sync. The app uses these keys:

- `sf:users` — local account names and optional PIN hashes
- `sf:session` — the last signed-in username
- `sf:data:<username>` — that user's courses, assignments, notes, materials, flashcards, settings, and sessions
- `sf:theme` — the selected color theme

Export a backup from Settings before clearing browser data or moving to another browser/device.
