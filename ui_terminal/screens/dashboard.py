"""Dashboard — the V-Scanner TUI home screen (Stage 05).

Shows the honest initial state: it never launches device enumeration,
provisioning, or scans merely to present content (mission §6). The cards
reflect *real* config/doctor state only:

* Settings card — whether a device bridge path is actually saved.
* Doctor card — the report-only environment check, on demand.
* Future-work card — clearly labelled later-stage destinations.

Everything is driven from the shared engine (``vscanner``): the config
snapshot comes from :class:`vscanner.services.config.ConfigService`, never
from duplicated logic here.
"""

from __future__ import annotations

from textual.app import ComposeResult
from textual.containers import Vertical, VerticalGroup
from textual.widgets import Label

from ui_terminal.screens.shell import ShellScreen


_CARD_TITLES = (
    "1 · Configure the device bridge",
    "2 · Check the environment",
    "3 · Work with a device",
    "4 · Last scan & history",
)

# -- pixel banner (dashboard); chars only — colour comes from the theme -- #

_PIXEL_FONT = {
    "V": ("10001", "10001", "10001", "01010", "00100"),
    "S": ("01111", "10000", "01110", "00001", "11110"),
    "C": ("01110", "10001", "10000", "10001", "01110"),
    "A": ("01110", "10001", "11111", "10001", "10001"),
    "N": ("10001", "11001", "10101", "10011", "10001"),
    "E": ("11111", "10000", "11110", "10000", "11111"),
    "R": ("11110", "10001", "11110", "10100", "10010"),
    "-": ("000", "000", "111", "000", "000"),
}

_MASCOT_ROWS = (
    "B..............B",
    "BB............BB",
    "BB....H..H....BB",
    ".B...HHHHHH...B.",
    "....HHHHHHHH....",
    "...HHHHHHHHHH...",
    "...HH  HH  HH...",
    "...HHHHHHHHHH...",
    "...HHHHHHHHHH...",
    ".B..HHHHHHHH..B.",
    "BB..HHHHHHHH..BB",
)

_MASCOT_BLINK_ROWS = tuple(
    "...HHHHHHHHHH..." if index == 6 else row
    for index, row in enumerate(_MASCOT_ROWS)
)


def _banner_frames(include_mascot: bool) -> tuple:
    """Animated pixel-banner frames: sweep highlight + mascot blink.

    Wide terminals get the Android-scan mascot; narrow ones just the
    wordmark, so the art never wraps. Pure text — colour is the CSS."""
    word = "V-SCANNER"
    word_w = sum(len(_PIXEL_FONT[ch][0]) for ch in word) + len(word) - 1
    mascot_w = len(_MASCOT_ROWS[0]) if include_mascot else 0
    width = word_w + (4 + mascot_w if include_mascot else 0) + 4
    height = 13 if include_mascot else 10
    word_y = 3 if include_mascot else 1

    def build(sweep_x=None, blink=False) -> str:
        grid = [[" "] * width for _ in range(height)]

        def put(x: int, y: int, ch: str) -> None:
            if 0 <= x < width and 0 <= y < height:
                grid[y][x] = ch

        def put_text(x: int, y: int, text: str) -> None:
            for i, ch in enumerate(text):
                put(x + i, y, ch)

        for cx, cy, ch in ((0, 0, "┌"), (width - 1, 0, "┐"),
                           (0, height - 1, "└"), (width - 1, height - 1, "┘")):
            put(cx, cy, ch)
        put_text(2, 0, " Welcome to ")

        x = 2
        for ch in word:
            glyph = _PIXEL_FONT[ch]
            for gy, row in enumerate(glyph):
                for gx, cell in enumerate(row):
                    if cell != "1":
                        continue
                    col = x + gx - 2
                    shaded = sweep_x is not None and abs(col - sweep_x) <= 1
                    put(x + gx, word_y + gy, "▓" if shaded else "█")
            x += len(glyph[0]) + 1

        if include_mascot:
            rows = _MASCOT_BLINK_ROWS if blink else _MASCOT_ROWS
            mascot_x = 2 + word_w + 4
            for ry, row in enumerate(rows):
                for rx, cell in enumerate(row):
                    if cell in ("H", "B"):
                        put(mascot_x + rx, 1 + ry, "█")

        put_text(2, word_y + 5, "Android security auditing")
        put_text(2, word_y + 6, "Local-only · evidence-based")
        return "\n".join("".join(r) for r in grid)

    frames = [build(sweep_x=s) for s in (6, 20, 34, 48)]
    frames.append(build(blink=True))
    frames.append(build())
    return tuple(frames)


class DashboardCard(Vertical):
    """One honest panel of the start page."""

    def __init__(self, index: int, title: str) -> None:
        super().__init__(classes="card", id=f"card-{index}")
        self._title = title

    def compose(self) -> ComposeResult:
        yield Label(self._title, classes="card-title")
        yield Label("", classes="card-detail")
        yield Label("", classes="card-hint")


