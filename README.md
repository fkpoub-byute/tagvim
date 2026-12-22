# ROOZ (روز) — Premium Iranian Calendar & Adaptive Desktop Widget

ROOZ is a Persian-first, RTL-native, offline-first Iranian calendar application with:
- Triple calendar engine (**Solar Hijri** via `jalaali-js`, **Gregorian**, and **Islamic Hijri** lunar with selectable calculation convention & ±2 day crescent offset).
- **10 distinct visual styles** (Soft UI, Glassmorphism, Frosted Glass, Minimal Swiss, Fluent Design, Material Elevated, Flat Modern, Aurora Atmospheric, Transparent Floating, High Contrast Accessible).
- **Layered Theme Engine & Customization Studio** with live style previews, color/shape/glass/shadow/typography/motion controls, and preset import/export.
- **Intelligent Seasonal & Event-Based Theme Engine** (Nowruz, Yalda, Chaharshanbe Suri, Sizdah Bedar, Mehrgan, Tirgan, Christmas, New Year's Eve, Halloween, Valentine's Day, Easter, Women's Day, Children's Day, plus user-bound event themes).
- **Independent Floating Desktop Widget** with 4 modes (Compact, Mini Calendar, Agenda, Expanded), drag/resize persistence, independent theme policies, and cross-window `BroadcastChannel` sync (`?window=widget`).
- Full event CRUD with Jalali/Gregorian-anchored recurrence, leap-year clamping, series edit/delete scopes, missed-reminder recovery, Persian-normalized search, date converter, countdowns, and validated JSON backup/restore.

## Development & Tests

```bash
npm install
npm run dev
npx tsx src/tests/run-tests.ts
npm run lint
npm run build
```

## Windows Native Packaging (Tauri 2)

The native dual-window desktop shell configuration lives under `src-tauri/`:
- `src-tauri/tauri.conf.json`: Defines both `main` and frameless transparent `widget` (`?window=widget`) windows, system tray, and MSI/NSIS Windows installers.
- `src-tauri/src/main.rs`: Single-instance guard, system tray actions (Open Main, Show/Hide Widget, Quick Add, Quit), SQLite/notification/autostart/global-shortcut plugin registration, and independent main/widget lifecycle.

To build the Windows installer on a machine with Rust + Tauri CLI installed:
```bash
cargo install tauri-cli --version "^2"
cargo tauri build
```

*Note:* The web browser preview runs offline with `localStorage` and an in-page floating widget plus `BroadcastChannel` sync for `?window=widget`. Native OS features (transparent desktop window, system tray, startup launch, global OS shortcut, and native Windows toast notifications) require compiling the `src-tauri/` project on Windows.
