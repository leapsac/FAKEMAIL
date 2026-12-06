# Dual Profile Conversation System — Implementation Plan

Add a two-participant email simulation system (`Sunny Rajput` and `John Roy`) to the existing Gmail-inspired desktop application so users can switch active senders from the left sidebar, customize both profiles and uploaded photos, control conversation and per-message timestamps, and exchange messages inside one shared Gmail-formatted thread without altering the approved layout or visual design.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> All four product and UX choices confirmed during clarification are locked into this plan and will be implemented strictly without modifying existing Gmail colors, typography, or conversation styling.

- **Confirmed Decision 1 — Profile Editor Presentation**: Opens as a clean **centered modal dialog** launched from the left sidebar, leaving the main email workspace unobstructed when closed.
- **Confirmed Decision 2 — Shared Conversation Initialization**: Uses a **dedicated shared conversation thread** between Sunny Rajput and John Roy at the top of the Inbox, while **preserving all existing Inbox and folder threads** intact.
- **Confirmed Decision 3 — Individual Message Timestamp Editing**: Users can edit any existing message's timestamp **both by clicking directly on the timestamp** and **via the message's More options (`⋮`) menu**.
- **Confirmed Decision 4 — Header vs. Sidebar Isolation**: Profile-switching controls and active-sender indicators remain **strictly inside the left sidebar**; the top-right header avatar stays independent, and no switching banners or notifications ever appear inside the email conversation feed.

---

### 1. Overview & Core Concept

- **What It Does**: Enables realistic back-and-forth email exchanges between two independent fictional personas (`Sunny Rajput <sunny@example.com>` and `John Roy <john@example.com>`) inside one shared Gmail conversation thread, complete with live profile switching, photo upload, customizable date/time formatting, and browser persistence.
- **Target Audience / Persona**: Users demonstrating or testing multi-party email threads inside a standalone Gmail desktop simulation.
- **Key Value**: Lets one operator author both sides of an authentic Gmail thread seamlessly—sending, replying, editing sender identities, and adjusting individual timestamps—while keeping every existing Gmail feature (Inbox list, folders, labels, search, Compose, Quick Settings) 100% intact.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Switch Active Sender (Left Sidebar)**: Below the sidebar navigation/labels, a compact, dark-charcoal control block displays `Current Profile: Sunny Rajput` alongside a clean `Switch to John` action button and a `Profile Editor` button. Clicking switches the active profile instantaneously with zero page reload and zero visual banners inside the conversation.
  2. **Customize Profiles & Photo Upload (Centered Modal)**: Clicking `Profile Editor` opens a centered white modal dialog (`rounded-2xl`) matching Gmail's Material light surface (`#ffffff`, `#f2f6fc` header, `#0b57d0` primary Save button). A top segmented selector switches between `Sunny Profile` and `John Profile` to edit Display Name, Email Address, Profile Photo (`JPG`, `JPEG`, `PNG`, `WEBP` file input with instant preview and replace support), and Date/Time formatting defaults, with `Save Changes` and `Cancel`.
  3. **Shared Gmail Conversation Exchange**: Opening the dedicated Sunny & John shared thread shows standard Gmail message cards—never chat bubbles. Composing a new message or using inline `Reply` automatically stamps the currently active profile as the sender (`Sunny Rajput` or `John Roy`) and targets the other participant as recipient. Switching profiles keeps the exact same conversation open so the second participant immediately sees and replies to the first participant's message.
  4. **Custom Date & Time & Per-Message Timestamp Editing**: Both the floating Compose window and the inline Reply box include an optional custom timestamp control (date picker, time picker, or quick reset to current local time). Existing messages allow editing their timestamp either by clicking the message timestamp or choosing `Edit timestamp` from the `⋮` More options menu, opening a compact inline/popover timestamp editor.
  5. **Live Identity Synchronization**: Updating Sunny's or John's display name, email address, or uploaded photo in the Profile Editor immediately updates every message authored by that profile across the shared conversation and thread list while preserving each message's original sender attribution.

- **Visual Identity & Theme**:
  - *Strict Preservation*: Retains the `#181818` dark charcoal outer shell (Header & Left Sidebar) and `#ffffff` rounded-2xl main workspace, `Roboto` typography, Gmail `40px` avatar + `16px` gutter alignment, `#0b57d0` primary buttons, and existing `DEMO` header indicator.
  - *Sidebar Integration*: Compact profile switcher card uses `#2e2f33` / `#3c4043` neutral surfaces, `#e3e3e3` crisp text, and `1px` subtle `#5f6368/40` borders so it blends naturally at the bottom of the left sidebar (and collapses cleanly to a compact avatar/edit icon in collapsed-rail mode).
  - *Modal & Popover Precision*: Centered Profile Editor modal and timestamp popover follow Gmail's `1px solid #e0e2e0` hairline borders, subtle elevation, and tabular numerals (`tabular-nums`) for all dates and times.

- **Interactive Feedback & Motion**:
  - Instant profile switching (`0ms` state swap), crisp `<= 150ms` hover states, inline validation for empty names/emails or invalid image types, image preview before saving, and subtle bottom-left Gmail snackbar confirmation when profiles or timestamps are saved.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Profile-Linked Message Attribution (`senderProfileId`)**
  - *Chosen Approach*: Store an immutable `senderProfileId` (`'sunny' | 'john'`) on dual-profile messages alongside resolved display fields, and dynamically resolve display name, email, and avatar from the live profile store during rendering.
  - *Why*: Guarantees two critical invariants simultaneously: (1) messages never lose who sent them when switching profiles, and (2) editing Sunny's or John's name, email, or photo immediately updates every historical message from that profile across the conversation.
  - *Alternatives Considered*: Snapshotting static name/email strings at send time—rejected because later profile edits would leave stale sender details on earlier messages.

