# TodoMVC Demo — Comprehensive Test Plan

| Field | Value |
|---|---|
| Target application | React • TodoMVC demo (`https://demo.playwright.dev/todomvc/`) |
| Plan type | UI functional, negative, edge, routing, persistence, keyboard/accessibility |
| Basis | Live site exercised in Chromium through Playwright on 2026-12-23 (planner page via MCP plus isolated Playwright runs against the production URL) |
| Test case total | 73 (34 Positive, 9 Negative, 27 Edge, 3 Accessibility-gap verification) |
| Test independence | Every case starts from a fresh state and can run in any order |
| Revision | Re-verified end-to-end on 2026-12-23; observations below reflect that run |

---

## 1. Overview

This plan covers every interactive element and behavior observed on the live Playwright TodoMVC demo. The application is a single-page React app with hash-based routing and browser `localStorage` persistence. It has no backend API, no authentication, and no server-side state.

In scope:

- Initial/empty screen and static links
- Adding, completing, uncompleting, editing, deleting, and clearing todos
- Toggle-all behavior
- Active-item counter and singular/plural wording
- All / Active / Completed filters and hash routes
- Browser Back/Forward, reload, and direct hash entry
- Empty list and empty filtered-view states
- Persistence and the `react-todos` `localStorage` key
- Whitespace validation, trimming, duplicates, long text, Unicode, and HTML-like input
- Keyboard operation, focus order, accessible names, and observed accessibility limitations

Expected results below describe the **actual behavior observed on the live site**. A few observations are quirks or accessibility gaps; those are explicitly labeled and must not be mistaken for ideal behavior.

---

## 2. Application URL, Assumptions, and Starting State

### 2.1 URLs

- Base URL: `https://demo.playwright.dev/todomvc/`
- Opening the base URL without a hash normalizes it to `https://demo.playwright.dev/todomvc/#/`.
- Observed routes:
  - `#/` — All
  - `#/active` — Active
  - `#/completed` — Completed
- Page title: `React • TodoMVC`

### 2.2 Assumptions

- A current desktop Chromium/Chrome browser at approximately `1280×900` is used, with JavaScript and `localStorage` enabled.
- Tests are run against the live site with network access.
- No extensions or scripts modify the DOM, CSS, focus, or storage.
- Tests do not require following external links (`todomvc.com`, `github.com`); their `href` values are checked instead.
- “Fresh state” means a new private/incognito window or browser context with no saved data for `https://demo.playwright.dev`; equivalently, run `localStorage.clear()` for the site and reload. On a truly fresh load, `localStorage.getItem('react-todos')` is `null` and no storage key exists yet.
- Unless a test says otherwise, start at the Base URL with fresh state, then perform the steps. Each test repeats its own setup; no test depends on another test having run.

### 2.3 Definitions used in test steps

- **Add `X`** — focus `input.new-todo`, enter `X`, press `Enter`.
- **Complete item `X`** — click the `input.toggle` checkbox inside the row whose title label is `X`.
- **Hover row `X`** — move the pointer over the `li[data-testid="todo-item"]` row for `X` so the Delete button becomes visible.
- **Blur the edit field** — click outside the edit input (for example, on the `todos` heading).
- **Filter link** — `All`, `Active`, or `Completed` inside `ul.filters`.
- **Seed storage via Console** — on a fresh page, run `localStorage.setItem('react-todos', '<JSON>')` and reload. Used only for direct-route tests that need pre-existing data.
- **Wait for the filtered view to update** — clicking a filter link changes the URL hash immediately, while the `selected` link and visible rows update on the following `hashchange` event (observed within ~50 ms). Use auto-retrying assertions or a short wait after filter clicks; do not assert visibility in the same tick as the click.
- **Focus after saving an edit** — after `Enter`, blur, or `Escape` the edit field is hidden and focus settles on `BODY`. Immediately after `Escape` the now-hidden `input.edit` can still be `document.activeElement` for one tick before focus lands on `BODY`; wait/retry before asserting.

---

## 3. Success Criteria and General Failure Conditions

### 3.1 Overall success criteria

- Every case marked **PASS** has all of its numbered expected results satisfied.
- No uncaught page error (`pageerror`) occurs in normal flows. (The only expected page error is the deliberate corrupt-storage case, PST-05.) A `favicon.ico` 404 appears in the console/network log on every load and is benign; tests should ignore it.
- Todo order, titles, completion state, active counter, visible rows, selected filter, URL hash, and stored JSON stay consistent after every action.
- Persistence survives reloads/tabs where stated, and storage exactly matches the UI.
- Keyboard-only happy paths work for adding, toggling, filtering, clearing, and editing once editing is active.

### 3.2 General failure conditions

Any of the following fails the affected test:

- A todo is lost, duplicated unintentionally, reordered, or assigned the wrong state after add/toggle/edit/delete/clear.
- Counter text is wrong, wrong plurality, or reflects the filtered count instead of total active count.
- Toggle-all does not apply to **all** todos, or its checked state disagrees with “zero active todos”.
- A filter shows the wrong set, the selected link/URL disagrees with the visible view, or Back/Forward desynchronizes them.
- Whitespace-only text creates a todo, or saved text is not trimmed as specified.
- Editing saves on Escape, fails to save on Enter/blur/Tab, or empty-save fails to delete as observed.
- Reload loses todos or completion state, or a fresh context shows stale data.
- HTML-like text executes or creates markup, or `window.__xss` becomes defined.
- A Delete button action is triggered without an explicit click on the button, or a confirmation dialog appears.

---

## 4. Observed Interface Inventory

### 4.1 Static page shell

| Element | Selector / attributes | Role, name, or text observed | Observed behavior |
|---|---|---|---|
| Demo banner | `div` at top; link `a[href="https://todomvc.com/"]` | Text: “This is just a demo of TodoMVC for testing, not the real TodoMVC app.” Link: `real TodoMVC app.` | Static informational banner |
| App heading | `.todoapp header h1` | Heading level 1: `todos` | Static |
| New-todo field | `input.new-todo[type="text"]` | Textbox named from placeholder: `What needs to be done?` | Auto-focused on load; adds trimmed non-empty text only on `Enter`; remains focused and clears after a successful add |
| Info footer | `footer.info` | Text: “Double-click to edit a todo”, “Created by Remo H. Jansen”, “Part of TodoMVC” | Static |
| Info links | `footer.info a[href="http://github.com/remojansen/"]`, `footer.info a[href="http://todomvc.com"]` | Links `Remo H. Jansen`, `TodoMVC` | Static external links |

### 4.2 Dynamic todo controls (present only after at least one todo exists)

| Element | Selector / attributes | Role, name, or text observed | Observed behavior |
|---|---|---|---|
| Toggle-all checkbox | `input#toggle-all.toggle-all[type="checkbox"]` | Checkbox associated with label `Mark all as complete` (the accessible name is observed as `❯Mark all as complete`, including the CSS-generated glyph) | Checked only when all todos are completed; rendered whenever `todos.length > 0`; visually transparent (`opacity: 0`) with a 1×1 box, still focusable; its label (`label[for="toggle-all"]`, text `Mark all as complete`) is the clickable 34×60 target; toggles every todo |
| Toggle-all label | `label[for="toggle-all"]` | `Mark all as complete` | Clicking it toggles `#toggle-all` and all todos |
| Todo list | `ul.todo-list` | List; children are listitems | Renders only filtered todos |
| Todo row | `li[data-testid="todo-item"]` | Listitem; class `completed` when done, `editing` while editing, otherwise empty | One per matching todo; order is creation order |
| Row view wrapper | `li > div.view` | Not interactive by itself | Shown normally; `display: none` while row is editing |
| Item completion checkbox | `input.toggle[type="checkbox"][aria-label="Toggle Todo"]` | Checkbox `Toggle Todo` (same accessible name on every row) | Toggles that row only |
| Item title label | `label[data-testid="todo-title"]` | Static text label showing title | Single click does nothing; double-click enters edit mode; not focusable/tabbable |
| Delete button | `button.destroy[aria-label="Delete"]` | Button `Delete` (× drawn with CSS) | Hidden with `display: none` (and absent from the accessibility tree and Tab order) until its row is hovered; returns to `display: none` when the pointer leaves the row; deletes immediately, no confirmation, no dialog |
| Edit input | `input.edit[type="text"][aria-label="Edit"]` | Textbox `Edit` with the current title as value | An `input.edit` exists in every row's DOM but is `display: none` (hidden from the accessibility tree) unless the row has class `editing`; focused with caret at end on entry |
| Active counter | `span[data-testid="todo-count"]` containing `<strong>N</strong>` | e.g. `1 item left`, `2 items left`, `0 items left` | Shows total **active** count regardless of filter; non-interactive |
| Filter links | `ul.filters a`: `All` (`href="#/"`), `Active` (`href="#/active"`), `Completed` (`href="#/completed"`) | Links; current filter link has class `selected` | Present only when the footer is present (at least one todo exists); change hash and visible list |
| Clear-completed button | `button.clear-completed` | Button `Clear completed` | Rendered only when at least one todo is completed; removes all completed todos globally |

### 4.3 Persistence

| Item | Observation |
|---|---|
| Storage key | `react-todos` in `localStorage` (the only key present after adding todos; `Object.keys(localStorage)` = `['react-todos']`) |
| Initial key | Absent on a truly fresh load (`getItem` returns `null`; `Object.keys(localStorage)` is empty) |
| Value format | JSON array of objects: `{"id":"<uuid>","title":"<text>","completed":<boolean>}` |
| ID format | UUID v4-style 36-character string with dashes, e.g. `d55b93e7-fff6-49fc-9381-8d7b95f2b8c3`; unique per todo |
| When updated | On every add, toggle, toggle-all, edit save, delete, and clear-completed |
| Empty list | Stored as the string `[]` after todos are removed; the key is not deleted |
| Filter state | Not stored in `localStorage`; current filter is represented only by the URL hash |

---

## 5. Observed Behavior, Routing, and Quirks

