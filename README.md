# FriendShare

A friendly little social network — fixed and rebuilt from the original prototype.

## How to run

Just open `index.html` in any modern browser. No build step, no server, no dependencies.

> Want a quick tour? Log in with **`demo`** / **`demo`** — a pre-populated account.

## Files

```
friendshare/
├── index.html    Markup
├── styles.css    Theming, layout, components (light + dark)
├── app.js        All logic (auth, posts, photos, friends, etc.)
└── README.md     This file
```

---

## What was fixed

### Bugs in the original
- **Broken landing page layout.** The `#landing` div had no centering or padding, so the logo and login box rendered in the top-left corner. Rebuilt with a proper two-column hero.
- **Plain-text password storage.** Original saved passwords directly to `localStorage`. Now passwords are hashed with **SHA-256 + per-user salt** via the Web Crypto API.
- **Single-user only.** Original overwrote any existing account on registration. Now supports multiple accounts in a `users` map keyed by username.
- **No session persistence.** Original always returned to the login screen on refresh. Now restores the logged-in user automatically.
- **Per-user data leaked between accounts.** Posts/photos weren't scoped to a user. Now each account has its own isolated data.
- **Fragile dark mode.** Toggle worked by string-matching on the `background` style. Replaced with proper `data-theme` attribute + CSS variables.
- **Weak input validation.** Pre-filled placeholder values like `"Username"` would pass validation. Now validates length, characters, email format, and password match with clear inline errors.
- **XSS vulnerability in posts.** User-provided text was injected via `innerHTML` without escaping. Now all user content runs through an HTML escape helper.
- **No-op buttons.** Search button just `alert()`-ed. Like / comment / share didn't exist. All wired up now.
- **Broken photo storage.** Photos were stored as full-size base64 — quickly fills `localStorage` and crashes the tab. Now resized to max 1200px @ 82% JPEG quality before storage.
- **Confirm-password didn't actually match.** It was checked, but the error message used `alert()` instead of inline UI. Replaced with proper form errors.

### Code quality
- Separated HTML, CSS, and JS into three files instead of one giant blob.
- Wrapped all logic in an IIFE so nothing leaks to the global scope.
- Replaced inline `onclick=""` handlers with proper `addEventListener`.
- Added `aria-*` attributes for accessibility (modal, live regions, button labels).
- Added `prefers-reduced-motion` support.

---

## What was added

### Features
- **Demo account** — log in as `demo` / `demo` for a populated tour.
- **Multi-user accounts** with secure password hashing (SHA-256 + salt).
- **Session persistence** across page reloads.
- **Real post feed** — write, like, delete your posts. Sample posts from other "users" too.
- **Friend system** — add and remove friends from search; "online friends" sidebar updates live.
- **Search** — searches names, cities, and bios with instant filtering.
- **Groups discovery** — sample groups page with gradient banners.
- **Bio editing** with a 140-char limit.
- **Mood selector** in the sidebar (☕ 🎵 💤 etc.) — persists across sessions.
- **Photo lightbox** — click any photo to view full-size. Esc or click to close.
- **Photo deletion** with confirm.
- **Profile picture upload** with auto-resize.
- **Trending hashtags** sidebar widget.
- **Toast notifications** instead of `alert()` everywhere.
- **Character counter** on the post composer.
- **Cmd/Ctrl+Enter** to post.
- **Escape** to close the registration modal.

### Design
- New typography: **Fraunces** (display) + **Inter** (body).
- Warm, slightly retro palette — paper-cream background, navy + amber accents.
- Properly themed light/dark mode with smooth transitions.
- Animated background blobs on the landing page.
- Custom SVG default avatar (no broken external image fallback).
- Responsive layout — works down to mobile viewports.
- Hover states, slide-in animations, and subtle motion throughout.

---

## Storage

Everything is stored in `localStorage` under three keys:

| Key                | Contents                                           |
|--------------------|----------------------------------------------------|
| `fs_users_v2`      | `{ username: { passHash, salt, email, ... } }`     |
| `fs_userdata_v2`   | `{ username: { posts, photos, friends, mood, … } }`|
| `fs_session_v2`    | Currently logged-in username                       |

To wipe everything and start over, run in the browser console:
```js
localStorage.clear()
```

---

## Security note

This is a client-side prototype — passwords are hashed but everything still lives in your browser, so it's only as secure as your device. For a real product you'd want a backend with proper auth, encrypted-at-rest storage, and HTTPS. Treat this as a learning sandbox, not a place for real credentials.

---

*Original concept by Marmil Alison.*
