"""V-Scanner 3.0 TUI design tokens (Stage 05 visual design system).

This module is the SINGLE source of truth for the V-Scanner look:

* the registered Textual :class:`~textual.theme.Theme` (color roles — the
  palette the app activates on startup), and
* the shared Textual-CSS fragments (spacing, borders, focus/selection
  treatments) that screens compose from named token strings.

Design rules (ARCHITECTURE_DECISIONS A-03, mission §4):

* Dark-first developer-tool identity; no other color values are written
  outside this module — widgets reference theme variables (``$primary``,
  ``$surface``, ...) and the CSS constants defined here.
* Rich is allowed only inside ``ui_terminal`` (never below the interface
  seam); Textual does the layout work.
* Branding is compact and intentional — no terminal-space logos.

The theme is registered by :meth:`textual.app.App.register_theme` in
``ui_terminal.app``; tests assert every screen's raw colors come from here.
"""

from __future__ import annotations

from textual.theme import Theme

__all__ = [
    "VSCANNER_THEME",
    "VSCANNER_LIGHT_THEME",
    "THEME_NAME",
    "LIGHT_THEME_NAME",
    "APP_TCSS",
    "SECTION_TCSS",
    "WORKSPACE_TCSS",
    "SCAN_TCSS",
    "REPORTS_TCSS",
    "STAGE08_TCSS",
    "BRAND_TAGLINE",
    "APP_TITLE",
]

THEME_NAME = "vscanner-dark"
LIGHT_THEME_NAME = "vscanner-light"

APP_TITLE = "V-Scanner 3.0"

BRAND_TAGLINE = "Android security auditing — local, offline, evidence-based"

# --- color token roles (graphite + brass, matching the desktop app) ------ #
# Warm near-black canvas/panels, brass as the single action accent, muted
# warm secondary text. Severity colours stay institutional (sage success,
# copper warning, brick error) so they never compete with the brass.

_BACKGROUND = "#141210"      # warm graphite canvas
_SURFACE = "#1B1813"         # card / widget body over the canvas
_PANEL = "#211D16"           # raised panel (rail, cards)
_BOOST = "#2A251C"           # hover/selection raise over panel
_FOREGROUND = "#E8E2D5"      # warm off-white primary text
_PRIMARY = "#D9A441"         # brass — actions & focus (matches desktop)
_SECONDARY = "#A79B86"       # warm muted — secondary text
_ACCENT = "#EBCB7A"          # pale brass highlight — brand marker
_SUCCESS = "#6FA876"
_WARNING = "#E08A3C"
_ERROR = "#E06C5B"

# Light counterpart: warm paper surfaces, dark brass primary.
_L_BACKGROUND = "#F5F1E8"
_L_SURFACE = "#FFFFFF"
_L_PANEL = "#FBF8F1"
_L_BOOST = "#EFE7D8"
_L_FOREGROUND = "#26221A"
_L_PRIMARY = "#9A7018"
_L_SECONDARY = "#6B6250"
_L_ACCENT = "#8A6414"
_L_SUCCESS = "#3E7A4C"
_L_WARNING = "#B25E1E"
_L_ERROR = "#C03A2B"

VSCANNER_THEME = Theme(
    name=THEME_NAME,
    primary=_PRIMARY,
    secondary=_SECONDARY,
    warning=_WARNING,
    error=_ERROR,
    success=_SUCCESS,
    accent=_ACCENT,
    foreground=_FOREGROUND,
    background=_BACKGROUND,
    surface=_SURFACE,
    panel=_PANEL,
    boost=_BOOST,
    dark=True,
    variables={
        # extra named tokens used by the TUI CSS below
        "vs-muted": _SECONDARY,
        "vs-rail-width": "22",
    },
)

VSCANNER_LIGHT_THEME = Theme(
    name=LIGHT_THEME_NAME,
    primary=_L_PRIMARY,
    secondary=_L_SECONDARY,
    warning=_L_WARNING,
    error=_L_ERROR,
    success=_L_SUCCESS,
    accent=_L_ACCENT,
    foreground=_L_FOREGROUND,
    background=_L_BACKGROUND,
    surface=_L_SURFACE,
    panel=_L_PANEL,
    boost=_L_BOOST,
    dark=False,
    variables={
        "vs-muted": _L_SECONDARY,
        "vs-rail-width": "22",
    },
)