- **Adding:** Only `Enter` submits. Leading/trailing whitespace (spaces, tabs) is trimmed; internal spacing is preserved. Empty and whitespace-only text (spaces, tabs, or mixed spaces/tabs) never creates a todo, and the whitespace-only text remains in the field. A draft without `Enter` stays in the field after blur and is not saved. Duplicate titles are allowed as separate rows. A completed list plus a new active todo leaves the new todo unchecked and unchecks toggle-all.
- **Editing:** Entry is by mouse double-click only. `Enter`, blur, and `Tab`/`Shift+Tab` save the trimmed value and exit edit mode; `Escape` cancels and restores the original title. An empty or whitespace-only value **deletes** the todo when saved by `Enter`, blur, or `Tab`; `Escape` cancels deletion. Saving with `Enter`, blur, or `Escape` leaves focus on `BODY` (after `Escape` the hidden `input.edit` may remain `activeElement` for a tick before focus settles on `BODY`); saving with `Tab`/`Shift+Tab` moves focus to the next/previous focusable control (verified: `Tab` on row 2 of 3 → row 3’s `Toggle Todo`; `Shift+Tab` on row 1 → `#toggle-all`). Starting to edit another row saves the first row’s pending edit.
- **Deleting:** No confirmation and no dialog. The Delete button is `display: none` and absent from the accessibility tree/Tab order until its row is hovered; it returns to `display: none` when the pointer leaves the row. After deleting, focus is on `BODY`.
- **Toggle-all:** Exists whenever at least one todo exists and is checked iff active count is zero. Toggling it applies to all todos, including ones hidden by the current filter. In an empty filtered view, toggling it can make matching todos appear. Clicking either `label[for="toggle-all"]` or the visually hidden `#toggle-all` checkbox (1×1, `opacity: 0`) works.
- **Empty states:** There is **no empty-state message** anywhere. On a genuinely empty list, `.main` and `.footer` are omitted entirely. If any todos exist, `.main`, `.footer`, toggle-all, counter, and filters remain even when the current filter shows zero rows.
- **New todo under a filter:** In `Active` view, a newly added active todo appears immediately. In `Completed` view, a newly added active todo is saved and counted but has zero rendered rows until switching to All/Active. This also applies after clearing all while on `#/completed`.
- **Filter click timing:** Clicking a filter link updates the URL hash immediately; the `selected` link and visible rows update on the following `hashchange` event (observed within ~50 ms). Assertions should auto-retry or wait briefly.
- **Reload/direct filters:** Reloading or directly loading `#/active` or `#/completed` with saved todos applies the matching filter and `selected` link. The footer is hidden when the list is empty, so no link is visibly selected even though the route state is retained.
- **Unknown routes (fresh load):** Fresh loads of `#/bogus`, `#/ACTIVE`, `#/active/`, or `#/all` show all todos with `All` selected; the hash is left unchanged and no error/redirect occurs. `#/completed?x=1` on a fresh load was accepted as Completed.
- **Unknown routes (hash-only change):** Changing only the hash of an already-open page to `#/bogus` (no reload) leaves the previously active filter and selected link in place; reloading that same URL then falls back to All with the hash still `#/bogus`. A test documents this quirk.
- **Browser history:** Filter clicks create history entries; Back/Forward restore both hash and visible filter.
- **Keyboard/accessibility gaps observed:** Delete is hidden until hover and skipped by Tab unless the row is hovered (hovering a row makes its Delete button focusable); editing cannot be started from the keyboard (title label is not focusable; `Enter`/`Space` do nothing); CSS `:focus { outline: 0; }` removes visible focus outlines on inputs and links. Toggle checkboxes and toggle-all do work with `Space`; links and buttons work with `Enter`. The empty-page and populated Tab orders include a `BODY` stop between the info footer links and the banner link (see KBD-01/KBD-03).
- **Corrupt stored JSON:** Reload throws an uncaught JSON parse error (observed: `SyntaxError: Expected property name or '}' in JSON at position 1`) and the React app does not initialize (no new-todo field, list, or footer); the static banner/heading/info footer remain. Clearing storage and reloading recovers.
- **Benign console noise:** Every normal load logs a `favicon.ico` 404; no `pageerror` occurs in normal flows.

---

## 6. Test Case Conventions

- Each expected result list is exhaustive for that test; **PASS** only if every expected result holds, otherwise **FAIL**.
- Unless noted, “reload” means normal browser reload and the hash in the URL is preserved.
- Where a test uses `localStorage`, inspect it via DevTools → Application → Local Storage → `https://demo.playwright.dev` → `react-todos`, or Console `localStorage.getItem('react-todos')`.
- Type labels in headings: Positive, Negative, Edge, or Accessibility Gap.
- Use auto-retrying assertions (or a short wait) after filter link clicks and before reading `document.activeElement` after `Escape`, because the UI/focus settles on the next tick.
- Ignore the benign `favicon.ico` 404 console/network entry present on every page load; only uncaught `pageerror` exceptions count as failures (except in PST-05).

---

## 7. Test Cases

### 7.1 Initial State and Adding Todos

#### ADD-01 · [Positive] Fresh load shows the empty shell and normalizes the URL to `#/`

- **Precondition / starting state:** New browser context with no saved site data; no page open yet.
- **Steps:**
  1. Navigate to `https://demo.playwright.dev/todomvc/` with no hash.
  2. Observe the address bar, page title, and visible text.
  3. Inspect the `.todoapp` contents, the static banner/info footer, and `localStorage`.
- **Expected results:**
  1. URL becomes `https://demo.playwright.dev/todomvc/#/`; title is `React • TodoMVC`.
  2. Banner, `todos` heading, new-todo input with placeholder `What needs to be done?`, and static info footer are visible.
  3. There are zero `li[data-testid="todo-item"]` rows; `.main`, `.footer`, `#toggle-all`, filter links, `Clear completed`, and counter are absent. No empty-state message is rendered.
  4. Banner link points to `https://todomvc.com/`; info links point to `http://github.com/remojansen/` and `http://todomvc.com`.
  5. `localStorage.getItem('react-todos')` is `null` and `Object.keys(localStorage)` is empty.
- **Pass/Fail:** PASS if every expected result holds; FAIL if any URL, title, element, or storage value differs.

#### ADD-02 · [Positive] Add one todo with Enter

- **Precondition / starting state:** Fresh state; app open at Base URL (`#/`).
- **Steps:**
  1. Focus `input.new-todo`, type `Buy milk`, and press `Enter`.
  2. Inspect the list, count, focus, and stored data.
- **Expected results:**
  1. Exactly one `li[data-testid="todo-item"]` appears with class empty (`""`) and title `Buy milk`.
  2. Its `input.toggle` is unchecked.
  3. Counter reads `1 item left` with markup `<strong>1</strong> item left`.
  4. `#toggle-all` exists and is unchecked; `.main` and `.footer` are present; `Clear completed` is absent; `All` filter link has class `selected`.
  5. The new-todo field is empty and remains the active element.
  6. `react-todos` is a one-element JSON array whose only object has `title: "Buy milk"`, `completed: false`, and a 36-character UUID-style `id`.
- **Pass/Fail:** PASS only if all listed UI, focus, counter, and storage results match; otherwise FAIL.

#### ADD-03 · [Positive] Add multiple todos in creation order with plural counter

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add `Buy milk`.
  2. Add `Walk dog`.
  3. Add `Read book`.
  4. Inspect rows, order, counter, and storage.
- **Expected results:**
  1. Three rows appear in order: `Buy milk`, `Walk dog`, `Read book`.
  2. All three checkboxes are unchecked and all rows have empty class.
  3. Counter reads `3 items left` (`<strong>3</strong> items left`).
  4. `react-todos` has three objects in the same order, each `completed: false`, with distinct IDs.
  5. After each add, the new-todo field is cleared and remains focused.
- **Pass/Fail:** PASS if order, count, focus, and stored array all match; FAIL on any mismatch.

#### ADD-04 · [Negative] Text typed without Enter is not added, even after blur

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Type `Draft not submitted` into `input.new-todo` without pressing `Enter`.
  2. Click the `todos` heading to blur the field.
  3. Inspect rows, footer/main, field value, focus, and storage.
- **Expected results:**
  1. No todo row, `.main`, or `.footer` appears.
  2. The field still contains `Draft not submitted`.
  3. Active element is `BODY`.
  4. `react-todos` remains absent (`null`).
- **Pass/Fail:** PASS only if the draft is neither saved nor cleared; FAIL if a todo appears or storage is written.

#### ADD-05 · [Negative] Pressing Enter on an empty field does nothing

- **Precondition / starting state:** Fresh state; app open at Base URL; new-todo is empty and focused.
- **Steps:**
  1. Press `Enter` without typing anything.
  2. Inspect the page and storage.
- **Expected results:**
  1. No todo rows, `.main`, or `.footer` are created.
  2. The field remains empty; URL stays `#/`.
  3. `react-todos` remains `null`.
- **Pass/Fail:** PASS only if state is completely unchanged; FAIL if a blank todo or footer appears.

#### ADD-06 · [Negative] Whitespace-only input is rejected and the whitespace stays in the field

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Enter exactly three spaces (`   `) in `input.new-todo`.
  2. Press `Enter`.
  3. Inspect rows, footer/main, field value, and storage.
  4. Replace the field value with two tab characters (`\t\t`) and press `Enter`; inspect.
  5. Replace the field value with a mixed tab/space string (`\t \t `) and press `Enter`; inspect.
- **Expected results:**
  1. No todo row (and no `.main` or `.footer`) is created for any of the three inputs.
  2. After each rejected `Enter`, the field still contains exactly the whitespace that was typed (not cleared): `   `, `\t\t`, `\t \t ` respectively.
  3. `react-todos` remains `null`; URL stays `#/`; no counter appears.
- **Pass/Fail:** PASS if no todo is created for spaces, tabs, or mixed whitespace and the whitespace remains; FAIL if a whitespace todo is created or storage changes.