- **Decision 2 — Local Storage + Client-Side Image Optimization for Uploaded Photos**
  - *Chosen Approach*: Persist profiles, active profile ID, date/time preferences, and all threads in `localStorage`, while normalizing uploaded `JPG`/`JPEG`/`PNG`/`WEBP` profile images onto a crisp `256×256` canvas Data URL before saving.
  - *Why*: Keeps persistence unified, synchronous on page load (zero async flicker on refresh), and safely within `localStorage` quota even when users upload multi-megabyte photos from disk.
  - *Alternatives Considered*: Separate `IndexedDB` blob store—unnecessary complexity for avatar thumbnails and introduces async hydration flicker before first paint.

- **Decision 3 — Unified Date & Time Formatting Engine**
  - *Chosen Approach*: Build a pure date/time formatter accepting explicit `dateFormat` (e.g., `MMM D, YYYY`, `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`) and `timeFormat` (`12h` AM/PM vs `24h`), while also allowing custom manual timestamp overrides per message.
  - *Why*: Ensures consistent `tabular-nums` rendering across message headers, collapsed rows, and list dates, while respecting custom overrides untouched when switching between Sunny and John.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Top Header (Unchanged: Hamburger, Gmail + DEMO, Search, Settings, Avatar) │
└────────────────────────────────────────────────────────────────────────────┘
       │
       ├──────────────────────────┐
       ▼                          ▼
┌──────────────────────┐   ┌─────────────────────────────────────────────────┐
│  Left Sidebar        │   │  Main Rounded White Workspace                   │
│  • Compose Button    │   │  ┌───────────────────────────────────────────┐  │
│  • Folders & Labels  │   │  │ Toolbar (Back, Archive, Spam, Delete, ...)│  │
│  ┌────────────────┐  │   │  └───────────────────────────────────────────┘  │
│  │ Profile Switch │  │   │  ┌───────────────────────────────────────────┐  │
│  │ • Active Badge │  │   │  │ Shared Conversation Feed / Inbox List     │  │
│  │ • SwitchBtn    ├──┼───┼─▶│ • Resolves senderProfileId -> Sunny/John  │  │
│  │ • EditorBtn    │  │   │  │ • Timestamp Click / ⋮ -> Timestamp Editor │  │
│  └───────┬────────┘  │   │  │ • Inline Reply (auto-uses Active Profile) │  │
└──────────┼───────────┘   │  └───────────────────────────────────────────┘  │
           │               └─────────────────────────────────────────────────┘
           ▼                                       ▲
┌──────────────────────┐                           │
│ Profile Editor Modal │                           │
│ • Sunny / John Tabs  │   ┌───────────────────────┴─────────────────────────┐
│ • Name, Email, Photo │──▶│  Local State Store + LocalStorage Persistence   │
│ • Date/Time Settings │   │  (Profiles, Active ID, Date Prefs, All Threads) │
└──────────────────────┘   └───────────────────────▲─────────────────────────┘
                                                   │
                           ┌───────────────────────┴─────────────────────────┐
                           │ Floating Compose Window                         │
                           │ • Auto-sends as Active Profile (Sunny or John)  │
                           │ • Optional Custom Timestamp Picker              │
                           └─────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - **Participant Profile**: `id` (`'sunny' | 'john'`), `name`, `email`, `avatarUrl`, `roleTitle` / `bio` optional metadata, and `accentColor`.
  - **Date & Time Preferences**: `dateFormat`, `timeFormat` (`'12h' | '24h'`), `useCustomDefault`, `customDate`, and `customTime`.
  - **Thread & Message Extensions**: Each message optionally carries `senderProfileId` (`'sunny' | 'john'`) plus `customTimestampIso` / formatted display strings so custom edits persist independently of profile switching.
  - **Dedicated Shared Thread**: Tagged as the shared Sunny–John conversation in the Inbox so both Sunny and John read, reply, and compose into the same thread continuously.

- **Interactive Component & State Mapping**:
  - **Sidebar Profile Switcher**: Reads `activeProfileId` and `profiles`; clicking `Switch to [Other]` flips `activeProfileId` immediately in state and `localStorage` without altering the open thread. Clicking `Profile Editor` opens the centered modal.
  - **Profile Editor Modal**: Maintains local draft copies of both profiles and date/time preferences; validates display name and email format; reads uploaded `JPG/JPEG/PNG/WEBP` files via `FileReader` + resized canvas preview; commits changes on `Save Changes` (updating all matching `senderProfileId` messages instantaneously) or discards edits on `Cancel`.
  - **Compose & Inline Reply Composers**: Automatically bind outgoing sender metadata to `profiles[activeProfileId]` and default recipient to the counterpart profile (`john@example.com` when Sunny is active, `sunny@example.com` when John is active). Submitting with an optional custom timestamp formats and appends the message directly into the shared conversation (and updates existing Compose so sending as Sunny/John appends to the shared thread when targeting the counterpart or selected thread, or creates a Sent item for unrelated recipients).
  - **Per-Message Timestamp Editor**: Triggered from either clicking the message timestamp or `Edit timestamp` in the `⋮` More menu; lets the user pick a custom date/time or format override and saves directly onto that message in `localStorage`.