# --- shared CSS fragments (spacing / focus / status conventions) ---------- #
# Textual theme variables ($primary, $surface...) plus the extra $vs-* tokens
# above keep every color decision in the theme; these fragments fix layout
# and interaction conventions shared by all screens.

APP_TCSS = """
#brand-bar {
    height: 1;
    dock: top;
    background: $panel;
    color: $foreground;
    padding: 0 1;
}

#brand-name {
    color: $accent;
    text-style: bold;
    width: auto;
    margin-right: 2;
}

#brand-tagline {
    color: $vs-muted;
    width: 1fr;
}

#brand-section {
    color: $primary;
    width: auto;
    margin-right: 1;
}

#get_started {
    margin: 0 1;
}

Footer {
    background: $panel;
}
"""

SECTION_TCSS = """
#nav-rail {
    dock: left;
    width: 24;
    background: $panel;
    padding: 1 0;
}

#nav-rail .nav-item {
    height: auto;
    width: 1fr;
    background: $panel;
    border: none;
    color: $secondary;
    text-align: left;
    padding: 0 1;
    margin: 0 0 0 0;
    min-height: 1;
    content-align: left middle;
}

#nav-rail .nav-item > Label {
    width: 1fr;
    text-align: left;
}

#nav-rail .nav-item:hover {
    background: $boost;
}

#nav-rail .nav-item:focus {
    background: $boost;
    border-left: thick $primary;
    border-top: none;
    border-right: none;
    border-bottom: none;
    text-style: bold;
    color: $foreground;
}

#nav-rail .nav-section-caption {
    color: $vs-muted;
    padding: 0 1;
    margin-top: 1;
}

/* focused control gets a visible teal outline on every screen */
Screen:focus-within Button:focus {
    border: round $primary;
}

Input:focus {
    border: round $primary;
}

#vs-body {
    padding: 1 2;
}

#card {
    background: $surface;
    border: round $panel;
    padding: 0 1;
    margin-bottom: 1;
}

#status-line {
    dock: bottom;
    height: 1;
    background: $surface;
    color: $vs-muted;
    padding: 0 1;
}

.status-ok {
    color: $success;
}

.status-warn {
    color: $warning;
}

.status-error {
    color: $error;
}

.status-muted {
    color: $vs-muted;
}

#v-scanner-banner {
    height: auto;
    padding: 0 1;
    margin-bottom: 1;
    background: $surface;
    border: round $panel;
    color: $accent;
}

.vs-placeholder-banner {
    background: $warning;
    color: $background;
    text-style: bold;
    padding: 0 1;
}

PlaceholderFuture {
    background: $surface;
    border: round $accent;
    padding: 1 2;
    color: $secondary;
}
"""

WORKSPACE_TCSS = """
#ws-header {
    height: auto;
    margin-bottom: 1;
}

#ws-refresh-btn {
    width: auto;
    margin-right: 2;
    border: round $primary;
}

#ws-updated {
    color: $vs-muted;
    width: 1fr;
    content-align: right middle;
}

#ws-explain, #ws-security-note {
    color: $vs-muted;
    margin-bottom: 1;
}

#ws-banner, #ws-listing-banner {
    height: auto;
    margin-bottom: 1;
}

#ws-devices, #ws-apps {
    height: 1fr;
    background: $surface;
    border: round $panel;
}

#ws-devices:focus, #ws-apps:focus {
    border: round $primary;
}

#ws-details {
    height: auto;
    max-height: 14;
    background: $surface;
    border: round $panel;
}

#ws-selected {
    margin-top: 1;
}

#ws-listing {
    margin-top: 1;
}

#ws-listing-row {
    height: auto;
    margin-bottom: 1;
}

#ws-list-btn {
    width: auto;
    margin-right: 1;
    border: round $primary;
}

#ws-filter {
    width: 1fr;
}
"""