#### ADD-07 · [Edge] Leading/trailing spaces and tabs are trimmed; internal spaces are preserved

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add `   Trim me please   `.
  2. Add `Internal   multiple    spaces`.
  3. Add a title with tab characters around it: `<Tab>Tabbed<Tab>`.
  4. Inspect titles, counter, and stored titles.
- **Expected results:**
  1. Displayed titles in order are `Trim me please`, `Internal   multiple    spaces`, `Tabbed`.
  2. The internal runs of spaces in the second title are unchanged.
  3. Counter reads `3 items left`.
  4. Stored `title` values equal the displayed titles with no outer whitespace.
- **Pass/Fail:** PASS if all outer whitespace is removed and internal spacing preserved; FAIL otherwise.

#### ADD-08 · [Edge] Duplicate titles are allowed as separate todos

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add `Duplicate`.
  2. Add `Duplicate` again.
  3. Inspect row count, counters, and stored objects.
- **Expected results:**
  1. Two separate rows appear, both titled `Duplicate`, both active/unchecked.
  2. Counter reads `2 items left`.
  3. Storage contains two objects with `title: "Duplicate"`, `completed: false`, and two different IDs.
- **Pass/Fail:** PASS if both duplicates exist independently with distinct IDs; FAIL if the second is rejected, merged, or reuses the same ID.

#### ADD-09 · [Edge] Long title is accepted, displayed, and stored in full

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add a title consisting of `L` repeated 300 times.
  2. Inspect the row title and stored title.
- **Expected results:**
  1. Exactly one row exists; its title text has length 300 and equals the input string.
  2. Counter reads `1 item left`.
  3. Stored `title` length is 300; no truncation or maxlength rejection occurs.
- **Pass/Fail:** PASS if all 300 characters survive display and storage; FAIL on truncation, rejection, or error.

#### ADD-10 · [Edge] Unicode, symbols, quotes, and HTML-like text are displayed literally and safely

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add: `Café ☕ 日本語 😀 — “quotes” <b>bold</b> & <img src=x onerror=window.__xss=1>`.
  2. Inspect the row text, `.todo-list` descendants, `window.__xss`, and stored title.
- **Expected results:**
  1. The full string is displayed literally as one todo title; Unicode characters remain intact.
  2. `.todo-list` contains no `b` or `img` element created from the title.
  3. Evaluating `window.__xss` yields `undefined`.
  4. Stored `title` equals the entered string; counter reads `1 item left`.
- **Pass/Fail:** PASS if text is literal, no markup is injected, and no script executes; FAIL on altered text, created elements, or defined `window.__xss`.

#### ADD-11 · [Edge] Adding a todo while all existing todos are completed creates an active todo and unchecks toggle-all

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add `Task A` and `Task B`.
  2. Click `#toggle-all` so both become completed.
  3. Add `Task C`.
  4. Inspect rows, classes, counter, toggle-all, Clear button, and storage.
- **Expected results:**
  1. Three rows exist: `Task A` and `Task B` have class `completed` with checked toggles; `Task C` has empty class with unchecked toggle.
  2. Counter reads `1 item left`; `#toggle-all` is unchecked.
  3. `Clear completed` is still present.
  4. Storage shows A/B `completed: true`, C `completed: false`.
- **Pass/Fail:** PASS if the new todo is active and toggle-all/counter update accordingly; FAIL otherwise.

---

### 7.2 Completion and Toggle-All

#### TOG-01 · [Positive] Complete one todo via its checkbox

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`.
- **Steps:**
  1. Click the `input.toggle` checkbox on row `Task A`.
  2. Inspect both rows, counter, Clear button, toggle-all, and storage.
- **Expected results:**
  1. `Task A` row gains class `completed`; its checkbox is checked. `Task B` remains empty class/unchecked.
  2. Titles stay visible on both rows.
  3. Counter reads `1 item left`; `Clear completed` becomes visible; `#toggle-all` is unchecked.
  4. Storage shows A `completed: true`, B `completed: false`.
- **Pass/Fail:** PASS only if A changes, B is untouched, and counter/button/storage match; otherwise FAIL.

#### TOG-02 · [Positive] Uncomplete a completed todo

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; complete `Task A` (one completed, one active).
- **Steps:**
  1. Click the `input.toggle` checkbox on row `Task A` again.
  2. Inspect rows, counter, Clear button, and storage.
- **Expected results:**
  1. `Task A` loses class `completed`; its checkbox is unchecked; `Task B` stays active.
  2. Counter reads `2 items left`; `Clear completed` disappears; `#toggle-all` is unchecked.
  3. Storage shows both `completed: false`.
- **Pass/Fail:** PASS if A returns to active and Clear disappears; FAIL on any other count or state.

#### TOG-03 · [Negative] Single-clicking a title label does not complete the todo

- **Precondition / starting state:** Fresh state; add `Task A`.
- **Steps:**
  1. Single-click the title label `Task A`.
  2. Inspect row class, checkbox, counter, and editing state.
- **Expected results:**
  1. Row still has empty class and unchecked checkbox; counter stays `1 item left`.
  2. Row does not have class `editing` and remains in normal view.
- **Pass/Fail:** PASS if a single label click has no effect; FAIL if it toggles completion or starts editing.

#### TOG-04 · [Positive] Clicking the “Mark all as complete” label completes every todo

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`, `Task C`, `Task D`; complete `Task B` and `Task D` individually.
- **Steps:**
  1. Click `label[for="toggle-all"]` (`Mark all as complete`).
  2. Inspect all rows, toggle-all, counter, Clear button, and storage.
- **Expected results:**
  1. All four rows have class `completed` and checked toggles.
  2. `#toggle-all` is checked.
  3. Counter reads `0 items left`; `Clear completed` is visible.
  4. Storage has all four `completed: true`.
- **Pass/Fail:** PASS only if all four are completed and controls match; FAIL if any row stays active.

#### TOG-05 · [Positive] Clicking toggle-all when all are complete reactivates all todos

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; click `#toggle-all` so both are completed.
- **Steps:**
  1. Click `#toggle-all` again.
  2. Inspect rows, toggle-all, counter, Clear button, and storage.
- **Expected results:**
  1. Both rows lose class `completed` and have unchecked checkboxes.
  2. `#toggle-all` is unchecked.
  3. Counter reads `2 items left`; `Clear completed` is absent.
  4. Storage shows both `completed: false`.
- **Pass/Fail:** PASS if all todos become active and controls match; otherwise FAIL.

---

### 7.3 Counter and Clear Completed

#### CNT-01 · [Positive] Counter grammar for 1, plural, and zero

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add `Task A`; inspect counter text and inner HTML.
  2. Add `Task B`; inspect counter.
  3. Click `#toggle-all` to complete both; inspect counter.
- **Expected results:**
  1. After one active todo: text `1 item left`; inner HTML `<strong>1</strong> item left`.
  2. After two active todos: text `2 items left`; inner HTML `<strong>2</strong> items left`.
  3. After all completed: text `0 items left`; inner HTML `<strong>0</strong> items left` (plural).
- **Pass/Fail:** PASS if all three strings and `<strong>` numbers match exactly; FAIL on wrong word or count.

#### CNT-02 · [Edge] Counter always reflects total active todos, not filtered visible rows

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`, `Done D`; complete `Done B` and `Done D`.
- **Steps:**
  1. On All, record counter.
  2. Click `Active`; record counter and visible titles.
  3. Click `Completed`; record counter and visible titles.
- **Expected results:**
  1. All view shows counter `2 items left` and all four rows.
  2. Active view shows only `Active A`, `Active C`, and counter still reads `2 items left`.
  3. Completed view shows only `Done B`, `Done D`, and counter still reads `2 items left` (the active count, not the two visible completed rows).
- **Pass/Fail:** PASS if counter is `2 items left` in all three views with matching visible lists; FAIL if it counts filtered rows.

#### CLR-01 · [Positive] “Clear completed” appears only while at least one todo is completed

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`.
- **Steps:**
  1. Inspect footer before completing anything.
  2. Complete `Task A`; inspect footer.
  3. Uncomplete `Task A`; inspect footer.
  4. Complete `Task A` again; inspect footer.
- **Expected results:**
  1. Initially no `button.clear-completed` exists.
  2. After completing A, `Clear completed` is present.
  3. After uncompleting A, `Clear completed` is absent.
  4. After completing A again, `Clear completed` is present again.
- **Pass/Fail:** PASS if button presence toggles exactly with “completed count > 0”; FAIL otherwise.

#### CLR-02 · [Positive] Clear completed removes only completed todos from a mixed list

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`, `Task C`, `Task D`; complete `Task B` and `Task D`.
- **Steps:**
  1. Click `Clear completed`.
  2. Inspect remaining rows, counter, toggle-all, Clear button, URL, and storage.
- **Expected results:**
  1. Only `Task A` and `Task C` remain, both active and in original order.
  2. Counter reads `2 items left`; `Clear completed` disappears; `#toggle-all` is unchecked.
  3. URL remains `#/`; storage contains only A and C, both `completed: false`.
- **Pass/Fail:** PASS if only completed items are removed and all other state matches; FAIL if active items are affected.

#### CLR-03 · [Edge] Clear completed from Active view removes hidden completed todos only

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`, `Done D`; complete `Done B` and `Done D`; click `Active`.
- **Steps:**
  1. Confirm only `Active A` and `Active C` are visible and `Clear completed` is present.
  2. Click `Clear completed`.
  3. Inspect visible rows, counter, Clear button, selected filter, and storage.
- **Expected results:**
  1. Visible rows remain `Active A`, `Active C` in that order; no new row disappears.
  2. URL stays `#/active`; `Active` remains selected.
  3. Counter remains `2 items left`; `Clear completed` disappears.
  4. Storage contains only `Active A` and `Active C`, both `completed: false`; hidden completed items are gone.
- **Pass/Fail:** PASS if hidden completed todos are removed while visible active state and route are unchanged; FAIL otherwise.