class DashboardScreen(ShellScreen):
    """Home: honest start state + on-ramp cards. No network, no device."""

    SECTION_ID = "dashboard"

    def __init__(self) -> None:
        super().__init__()
        self._banner_frames: tuple = ()
        self._banner_index = 0

    def on_mount(self) -> None:
        super().on_mount()
        # Wide terminals get the mascot; narrow ones keep the wordmark.
        self._banner_frames = _banner_frames(self.size.width >= 110)
        if self._banner_frames:
            self.query_one("#v-scanner-banner", Label).update(
                self._banner_frames[0]
            )
            self.set_interval(0.5, self._advance_banner)

    def _advance_banner(self) -> None:
        if not self._banner_frames or self.app.screen is not self:
            return
        self._banner_index = (self._banner_index + 1) % len(self._banner_frames)
        try:
            self.query_one("#v-scanner-banner", Label).update(
                self._banner_frames[self._banner_index]
            )
        except Exception:
            return

    def inner_body(self) -> ComposeResult:
        yield Label("", id="v-scanner-banner")
        with VerticalGroup(id="get_started"):
            for index, title in enumerate(_CARD_TITLES):
                yield DashboardCard(index, title)
        with VerticalGroup(id="brand-welcome"):
            yield Label(
                "V-Scanner audits Android devices locally. Work is evidence-based:\n"
                "every finding is tied to a probe; unavailable information is\n"
                "reported as unknown — never fabricated.",
                id="welcome-note",
            )

    # -- card content ---------------------------------------------------- #

    def _card_texts(self):
        """Compute the honest card detail lines from real state."""
        snapshot = self.app.config_service.load()  # may raise ConfigError
        if snapshot.has_path:
            bridge = f"saved: {snapshot.adb_path}"
            bridge_status = "status-ok"
        else:
            bridge = "no path saved yet (first run) — nothing has been probed"
            bridge_status = "status-muted"

        last_doctor = getattr(self.app, "last_doctor_summary", None)
        doctor = last_doctor or "not run yet — open the doctor to check the environment (press e)"

        devices = (
            "not checked — device probing only runs when you open the "
            "device workspace (press w)"
        )

        # Card 4 reads only already-known local state (this session's last
        # scan + the counters-only history store): no device probing.
        last_text = "no scan this session yet"
        last_status = "status-muted"
        last_hint = "press f · scan & findings"
        try:
            last = self.app.backend.last_scan()  # type: ignore[attr-defined]
        except Exception:
            last = None
        if last is not None:
            try:
                status_word, _serial, bundle = last
                counts: dict = {}
                for app_result in bundle.apps:
                    for finding in app_result.findings:
                        word = finding.severity.value.lower()
                        counts[word] = counts.get(word, 0) + 1
                mix = " · ".join(
                    f"{k} {v}" for k, v in counts.items()
                ) or "no findings"
                last_text = (
                    f"{status_word} · {bundle.summary.total_apps} apps · "
                    f"{bundle.summary.findings_total} findings ({mix})"
                )
                last_status = (
                    "status-ok" if status_word == "completed" else "status-warn"
                )
            except Exception:
                last_text = "last scan state unavailable — see Reports (press h)"
        try:
            history = self.app.backend.history_recent()  # type: ignore[attr-defined]
            history_text = f"history: {len(history)} record(s)"
            if len(history) >= 2:
                recent = list(history)[-12:]
                values = [entry.findings_total for entry in recent]
                lo, hi = min(values), max(values)
                blocks = "▁▂▃▄▅▆▇█"
                spark = "".join(
                    blocks[0] if hi == lo else blocks[
                        round((v - lo) / (hi - lo) * (len(blocks) - 1))
                    ]
                    for v in values
                )
                history_text += f" · findings trend {spark}"
        except Exception:
            history_text = "history: unknown"
        last_text = f"{last_text} · {history_text}"

        return [
            (bridge, bridge_status, "press s · open settings"),
            (doctor, "status-muted", "press e · open doctor"),
            (devices, "status-muted", "press w · open device workspace"),
            (last_text, last_status, last_hint),
        ]

    def refresh_status(self) -> None:
        """Update cards + status line from the live config snapshot."""
        try:
            cards = self._card_texts()
        except Exception:
            # Config file unreadable: show honest failure, keep app usable.
            for card in self.query(DashboardCard):
                card.query_one(".card-detail", Label).update(
                    "config file could not be read — check Doctor"
                )
                card.query_one(".card-hint", Label).update("")
            self.query_one("#status-line", Label).update(
                "status · config file unreadable — open Settings or Doctor"
            )
            return
        for card, (detail, klass, hint) in zip(self.query(DashboardCard), cards):
            detail_label = card.query_one(".card-detail", Label)
            detail_label.update(detail)
            detail_label.set_classes(f"card-detail {klass}")
            card.query_one(".card-hint", Label).update(hint)
        self.query_one("#status-line", Label).update(self.status_hint())

    def status_hint(self) -> str:
        return "ready · device probing never runs automatically"