SCAN_TCSS = """
#scan-header {
    height: auto;
    margin-bottom: 1;
}

#scan-refresh-btn {
    width: auto;
    margin-right: 2;
    border: round $primary;
}

#scan-target {
    color: $vs-muted;
    width: 1fr;
    content-align: right middle;
}

#scan-explain, #scan-note {
    color: $vs-muted;
    margin-bottom: 1;
}

#scan-banner {
    height: auto;
    margin-bottom: 1;
}

#scan-devices {
    height: 1fr;
    max-height: 8;
    background: $surface;
    border: round $panel;
}

#scan-devices:focus {
    border: round $primary;
}

#scan-scope-row {
    height: auto;
    margin: 1 0 1 0;
}

#scan-start-btn, #scan-cancel-btn {
    width: auto;
    margin-right: 1;
    border: round $primary;
}

#scan-single-btn {
    width: auto;
    margin-right: 1;
    border: round $primary;
}

#scan-package {
    width: 1fr;
}

#scan-package-hint {
    height: 1;
    margin-bottom: 1;
}

#scan-severity-row {
    height: auto;
    margin: 1 0;
}

#scan-severity-row > Label {
    width: auto;
    margin-right: 1;
    content-align: left middle;
}

#scan-severity-row Button {
    width: auto;
    margin-right: 1;
}

#scan-scope-state {
    color: $vs-muted;
    height: auto;
    margin-bottom: 1;
}

#scan-progress {
    color: $primary;
    height: auto;
}

#scan-findings-count {
    color: $vs-muted;
    width: 1fr;
    content-align: right middle;
}

#scan-findings {
    height: 1fr;
    max-height: 14;
    background: $surface;
    border: round $panel;
}

#scan-findings:focus {
    border: round $primary;
}

#scan-detail {
    height: auto;
    max-height: 18;
    background: $surface;
    border: round $panel;
    padding: 0 1;
    margin-top: 1;
}

#scan-detail-title {
    color: $accent;
    margin-bottom: 1;
}
"""

REPORTS_TCSS = """
#rp-header {
    height: auto;
    margin-bottom: 1;
}

#rp-input-row {
    height: auto;
    margin-bottom: 1;
}

#rp-export-btn {
    width: auto;
    margin-right: 1;
    border: round $primary;
}

#rp-output-dir {
    width: 1fr;
}

#rp-banner {
    height: auto;
    margin-bottom: 1;
}

#rp-last-scan, #rp-history-note {
    color: $vs-muted;
    height: auto;
    margin-bottom: 1;
}

#rp-history {
    height: 1fr;
    max-height: 12;
    background: $surface;
    border: round $panel;
}

#rp-history:focus {
    border: round $primary;
}

#rp-export-result {
    height: auto;
    margin-top: 1;
}
"""

STAGE08_TCSS = """
#mon-devices, #fx-devices, #mr-devices {
    height: 6;
    max-height: 6;
    background: $surface;
    border: round $panel;
    margin-bottom: 1;
}

#mon-usage, #mon-sensors, #fx-evidence, #fx-files, #fx-operations,
#mr-handles, #demo-findings {
    height: 1fr;
    background: $surface;
    border: round $panel;
}

#mon-device, #fx-device, #fx-root, #fx-case, #fx-job, #mirror-status,
#demo-summary {
    height: auto;
    margin-bottom: 1;
}

#mon-explain, #mon-poll, #mon-sensors-note, #mr-explain,
#mr-handles-note, #demo-banner {
    height: auto;
    margin-bottom: 1;
}

#fx-entry {
    height: auto;
    margin-bottom: 1;
}

#fx-input {
    width: 1fr;
}

#mon-interval-row {
    height: auto;
    margin: 1 0;
}

#mon-interval-row > Label {
    width: auto;
    margin-right: 1;
    content-align: left middle;
}

#mon-interval-row Button {
    width: auto;
    margin-right: 1;
}

#ack-box {
    width: auto;
    background: $panel;
}
"""

__all__ += ["STAGE08_TCSS"]