#### CLR-04 · [Edge] Clear completed from Completed view leaves an empty filtered list while active todos remain

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`, `Done D`; complete `Done B` and `Done D`; click `Completed`.
- **Steps:**
  1. Confirm only `Done B` and `Done D` are visible.
  2. Click `Clear completed`.
  3. Inspect rows, main/footer, selected filter, counter, toggle-all, Clear button, and storage.
- **Expected results:**
  1. Zero todo rows are rendered.
  2. URL stays `#/completed`; `Completed` remains selected; `.main` and `.footer` remain present with no empty-state text.
  3. Counter reads `2 items left`; `Clear completed` disappears; `#toggle-all` is unchecked.
  4. Storage contains only `Active A` and `Active C`, both active.
- **Pass/Fail:** PASS only if completed rows are removed and the empty Completed view matches all listed controls; FAIL otherwise.

---

### 7.4 Editing

#### EDT-01 · [Positive] Double-clicking a title enters edit mode with focus at the end

- **Precondition / starting state:** Fresh state; add `First Task`, `Second Task`.
- **Steps:**
  1. Double-click the title label `First Task`.
  2. Inspect row class, view/edit display, edit value, active element, selection, and storage.
- **Expected results:**
  1. First row has class `editing`; its `.view` has `display: none`; its `input.edit` is displayed (`display: block`).
  2. Edit input value is `First Task`; its accessible label is `Edit`.
  3. The edit input is the active element and caret is at the end: selectionStart = selectionEnd = 10.
  4. Second row is unchanged; counter still `2 items left`; storage still has original title `First Task`.
- **Pass/Fail:** PASS if edit mode, focus, caret position, and unchanged data all match; FAIL otherwise.

#### EDT-02 · [Positive] Pressing Enter saves an edit

- **Precondition / starting state:** Fresh state; add `First Task`, `Second Task`; double-click `First Task`.
- **Steps:**
  1. Replace the edit field value with `First Task Edited`.
  2. Press `Enter`.
  3. Inspect rows, focus, counter, and storage.
- **Expected results:**
  1. Row title updates to `First Task Edited`.
  2. Row loses class `editing`, view is visible, edit input is hidden.
  3. Counter stays `2 items left`; second row is unchanged.
  4. Storage first title is `First Task Edited`; focus is on `BODY`.
- **Pass/Fail:** PASS if the edit is saved and edit mode exits; FAIL if the title is unchanged or editing remains.

#### EDT-03 · [Positive] Blurring the edit field saves and trims whitespace

- **Precondition / starting state:** Fresh state; add `First Task`, `Second Task`; double-click `First Task`.
- **Steps:**
  1. Replace the edit field value with `  Blur Save With Spaces  `.
  2. Click the `todos` heading to blur the field.
  3. Inspect rows, focus, and storage.
- **Expected results:**
  1. Title becomes `Blur Save With Spaces` (leading/trailing spaces removed).
  2. Row exits editing; view visible; edit hidden; counter stays `2 items left`.
  3. Storage title is trimmed; focus is on `BODY`.
- **Pass/Fail:** PASS if blur saves the trimmed value and exits edit mode; FAIL if blur cancels, leaves raw spaces, or keeps editing.

#### EDT-04 · [Positive] Tab and Shift+Tab save an edit and move focus forward/backward

- **Precondition / starting state:** Fresh state; add `One`, `Two`, `Three`.
- **Steps:**
  1. Double-click `Two`, replace value with `Two Edited`, and press `Tab`.
  2. Inspect titles and active element.
  3. Double-click `One`, replace value with `One Edited`, and press `Shift+Tab`.
  4. Inspect titles and active element.
- **Expected results:**
  1. `Two` becomes `Two Edited`, edit mode exits, and focus moves to the `Toggle Todo` checkbox of the third row (`Three`).
  2. `One` then becomes `One Edited`, edit mode exits, and focus moves backward to `#toggle-all`.
  3. Both edits persist in storage; remaining title `Three` is unchanged.
- **Pass/Fail:** PASS if both Tab and Shift+Tab save and focus lands on the stated controls; FAIL otherwise.

#### EDT-05 · [Positive] Escape cancels an edit and restores the original title

- **Precondition / starting state:** Fresh state; add `First Task`, `Second Task`; double-click `First Task`.
- **Steps:**
  1. Replace the value with `CANCEL THIS`.
  2. Press `Escape`.
  3. Inspect title, row class, focus, and storage.
  4. Double-click `First Task` again and inspect the edit field value and caret.
- **Expected results:**
  1. Title remains `First Task`; row exits editing; edit input hidden; counter unaffected.
  2. Storage still has title `First Task`; focus leaves the edit field and settles on `BODY` (the hidden edit input may still report as `activeElement` for a tick; wait/retry).
  3. On reopening, edit input value is `First Task` and caret is at the end (position 10).
- **Pass/Fail:** PASS if Escape discards the typed text, keeps the original, and reopens with the original value; FAIL if `CANCEL THIS` is saved.

#### EDT-06 · [Negative] Clearing the title and pressing Enter deletes the todo

- **Precondition / starting state:** Fresh state; add `Only Task`.
- **Steps:**
  1. Double-click `Only Task`.
  2. Clear the edit input to an empty string.
  3. Press `Enter`.
  4. Inspect list, main/footer, hash, focus, and storage.
- **Expected results:**
  1. Zero todo rows remain; `.main` and `.footer` are removed; no empty-state message appears.
  2. URL remains `#/`; focus is on `BODY`.
  3. `localStorage.getItem('react-todos')` is `[]`.
- **Pass/Fail:** PASS if empty-save deletes the todo and returns to the bare empty shell; FAIL if a blank todo remains or main/footer persist.

#### EDT-07 · [Negative] Saving a whitespace-only title by blur deletes the todo

- **Precondition / starting state:** Fresh state; add `Only Task`.
- **Steps:**
  1. Double-click `Only Task`.
  2. Replace the value with exactly four spaces (`    `).
  3. Click the `todos` heading to blur the edit field.
  4. Inspect list, main/footer, focus, and storage.
- **Expected results:**
  1. Todo is deleted: zero rows, no `.main`, no `.footer`.
  2. Storage is `[]`; focus is on `BODY`.
- **Pass/Fail:** PASS if whitespace-only blur deletes the todo; FAIL if a trimmed/blank todo remains or an error occurs.

#### EDT-08 · [Positive] Escape cancels an empty or whitespace-only edit without deleting

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`.
- **Steps:**
  1. Double-click `Task A`, clear the edit field to empty, and press `Escape`.
  2. Inspect titles, editing count, storage, and focus.
  3. Double-click `Task A` again, fill it with three spaces, and press `Escape`.
  4. Inspect titles, editing count, and storage.
- **Expected results:**
  1. After the first Escape, both rows remain titled `Task A` and `Task B`; zero rows have class `editing`; storage is unchanged; focus is on `BODY`.
  2. After the second Escape with spaces, both titles and counter (`2 items left`) are unchanged and no row is editing.
- **Pass/Fail:** PASS if Escape always cancels without deleting or altering titles; FAIL if Escape deletes a todo or saves spaces.

#### EDT-09 · [Negative] Pressing Enter without changing an edit exits cleanly with no data change

- **Precondition / starting state:** Fresh state; add `Task A`.
- **Steps:**
  1. Double-click `Task A` and immediately press `Enter` without modifying the value.
  2. Inspect row, title, focus, and storage.
- **Expected results:**
  1. Title stays `Task A`; row loses class `editing`; view visible; edit hidden.
  2. Counter stays `1 item left`; focus is on `BODY`; storage is unchanged.
- **Pass/Fail:** PASS if the app exits edit mode with identical data; FAIL if the todo is deleted or left editing.

#### EDT-10 · [Edge] Editing a title to match another todo is allowed

- **Precondition / starting state:** Fresh state; add `Alpha`, `Beta`, `Gamma`.
- **Steps:**
  1. Double-click `Alpha`, replace the value with `Beta`, and press `Enter`.
  2. Inspect all rows and storage.
- **Expected results:**
  1. Titles in order are `Beta`, `Beta`, `Gamma`; both `Beta` rows remain separate list items.
  2. Counter reads `3 items left`; storage has three objects with titles `Beta`, `Beta`, `Gamma` and distinct IDs.
- **Pass/Fail:** PASS if duplicate titles remain as separate items; FAIL if rows merge, one is removed, or an error occurs.

#### EDT-11 · [Edge] Editing a completed todo preserves its completed state

- **Precondition / starting state:** Fresh state; add `Active Task`, `Completed Task`; complete `Completed Task`.
- **Steps:**
  1. Double-click `Completed Task`.
  2. Replace its value with `  Completed & <edited>  ` and press `Enter`.
  3. Inspect title, row classes, checkbox, counter, and storage.
- **Expected results:**
  1. Title is `Completed & <edited>`; no `<edited>` markup element is created.
  2. Row has class `completed` (and not `editing`); its checkbox remains checked.
  3. Counter remains `1 item left`; storage shows that item `completed: true` with the updated title.
- **Pass/Fail:** PASS if the new literal title saves while completion state and counter remain unchanged; FAIL otherwise.

#### EDT-12 · [Edge] Starting to edit another row saves the first row’s pending edit

- **Precondition / starting state:** Fresh state; add `Alpha`, `Beta`, `Gamma`.
- **Steps:**
  1. Double-click `Alpha`, replace value with `Alpha changed before switch` (do not press Enter).
  2. Double-click the title of `Gamma`.
  3. Inspect rows, editing class, storage.
  4. Replace `Gamma`’s edit value with `Gamma changed` and press `Enter`.
- **Expected results:**
  1. `Alpha` is saved as `Alpha changed before switch` and exits editing.
  2. `Gamma` gains class `editing`; only `Gamma` is editing at that moment; `Beta` is untouched.
  3. After saving Gamma, titles are `Alpha changed before switch`, `Beta`, `Gamma changed`; storage matches.
- **Pass/Fail:** PASS if the first edit is saved before the second starts and only one row edits at a time; FAIL if the first edit is lost or two rows remain editing.

#### EDT-13 · [Edge] Clicking a filter link while editing saves the edit, then switches filters

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`, `Task C`; complete `Task B`.
- **Steps:**
  1. Double-click `Task A`, replace value with `Saved By Filter Click` (do not press Enter).
  2. Click the `Active` filter link.
  3. Inspect URL, visible titles, selected filter, editing state, and storage.
- **Expected results:**
  1. URL becomes `#/active`; `Active` is selected.
  2. Visible rows are `Saved By Filter Click` and `Task C`; `Task B` is hidden by the filter.
  3. No row is editing; stored title for the first todo is `Saved By Filter Click`.
- **Pass/Fail:** PASS if blur caused by the filter click saves the title before filtering; FAIL if the edit is lost or editing remains active.

#### EDT-14 · [Edge] Editing works inside Active and Completed filtered views

- **Precondition / starting state:** Fresh state; add `Filter One`, `Filter Two`; complete `Filter Two`.
- **Steps:**
  1. Click `Active`; double-click `Filter One`; replace with `Filter One Edited`; press `Enter`.
  2. Inspect URL, visible titles, selected filter, and storage.
  3. Click `Completed`; double-click `Filter Two`; replace with `Filter Two Edited`; press `Enter`.
  4. Inspect URL, visible title, row class, checkbox, counter, and storage.
- **Expected results:**
  1. After step 1: URL stays `#/active`; `Active` selected; only `Filter One Edited` is visible, with empty class; counter `1 item left`; storage updated.
  2. After step 3: URL stays `#/completed`; `Completed` selected; only `Filter Two Edited` is visible, with class `completed` and checked checkbox; counter remains `1 item left`; storage updated.
- **Pass/Fail:** PASS if edits save, items remain visible in their filtered views, and route/selection are unchanged; FAIL otherwise.

#### EDT-15 · [Edge] Very long and HTML-like replacement text is saved literally during editing

- **Precondition / starting state:** Fresh state; add `Editable Task`.
- **Steps:**
  1. Double-click `Editable Task`.
  2. Replace value with 500 `E` characters and press `Enter`.
  3. Inspect title length and storage.
  4. Double-click the row again, replace value with `Special <b>&</b> 😀 text`, and press `Enter`.
  5. Inspect displayed title, nested `b` elements in the label, and storage.
- **Expected results:**
  1. After step 2, the title is exactly 500 `E` characters; stored title length is 500.
  2. After step 4, the title displays literally as `Special <b>&</b> 😀 text`.
  3. No nested `b` element exists inside the title label; stored title matches the literal input.
- **Pass/Fail:** PASS if long and HTML-like edits persist without truncation or markup injection; FAIL otherwise.

---

### 7.5 Deletion

#### DEL-01 · [Positive] Hovering exposes Delete; clicking it removes only that todo with no confirmation

- **Precondition / starting state:** Fresh state; add `One`, `Two`, `Three`; complete `Two`.
- **Steps:**
  1. Move the pointer away from the list (e.g., top-left corner); inspect the `button.destroy` inside row `Two` for computed display, bounding box, and presence in the accessibility tree/Tab order.
  2. Hover row `Two`; inspect the Delete button again.
  3. Move the pointer away from the row again and inspect its computed display.
  4. Hover row `Two` again, listen for any browser dialog while clicking the Delete button on row `Two`.
  5. Inspect remaining rows, counter, Clear button, and storage.
- **Expected results:**
  1. Before hover (pointer off the row), `button.destroy` has computed `display: none`, zero-size box, and is absent from the accessibility tree and Tab order (see KBD-07).
  2. After hover, it has `display: block`, visible bounding box (approximately 40×40), accessible name `Delete`.
  3. After the pointer leaves the row, it returns to `display: none`.
  4. Clicking it removes `Two` immediately; no dialog/confirmation appears.
  5. Remaining titles are `One`, `Three` (both active); counter `2 items left`; `Clear completed` absent; `#toggle-all` present/unchecked; focus is on `BODY`; storage contains only One and Three, both `completed: false`.
- **Pass/Fail:** PASS if hover-reveal, re-hide on mouse-out, immediate single-row deletion, and unaffected remaining state all match; FAIL otherwise.

#### DEL-02 · [Positive] Deleting the only todo returns to the bare initial shell

- **Precondition / starting state:** Fresh state; add `Only Task`.
- **Steps:**
  1. Hover the `Only Task` row.
  2. Click its `Delete` button.
  3. Inspect list, main, footer, hash, focus, and storage.
- **Expected results:**
  1. Zero rows remain; `.main` and `.footer` are absent; no empty-state text.
  2. URL hash remains `#/`; focus is on `BODY`.
  3. Storage is `[]`; no dialog appears.
- **Pass/Fail:** PASS if the app returns to the bare empty shell and storage is `[]`; FAIL if footer/main or a blank row remains.

#### DEL-03 · [Edge] Deleting the last completed todo hides Clear completed without changing the active count

- **Precondition / starting state:** Fresh state; add `Active One`, `Completed Two`; complete `Completed Two`.
- **Steps:**
  1. Hover row `Completed Two` and click its Delete button.
  2. Inspect remaining rows, counter, Clear button, toggle-all, and storage.
- **Expected results:**
  1. Only `Active One` remains, with empty class and unchecked toggle.
  2. Counter reads `1 item left`; `Clear completed` is absent; `#toggle-all` is unchecked.
  3. Storage contains only `Active One`, `completed: false`.
- **Pass/Fail:** PASS if the completed row is removed and active count stays 1 with Clear hidden; FAIL otherwise.

#### DEL-04 · [Edge] Deleting the last visible Active todo when hidden completed todos exist leaves the footer and controls

- **Precondition / starting state:** Fresh state; add `Only Active`, `Hidden Done`; complete `Hidden Done`; click `Active` (only `Only Active` is visible).
- **Steps:**
  1. Hover the visible `Only Active` row and click its Delete button.
  2. Inspect URL, rows, main/footer, selected filter, counter, toggle-all, Clear button, and storage.
- **Expected results:**
  1. URL stays `#/active`; `Active` remains selected; zero rows are rendered.
  2. `.main` and `.footer` remain present; no empty-state message.
  3. Counter reads `0 items left`; `#toggle-all` is checked; `Clear completed` is visible.
  4. Storage contains only `Hidden Done`, `completed: true`.
- **Pass/Fail:** PASS if the filtered list is empty while controls reflect the hidden completed todo and all values match; FAIL otherwise.

#### DEL-05 · [Edge] Deleting the last visible Completed todo when hidden active todos exist leaves the footer and counter

- **Precondition / starting state:** Fresh state; add `Hidden Active`, `Only Done`; complete `Only Done`; click `Completed` (only `Only Done` is visible).
- **Steps:**
  1. Hover the visible `Only Done` row and click its Delete button.
  2. Inspect URL, rows, main/footer, selected filter, counter, toggle-all, Clear button, and storage.
- **Expected results:**
  1. URL stays `#/completed`; `Completed` remains selected; zero rows are rendered.
  2. `.main` and `.footer` remain present; no empty-state message.
  3. Counter reads `1 item left`; `#toggle-all` is unchecked; `Clear completed` is absent.
  4. Storage contains only `Hidden Active`, `completed: false`.
- **Pass/Fail:** PASS if the filtered list is empty while controls reflect the hidden active todo and all values match; FAIL otherwise.

---

### 7.6 Filters and Hash Routing

#### FLT-01 · [Positive] Filter links appear only when todos exist and use the expected hrefs/selected state

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. On the empty list, inspect for `ul.filters` links.
  2. Add `Task A` and `Task B`.
  3. Inspect the filter links, hrefs, classes, and selected state.
- **Expected results:**
  1. Initially no filter links exist.
  2. After adding, exactly three links exist: `All` (`href="#/"`), `Active` (`href="#/active"`), `Completed` (`href="#/completed"`).
  3. Link classes are `selected`, `` (empty), `` (empty) in that order; only `All` is selected.
  4. URL is `#/`; all rows are visible.
- **Pass/Fail:** PASS if link visibility, text, href, and selected class all match; FAIL otherwise.

#### FLT-02 · [Positive] Clicking Active shows only active todos and updates the hash

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`; complete `Done B`.
- **Steps:**
  1. Click the `Active` filter link.
  2. Inspect URL, selected link, visible titles, row classes/checks, counter, Clear button, and toggle-all.
- **Expected results:**
  1. URL becomes `https://demo.playwright.dev/todomvc/#/active`; only `Active` has class `selected`.
  2. Visible rows in order are `Active A`, `Active C`; `Done B` is not rendered.
  3. Both visible rows have empty class and unchecked toggles; counter reads `2 items left`.
  4. `Clear completed` is still visible (Done B exists); `#toggle-all` is unchecked; `.main` and `.footer` remain.
- **Pass/Fail:** PASS if URL, selection, and visible set match; FAIL if completed row appears or count changes.

#### FLT-03 · [Positive] Clicking Completed shows only completed todos and updates the hash

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`; complete `Done B`.
- **Steps:**
  1. Click the `Completed` filter link.
  2. Inspect URL, selected link, visible titles, row class/check, counter, and Clear/toggle-all state.
- **Expected results:**
  1. URL becomes `https://demo.playwright.dev/todomvc/#/completed`; only `Completed` is selected.
  2. Only `Done B` is rendered, with class `completed` and checked toggle.
  3. Counter reads `2 items left` (active total, not visible count).
  4. `Clear completed` is visible; `#toggle-all` is unchecked; `.main` and `.footer` remain.
- **Pass/Fail:** PASS if URL, selection, visible completed row, and global counter match; FAIL otherwise.

#### FLT-04 · [Positive] Clicking All restores every todo and the `#/` hash

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`; complete `Done B`; click `Active`, then `Completed`.
- **Steps:**
  1. Click the `All` filter link.
  2. Inspect URL, selected link, visible titles/classes, and counter.
- **Expected results:**
  1. URL becomes `https://demo.playwright.dev/todomvc/#/`; only `All` is selected.
  2. Both rows are visible in creation order: `Active A` (empty class, unchecked) then `Done B` (class `completed`, checked).
  3. Counter reads `1 item left`.
- **Pass/Fail:** PASS if both rows and All selection/URL are restored; FAIL otherwise.

#### FLT-05 · [Edge] Direct load of `#/active` with an empty list: adding shows the todo immediately

- **Precondition / starting state:** Fresh state; no todos.
- **Steps:**
  1. Navigate directly to `https://demo.playwright.dev/todomvc/#/active`.
  2. Observe initial shell.
  3. Add `Fresh Active Task`.
  4. Inspect URL, rows, classes, count, selected link, toggle-all, and Clear button.
- **Expected results:**
  1. Initially the app shows the empty shell: no `.main`, `.footer`, rows, or filter links; no error.
  2. After adding, `Fresh Active Task` appears immediately as a row with empty class and unchecked toggle.
  3. URL remains `#/active`; `Active` is selected; counter `1 item left`; `#toggle-all` unchecked; `Clear completed` absent; `.main`/`.footer` now present.
- **Pass/Fail:** PASS if the new active todo is immediately visible under the Active route; FAIL if it is hidden or the hash changes.

#### FLT-06 · [Edge] Direct load of `#/completed` with an empty list: newly added active todos are saved but hidden

- **Precondition / starting state:** Fresh state; no todos.
- **Steps:**
  1. Navigate directly to `https://demo.playwright.dev/todomvc/#/completed`.
  2. Observe the initial shell.
  3. Add `Hidden in completed`.
  4. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and storage.
  5. Add `Also hidden`; inspect again.
  6. Click `Active`; inspect visible titles and URL.
- **Expected results:**
  1. Initially there are no `.main`, `.footer`, rows, or filter links.
  2. After adding `Hidden in completed`: storage has one active todo; `.main` and `.footer` now appear; `Completed` is selected; counter reads `1 item left`; zero `.todo-list li` rows are rendered; `Clear completed` is absent; `#toggle-all` is unchecked.
  3. After adding `Also hidden`: storage has two active todos; counter reads `2 items left`; still zero rows rendered.
  4. After clicking `Active`, URL becomes `#/active`, `Active` is selected, and both titles appear in order (`Hidden in completed`, `Also hidden`) with counter `2 items left`.
- **Pass/Fail:** PASS if both active todos are saved and counted but hidden under Completed until switching filters; FAIL otherwise.

#### FLT-07 · [Positive] Reloading on a filtered route preserves saved data and the selected filter

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`; complete `Done B`.
- **Steps:**
  1. Click `Active`; reload the page; inspect URL, selected link, visible rows, counter, and storage.
  2. Click `Completed`; reload the page; inspect the same items.
- **Expected results:**
  1. After Active reload: URL is `#/active`; `Active` selected; visible rows `Active A`, `Active C`; counter `2 items left`; storage still has all three todos with Done B completed.
  2. After Completed reload: URL is `#/completed`; `Completed` selected; only `Done B` visible with class `completed` and checked toggle; counter `2 items left`; storage still intact.
- **Pass/Fail:** PASS if both reloads preserve data, route, and filtered visibility; FAIL if data is lost or All is shown.

#### FLT-08 · [Positive] Browser Back and Forward navigate between filter states and hashes

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; complete `Task B` (All selected at `#/`).
- **Steps:**
  1. Click `Active`, then `Completed`, then `All`, then `Active`; confirm each state.
  2. Press browser `Back` once; inspect state.
  3. Press `Back` again; inspect state.
  4. Press `Back` a third time; inspect state.
  5. Press `Forward` once; inspect state.
  6. Press `Forward` again; inspect state.
- **Expected results:**
  1. Click sequence states: Active = `#/active`, only Task A; Completed = `#/completed`, only Task B; All = `#/`, both; Active = `#/active`, only Task A; each with its matching link selected.
  2. Back 1: URL `#/`, `All` selected, both rows visible, counter `1 item left`.
  3. Back 2: URL `#/completed`, `Completed` selected, only Task B visible (completed/checked).
  4. Back 3: URL `#/active`, `Active` selected, only Task A visible (active/unchecked).
  5. Forward 1: URL `#/completed`, `Completed` selected, only Task B visible.
  6. Forward 2: URL `#/`, `All` selected, both rows visible.
- **Pass/Fail:** PASS if every Back/Forward step restores URL, selected link, and visible rows; FAIL on any desynchronization.

#### FLT-09 · [Edge] Toggling a todo in Active view makes it disappear while keeping route and selection

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`; complete `Done B`; click `Active` (shows Active A, Active C).
- **Steps:**
  1. Click the checkbox on `Active A`.
  2. Inspect URL, visible rows, selected link, counter, toggle-all, Clear button, and storage.
- **Expected results:**
  1. `Active A` disappears from the Active list; only `Active C` remains visible.
  2. URL stays `#/active`; `Active` stays selected.
  3. Counter reads `1 item left`; `#toggle-all` stays unchecked; `Clear completed` is visible; `.main`/`.footer` remain.
  4. Storage shows Active A `completed: true`, Active C false, Done B true.
- **Pass/Fail:** PASS if the row hides and controls match; FAIL if the route changes or the completed row stays visible.

#### FLT-10 · [Edge] Toggling the only visible completed todo in Completed view hides it and updates the global count

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`; complete `Done B`; click `Completed` (shows only Done B).
- **Steps:**
  1. Click the checkbox on `Done B`.
  2. Inspect URL, rows, selected link, counter, toggle-all, Clear button, main/footer, and storage.
- **Expected results:**
  1. Zero rows are rendered in the Completed view (all three todos are now active).
  2. URL stays `#/completed`; `Completed` remains selected; `.main` and `.footer` remain; no empty-state message.
  3. Counter reads `3 items left`; `#toggle-all` is unchecked; `Clear completed` is absent.
  4. Storage shows all three todos `completed: false`.
- **Pass/Fail:** PASS if Done B disappears, count becomes 3, Clear hides, and route remains Completed; FAIL otherwise.

#### FLT-11 · [Edge] Completed view with only active todos is empty but keeps footer, counter, and filters

- **Precondition / starting state:** Fresh state; add `Active A`, `Active C` (both active).
- **Steps:**
  1. Click `Completed`.
  2. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and page text.
- **Expected results:**
  1. URL is `#/completed`; `Completed` is selected; zero rows are rendered.
  2. `.main` and `.footer` remain; no empty-state message text appears.
  3. Counter reads `2 items left`; `#toggle-all` is unchecked; `Clear completed` is absent.
- **Pass/Fail:** PASS if the empty Completed view matches all listed controls; FAIL if footer disappears or any placeholder text is invented.

#### FLT-12 · [Edge] Active view with only completed todos is empty and shows 0 items left

- **Precondition / starting state:** Fresh state; add `Done B`, `Done D`; click `#toggle-all` so both are completed.
- **Steps:**
  1. Click `Active`.
  2. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and page text.
- **Expected results:**
  1. URL is `#/active`; `Active` is selected; zero rows are rendered.
  2. `.main` and `.footer` remain; no empty-state message text appears.
  3. Counter reads `0 items left`; `#toggle-all` is checked; `Clear completed` is visible.
- **Pass/Fail:** PASS if the empty Active view matches all listed controls; FAIL if footer disappears or Clear/toggle-all state is wrong.

#### FLT-13 · [Edge] Toggle-all works from an empty filtered list and can reveal todos

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`, `Active C`; complete `Done B`; click `Active` (shows Active A and Active C).
- **Steps:**
  1. Click the checkbox on `Active A` and then on `Active C` so all three todos are completed.
  2. Inspect the empty Active view, toggle-all, counter, and Clear button.
  3. Click `#toggle-all`.
  4. Inspect visible rows, counter, Clear button, toggle-all, URL, and selected link.
- **Expected results:**
  1. After step 1: zero rows visible; `#toggle-all` is checked; counter reads `0 items left`; `Clear completed` is visible; URL still `#/active`, `Active` selected.
  2. After clicking `#toggle-all`: all three todos become active and all three appear in order `Active A`, `Done B`, `Active C` with empty classes.
  3. Counter reads `3 items left`; `Clear completed` disappears; `#toggle-all` is unchecked; URL stays `#/active`; `Active` stays selected.
- **Pass/Fail:** PASS if toggle-all affects all todos even from the empty filtered view and reveals them; FAIL otherwise.

#### FLT-14 · [Negative] Unknown, wrong-case, and trailing-slash hashes on fresh load fall back to All without changing the hash

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`; complete `Done B` (this context now has two saved todos).
- **Steps:**
  1. Open a new tab in the same browser context directly at `https://demo.playwright.dev/todomvc/#/bogus`.
  2. Inspect URL, visible rows, selected link, counter, and console errors.
  3. Open another tab at `https://demo.playwright.dev/todomvc/#/ACTIVE`; inspect the same.
  4. Open another tab at `https://demo.playwright.dev/todomvc/#/active/`; inspect the same.
- **Expected results:**
  1. For each tab, the hash remains exactly `#/bogus`, `#/ACTIVE`, or `#/active/` (no redirect to `#/`).
  2. Each tab shows both todos (`Active A` active, `Done B` completed/checked), `All` selected, counter `1 item left`.
  3. No uncaught errors occur and no todo data is lost.
- **Pass/Fail:** PASS if all three unknown/case/trailing-slash routes show the All view with All selected and unchanged hash; FAIL if redirected, blank, or errored.

#### FLT-15 · [Edge] Hash-only navigation to an unknown hash keeps the previously active filter until a reload

- **Precondition / starting state:** Fresh state; add `Active A`, `Done B`; complete `Done B`; click `Completed` (only Done B visible, `Completed` selected).
- **Steps:**
  1. In DevTools Console (or address bar without reloading), execute `location.hash = '#/bogus'`.
  2. Wait for the hash change (short wait/retry); inspect URL, selected link, visible rows, and counter without reloading.
  3. Reload the page; inspect URL, selected link, visible rows, and counter again.
- **Expected results:**
  1. Without reload: URL hash becomes `#/bogus`, but the app does **not** reset to All: `Completed` remains selected and only `Done B` remains visible; counter still reads `1 item left`; no error is thrown and storage is unchanged.
  2. After reload: URL hash is still `#/bogus`, and the app now falls back to the All view — both `Active A` and `Done B` are visible, `All` is selected, counter reads `1 item left` (same fallback as FLT-14).
- **Pass/Fail:** PASS if the hash-only behavior and the post-reload fallback above are reproduced exactly; FAIL if the filter resets before reload or the app crashes on this hash-only change.

---

### 7.7 Empty States and Clear-All Lifecycle

#### EMP-01 · [Edge] Clearing all completed from All view leaves the bare shell; adding afterward restores the app

- **Precondition / starting state:** Fresh state; add `A`, `B`; click `#toggle-all` so both are completed.
- **Steps:**
  1. Click `Clear completed`.
  2. Inspect hash, rows, main/footer, page text, focus, and storage.
  3. Type `Fresh Start` in the new-todo field and press `Enter`.
  4. Inspect rows, class, counter, selected link, toggle-all, and Clear button.
- **Expected results:**
  1. After clearing: zero rows; `.main` and `.footer` absent; no empty-state text; hash stays `#/`; focus on `BODY`; storage is `[]`.
  2. After adding: one active row `Fresh Start` with empty class and unchecked toggle; counter `1 item left`; `.main`/`.footer` return; `All` selected; `#toggle-all` unchecked; `Clear completed` absent.
- **Pass/Fail:** PASS if empty shell and subsequent re-add both match; FAIL if any control or row persists while empty or fails to return after adding.

#### EMP-02 · [Edge] Clearing all completed while on Completed route leaves the hash and hides the next new todo

- **Precondition / starting state:** Fresh state; add `A`, `B`; click `#toggle-all` (both completed); click `Completed` (both visible, Completed selected).
- **Steps:**
  1. Click `Clear completed`.
  2. Inspect URL, rows, main/footer, selected link, counter, focus, and storage.
  3. Add `After clear in completed route`.
  4. Inspect URL, rows, main/footer, selected link, counter, toggle-all, Clear button, and storage.
  5. Click `Active`; inspect visible rows.
- **Expected results:**
  1. After step 1: hash stays `#/completed`; rows 0; main/footer absent; no selected link visible; counter absent; focus on `BODY`; storage `[]`.
  2. After adding: hash still `#/completed`; `.main`/`.footer` reappear; `Completed` selected; counter reads `1 item left`; zero rows rendered; `#toggle-all` unchecked; `Clear completed` absent; storage contains that active todo.
  3. After clicking `Active`: URL `#/active`, `Active` selected, and `After clear in completed route` appears as an active row.
- **Pass/Fail:** PASS if the cleared-but-route-retained behavior and hidden new todo match; FAIL if the route resets, the new todo appears under Completed, or state is lost.

---

### 7.8 Persistence and `localStorage`

#### PST-01 · [Positive] `react-todos` schema and updates across add, toggle, edit, delete, and clear

- **Precondition / starting state:** Fresh state; app open at Base URL.
- **Steps:**
  1. Add `Task A`, `Task B`; inspect `localStorage.getItem('react-todos')`.
  2. Complete `Task A`; inspect storage.
  3. Double-click `Task A`, change it to `Task A edited`, press `Enter`; inspect storage.
  4. Hover `Task B`, click its `Delete` button; inspect storage.
  5. Click `Clear completed`; inspect storage.
- **Expected results:**
  1. After step 1: JSON parses to two objects, each with keys `id`, `title`, `completed` (plus no extra UI fields); IDs are distinct 36-character UUID v4-style strings; titles are `Task A`, `Task B`; `completed` both `false`.
  2. After step 2: Task A object keeps the same `id` and `title`, with `completed: true`; Task B unchanged.
  3. After step 3: Task A keeps the same `id` and `completed: true`, with `title: "Task A edited"`; Task B unchanged.
  4. After step 4: array has only the Task A object (edited title, completed true).
  5. After step 5: stored string is exactly `[]`.
- **Pass/Fail:** PASS if every storage snapshot matches the UI and IDs persist across toggle/edit; FAIL on missing keys, changed IDs, stale values, or invalid JSON.

#### PST-02 · [Positive] Reload restores titles, order, completion state, counter, and controls

- **Precondition / starting state:** Fresh state; add `Persist A`, `Persist B`, `Persist C`; complete `Persist B`.
- **Steps:**
  1. Record rows, counter, and storage.
  2. Reload the page.
  3. Inspect rows, classes, checkboxes, counter, toggle-all, Clear button, and storage.
- **Expected results:**
  1. URL after reload is `#/` with `All` selected.
  2. Rows in order: `Persist A` (empty, unchecked), `Persist B` (`completed`, checked), `Persist C` (empty, unchecked).
  3. Counter reads `2 items left`; `Clear completed` is visible; `#toggle-all` is unchecked.
  4. Storage still holds the same three objects (titles, completed flags, IDs).
- **Pass/Fail:** PASS if all three rows and controls survive reload identically; FAIL if data is lost or reset to active.

#### PST-03 · [Positive] A new tab in the same browser context shares saved todos and starts in All

- **Precondition / starting state:** Fresh state; add `Persist A`, `Persist B`, `Persist C`; complete `Persist B`; click `Active` in the first tab (URL `#/active`).
- **Steps:**
  1. Open a new tab in the same browser context and navigate to `https://demo.playwright.dev/todomvc/` (no hash).
  2. Inspect URL, selected link, visible rows, counter, Clear button, and storage in the new tab.
- **Expected results:**
  1. New tab URL normalizes to `#/`; `All` is selected.
  2. All three todos are visible in creation order with `Persist B` completed/checked; counter `2 items left`; `Clear completed` visible.
  3. Storage in the new tab matches the original saved array. The first tab’s filter choice is not stored globally.
- **Pass/Fail:** PASS if storage is shared and the new tab starts in All with correct state; FAIL if the new tab is empty or inherits a persisted filter unexpectedly.

#### PST-04 · [Positive] Fresh context is empty; clearing localStorage and reloading removes saved todos

- **Precondition / starting state:** New browser context with no saved data.
- **Steps:**
  1. Open Base URL and inspect rows and `react-todos` (fresh context).
  2. Add `Temp`, then set `location.hash = '#/completed'`.
  3. In Console, run `localStorage.clear()`.
  4. Reload the page; inspect URL, rows, main/footer, counter, selected links, and `react-todos`.
- **Expected results:**
  1. Before adding: zero rows; `react-todos` is `null`.
  2. After clearing and reloading: URL still ends in `#/completed`; zero rows; `.main`, `.footer`, counters, and filter links are absent; no link shows selected; `react-todos` is `null`.
- **Pass/Fail:** PASS if fresh context starts empty and clearing storage empties the app on reload while preserving the hash; FAIL if stale todos remain.

#### PST-05 · [Negative] Corrupt `react-todos` JSON breaks initialization (observed robustness limitation)

- **Precondition / starting state:** Fresh state; Base URL open.
- **Steps:**
  1. In Console, run `localStorage.setItem('react-todos', '{not valid json')`.
  2. Reload and wait for load.
  3. Inspect page errors, presence of `input.new-todo`, `.main`, `.footer`, rows, and the stored value.
  4. Attempt to recover by running `localStorage.clear()` and reloading.
- **Expected results (current observed behavior):**
  1. Reload throws one uncaught JSON parse error in the console (Chrome: `Expected property name or '}' in JSON at position 1`; exact wording may vary by browser).
  2. The React app does not initialize: zero `input.new-todo`, zero `.main`, zero `.footer`, zero todo rows. The static banner, heading, and info text may remain, but there is no usable input.
  3. `localStorage.getItem('react-todos')` still equals `{not valid json` until cleared.
  4. After `localStorage.clear()` and reload, the normal empty app shell returns.
- **Pass/Fail:** PASS if this current limitation is reproduced; FAIL if a different error/state occurs. If the product requires graceful recovery from corrupt storage, record this as a defect and treat the current outcome as a failure against that requirement.

---

### 7.9 Keyboard and Accessibility

> Editing-key shortcuts (`Enter`, `Escape`, `Tab`, `Shift+Tab`) are also covered directly in EDT-02, EDT-04, EDT-05, and EDT-08. KBD-01–06 verify positive keyboard operation and accessible naming; KBD-07–09 record observed accessibility gaps.

#### KBD-01 · [Positive] Initial autofocus and empty-page Tab order

- **Precondition / starting state:** Fresh state; app open at Base URL with no todos.
- **Steps:**
  1. Inspect `document.activeElement` on load.
  2. Press `Tab` repeatedly from the new-todo field, recording focused page elements until new-todo is reached again (browser chrome may receive focus at the wrap point).
- **Expected results:**
  1. On load, the active element is `input.new-todo`.
  2. The focused elements after new-todo are: info link `Remo H. Jansen`, then link `TodoMVC`, then a `BODY` stop (Tab moves focus to the document body, which has no focusable element), then the banner link `real TodoMVC app.`, then back to `input.new-todo`.
  3. No todo controls (toggle-all, toggles, filters, Clear) are reachable because none exist.
- **Pass/Fail:** PASS if autofocus is on new-todo and the empty page’s tabbable elements are only those controls/links in that observed order (including the `BODY` stop); FAIL otherwise.

#### KBD-02 · [Positive] Keyboard-only todo creation and retained focus

- **Precondition / starting state:** Fresh state; app open at Base URL; new-todo auto-focused.
- **Steps:**
  1. Without clicking, type `Keyboard task one` and press `Enter`.
  2. Without clicking, type `Keyboard task two` and press `Enter`.
  3. Inspect rows, field value, active element, and counter; then press `Tab` once.
- **Expected results:**
  1. `Keyboard task one` is added by Enter; field clears and remains focused.
  2. `Keyboard task two` is added second; field clears and remains focused; titles are in order and counter reads `2 items left`.
  3. After one Tab, focus moves to `#toggle-all`.
- **Pass/Fail:** PASS if both todos can be added entirely by keyboard with focus retained; FAIL if focus is lost or the field is not cleared.

#### KBD-03 · [Positive] Populated Tab order exposes toggles, filters, and Clear completed while skipping hidden controls

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; complete `Task B` (Clear completed visible). Focus `input.new-todo`.
- **Steps:**
  1. Press `Tab` repeatedly and record each focused app control until new-todo is reached again.
- **Expected results:**
  1. The app focus order is: `#toggle-all` → `Toggle Todo` (Task A) → `Toggle Todo` (Task B) → `All` → `Active` → `Completed` → `Clear completed` → `Remo H. Jansen` → `TodoMVC` → `BODY` (one Tab stop with no focusable element) → `real TodoMVC app.` → `input.new-todo`.
  2. Non-hovered `Delete` buttons and hidden `Edit` inputs are not in the Tab sequence.
  3. No element outside that list receives focus inside the app.
- **Pass/Fail:** PASS if the observed tab order (including the `BODY` stop before the banner link) and skipped hidden controls match; FAIL if hidden controls receive focus or any listed control is skipped.

#### KBD-04 · [Positive] Space toggles individual todos and toggle-all

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; focus `input.new-todo`.
- **Steps:**
  1. Press `Tab` twice to focus the `Task A` checkbox; press `Space`.
  2. Inspect A, counter, and Clear; press `Space` again.
  3. Focus `#toggle-all`; press `Space`; inspect all rows/counter/toggle-all/Clear.
  4. Press `Space` again on `#toggle-all`; inspect the same.
- **Expected results:**
  1. First Space: Task A gains `completed`, is checked; counter `1 item left`; Clear visible.
  2. Second Space: Task A returns to empty/unchecked; counter `2 items left`; Clear absent.
  3. Space on toggle-all: both rows become `completed`/checked; toggle-all checked; counter `0 items left`; Clear visible.
  4. Second Space on toggle-all: both rows become empty/unchecked; toggle-all unchecked; counter `2 items left`; Clear absent.
- **Pass/Fail:** PASS if Space activates both individual and global checkboxes exactly as clicks do; FAIL otherwise.

#### KBD-05 · [Positive] Enter activates filter links and Clear completed

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; complete `Task B`.
- **Steps:**
  1. Focus the `Active` link using Tab; press `Enter`; inspect URL/selection/visible rows.
  2. Focus `Completed`; press `Enter`; inspect.
  3. Focus `All`; press `Enter`; inspect.
  4. Focus `Clear completed`; press `Enter`; inspect rows, counter, Clear, and toggle-all.
- **Expected results:**
  1. Active link + Enter: URL `#/active`; Active selected; only Task A visible.
  2. Completed link + Enter: URL `#/completed`; Completed selected; only Task B visible.
  3. All link + Enter: URL `#/`; All selected; both rows visible.
  4. Clear button + Enter: Task B is removed; Task A remains active; counter `1 item left`; Clear absent; toggle-all unchecked.
- **Pass/Fail:** PASS if every link/button activates with Enter and state matches; FAIL otherwise.

#### KBD-06 · [Positive] Controls expose the observed accessible names and roles

- **Precondition / starting state:** Fresh state; add `Accessible task`.
- **Steps:**
  1. With the pointer off the list, inspect the accessibility tree for the new-todo field, toggle-all checkbox, list/listitem, item controls, filter links, and count/footer regions.
  2. Hover the todo row so the Delete button becomes visible; inspect the row’s accessibility tree.
  3. Click the row’s toggle to complete it, then double-click the title to enter edit mode; inspect the row again.
- **Expected results:**
  1. New-todo is a textbox named `What needs to be done?`, with no explicit `aria-label` (name comes from the placeholder).
  2. Toggle-all is a checkbox whose accessible name is observed as `❯Mark all as complete` (label text prefixed with the decorative `❯` glyph rendered by CSS). The list exposes list/listitem structure; `<strong>1</strong>` + `item left` is exposed as the count.
  3. With the pointer off the row, the active row exposes only checkbox `Toggle Todo` (unchecked) and text `Accessible task`; the `Delete` button is absent from the accessibility tree while `display: none`. After hovering, the row also exposes button `Delete` (whose rendered glyph is `×`).
  4. Filter links expose names `All`, `Active`, `Completed`; when a todo is completed, a button named `Clear completed` appears; the counter exposes the number and `item/items left` text.
  5. In edit mode, the row exposes a textbox named `Edit` containing the title value, while the view’s toggle/delete are hidden; when not editing, every row’s `input.edit` is hidden (`display: none`) and exposes no textbox.
- **Pass/Fail:** PASS if these roles, names, and visibility states match; FAIL if a control is unnamed or exposes a conflicting role/name.

#### KBD-07 · [Accessibility Gap] Delete buttons are hover-dependent and skipped by Tab unless the row is hovered

- **Precondition / starting state:** Fresh state; add `Row A`, `Row B`.
- **Steps:**
  1. Without hovering either row, focus `input.new-todo` and press `Tab` repeatedly through the item controls and filters.
  2. Make `input.new-todo` focused again, move the pointer over `Row A` (so its Delete button becomes `display: block`), then press `Tab` three times and record focus.
- **Expected results (current observed behavior):**
  1. Without hover, the Tab sequence after new-todo is `#toggle-all` → Row A `Toggle Todo` → Row B `Toggle Todo` → `All` → `Active` → `Completed` → info links; no `Delete` button receives focus.
  2. With pointer hovering Row A, the sequence becomes `#toggle-all` → Row A `Toggle Todo` → Row A `Delete` button → Row B `Toggle Todo`.
  3. Therefore Delete is not operable by keyboard alone without a mouse hovering its row.
- **Pass/Fail:** PASS if this hover-dependent behavior is reproduced; FAIL if behavior differs. This documents an accessibility gap for keyboard-only deletion.

#### KBD-08 · [Accessibility Gap] Editing cannot be started from the keyboard

- **Precondition / starting state:** Fresh state; add `Task`.
- **Steps:**
  1. Single-click the title label; confirm no edit mode.
  2. Focus `input.new-todo`, press `Tab` through the app controls and observe that no `Edit` input receives focus.
  3. In Console, run `document.querySelector('[data-testid="todo-title"]').focus()` and inspect `document.activeElement` and the row class; then press `Enter` and `Space` while the page has focus.
  4. Double-click the title with the mouse and observe edit mode.
- **Expected results (current observed behavior):**
  1. Single click and keyboard Tab never start editing.
  2. Calling `.focus()` on the title label does not move focus to it: `document.activeElement` remains `BODY` (label is not focusable); row has no `editing` class.
  3. Pressing `Enter` or `Space` does not enter edit mode.
  4. Only a mouse double-click adds class `editing` and focuses `input.edit`.
- **Pass/Fail:** PASS if this limitation is reproduced; FAIL if behavior differs. This documents an accessibility gap for keyboard-only editing.

#### KBD-09 · [Accessibility Gap] Focused controls have no visible focus outline

- **Precondition / starting state:** Fresh state; add `Task A`, `Task B`; complete `Task B` so Clear completed appears.
- **Steps:**
  1. Focus `input.new-todo` via keyboard and read `getComputedStyle(el)` for outline width/style and box-shadow.
  2. Tab to `#toggle-all` and then to the `Active` filter link (non-selected). Read computed outline and box-shadow for each.
  3. Compare with the `All` link, which is selected but not focused.
- **Expected results (current observed behavior):**
  1. CSS includes `:focus { outline: 0; }`; focused `input.new-todo` has `outline-style: none` / `outline-width: 0px` and no focus-ring box-shadow (only the normal inset input shadow).
  2. Focused filter link `Active` has `outline-style: none` / `outline-width: 0px`, no box-shadow; no focus-specific border appears. The selected `All` link has only its persistent selection border.
  3. No visible focus indicator distinguishes keyboard focus on these controls.
- **Pass/Fail:** PASS if the absence of a visible focus outline is reproduced; FAIL if behavior differs. This documents an accessibility gap against visible-focus expectations.

---

## 8. Coverage Traceability

| Requested area | Covered by |
|---|---|
| Initial/empty state and static UI | ADD-01, EMP-01, EMP-02, KBD-01, KBD-06 |
| Adding todos and focus behavior | ADD-01–ADD-11, KBD-02 |
| Trimming, whitespace validation, drafts | ADD-04, ADD-05, ADD-06, ADD-07, EDT-03, EDT-07, EDT-08 |
| Duplicates, long text, Unicode/special/HTML | ADD-08, ADD-09, ADD-10, EDT-10, EDT-11, EDT-15 |
| Completing/uncompleting and toggle-all | TOG-01–TOG-05, ADD-11, FLT-13, KBD-04 |
| Counter wording and behavior | CNT-01, CNT-02, TOG-01–TOG-05, CLR-01 |
| Clear completed | CLR-01–CLR-04, EMP-01, EMP-02, KBD-05 |
| Editing (Enter, blur, Tab, Escape, empty deletion, filtered edits) | EDT-01–EDT-15, KBD-08 |
| Deletion and hover reveal | DEL-01–DEL-05, KBD-07 |
| Filters (All/Active/Completed) and filtered toggling | FLT-01–FLT-13, CLR-03, CLR-04, EDT-14 |
| Hash URLs, direct routes, reload, Back/Forward, unknown routes | ADD-01, FLT-05–FLT-08, FLT-14, FLT-15, EMP-02, PST-04 |
| Empty filtered views and empty-state behavior | FLT-06, FLT-10, FLT-11, FLT-12, EMP-01, EMP-02, ADD-01 |
| Persistence and `localStorage` schema | PST-01–PST-05 |
| Keyboard operation and accessible names | KBD-01–KBD-06, EDT-02, EDT-04, EDT-05, EDT-08 |
| Observed accessibility gaps | KBD-07, KBD-08, KBD-09 |
| Robustness/negative validation | ADD-04, ADD-05, ADD-06, TOG-03, EDT-06, EDT-07, EDT-09, FLT-14, PST-05 |

### 8.1 Test type counts

- Positive: 34
- Negative: 9
- Edge: 27
- Accessibility Gap verification: 3
- Total: 73
