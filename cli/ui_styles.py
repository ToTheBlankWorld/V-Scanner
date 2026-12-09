#!/usr/bin/env python3
"""
GEMINI-Style UI Module
Beautiful, modern terminal UI styling for V Scanner CLI
"""

from rich.console import Console
from rich.text import Text
from rich.panel import Panel
from rich.table import Table
from rich import box
from rich.align import Align
from typing import List, Dict, Tuple
import time

console = Console()


# Color schemes - graphite & brass, matching the desktop/TUI identity
COLORS = {
    "primary": "#C9962E",      # brass — brand accent
    "secondary": "#A79B86",    # warm muted grey
    "accent": "#EBCB7A",       # pale brass highlight
    "success": "#6FA876",      # sage green
    "warning": "#E08A3C",      # copper orange
    "danger": "#E06C5B",       # brick red
    "info": "#8AA5B8",         # steel blue
}


# --- Pixel banner art (Copilot-CLI inspired; brass/graphite) ------------- #
# 5-row block glyphs. The mascot is the brand mark in pixel form: Android
# head inside viewfinder brackets (see assets/vscanner-icon.svg).

_PIXEL_FONT = {
    "V": ("10001", "10001", "10001", "01010", "00100"),
    "S": ("01111", "10000", "01110", "00001", "11110"),
    "C": ("01110", "10001", "10000", "10001", "01110"),
    "A": ("01110", "10001", "11111", "10001", "10001"),
    "N": ("10001", "11001", "10101", "10011", "10001"),
    "E": ("11111", "10000", "11110", "10000", "11111"),
    "R": ("11110", "10001", "11110", "10100", "10010"),
    "-": ("000", "000", "111", "000", "000"),
    " ": ("00", "00", "00", "00", "00"),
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

_BANNER_WORD = "V-SCANNER"


def _pixel_word_width(word: str = _BANNER_WORD) -> int:
    return sum(len(_PIXEL_FONT[ch][0]) for ch in word) + max(0, len(word) - 1)


def _brass_at(t: float) -> str:
    """Brass gradient colour at fraction t (metallic left->right)."""
    stops = [(242, 199, 99), (201, 150, 46), (152, 112, 26)]
    if t <= 0.5:
        a, b, u = stops[0], stops[1], t / 0.5
    else:
        a, b, u = stops[1], stops[2], (t - 0.5) / 0.5
    r, g, bl = (round(a[i] + (b[i] - a[i]) * u) for i in range(3))
    return f"#{r:02X}{g:02X}{bl:02X}"


def _banner_frame(reveal=None, mascot=True, sweep_x=None, blink=False) -> Text:
    """One pixel-banner frame as Rich Text.

    ``reveal`` clips the word to that many columns (entrance sweep);
    ``sweep_x`` brightens one word column (scanning highlight);
    ``blink`` closes the mascot's eyes for one frame."""
    word_w = _pixel_word_width()
    if reveal is None:
        reveal = word_w
    mascot_w = len(_MASCOT_ROWS[0]) if mascot else 0
    width = word_w + (4 + mascot_w if mascot else 0) + 4
    height = 13
    grid = [[(" ", None) for _ in range(width)] for _ in range(height)]

    def put(x: int, y: int, ch: str, style) -> None:
        if 0 <= x < width and 0 <= y < height:
            grid[y][x] = (ch, style)

    def put_text(x: int, y: int, text: str, style) -> None:
        for i, ch in enumerate(text):
            put(x + i, y, ch, style)

    for cx, cy, ch in ((0, 0, "┌"), (width - 1, 0, "┐"),
                       (0, height - 1, "└"), (width - 1, height - 1, "┘")):
        put(cx, cy, ch, "#8A7A52")
    put_text(2, 0, " Welcome to ", "#A79B86")

    word_x, word_y = 2, 3
    filled: list[tuple[int, int, int]] = []  # (col, row, abs_x)
    x = word_x
    for ch in _BANNER_WORD:
        glyph = _PIXEL_FONT[ch]
        for gy, row in enumerate(glyph):
            for gx, cell in enumerate(row):
                if cell == "1":
                    filled.append((x + gx - word_x, gy, x + gx))
        x += len(glyph[0]) + 1

    for col, gy, ax in filled:  # main brass layer (crisp pixels, no shadow)
        if col < reveal:
            near_sweep = sweep_x is not None and abs(col - sweep_x) <= 1
            style = "#F7DE9B" if near_sweep else _brass_at(col / max(1, word_w - 1))
            put(ax, word_y + gy, "█", style)

    if mascot:
        rows = _MASCOT_BLINK_ROWS if blink else _MASCOT_ROWS
        mascot_x = word_x + word_w + 4
        for ry, row in enumerate(rows):
            for rx, cell in enumerate(row):
                if cell == "H":
                    put(mascot_x + rx, 1 + ry, "█", "#D9A441")
                elif cell == "B":
                    put(mascot_x + rx, 1 + ry, "█", "#EBCB7A")

    put_text(word_x, 8, "Android security auditing", "#E8E2D5")
    put_text(word_x, 9, "Local-only · evidence-based · honest unverified states", "#A79B86")

    out = Text()
    for y, row in enumerate(grid):
        run_ch = ""
        run_style = None
        for ch, style in row:
            if style != run_style:
                if run_ch:
                    out.append(run_ch, style=run_style)
                run_ch, run_style = ch, style
            else:
                run_ch += ch
        if run_ch:
            out.append(run_ch, style=run_style)
        if y < height - 1:
            out.append("\n")
    return out


def print_gradient_banner():
    """Animated pixel-art V-SCANNER banner (startup only).

    Terminals get the full reveal/sweep/blink animation (~1.5 s); pipes,
    narrow terminals and ``VSCANNER_NO_ANIMATION=1`` get the final
    static frame. No emoji (cp1252-safe) and no network/device probes."""
    import os

    from rich.live import Live

    if (
        os.environ.get("VSCANNER_NO_ANIMATION")
        or not console.is_terminal
        or console.width < 84
    ):
        console.print(_banner_frame())
        return

    word_w = _pixel_word_width()
    frames = [
        _banner_frame(reveal=reveal, mascot=False)
        for reveal in range(0, word_w + 1, 7)
    ]
    frames.append(_banner_frame(mascot=True))
    frames.extend(
        _banner_frame(sweep_x=sweep) for sweep in range(4, word_w, 10)
    )
    frames.append(_banner_frame(blink=True))
    frames.append(_banner_frame())
    with Live(frames[0], console=console, refresh_per_second=24) as live:
        for frame in frames[1:]:
            live.update(frame)
            time.sleep(0.09)
        time.sleep(0.45)


def print_startup_animation():
    """Print animated startup sequence."""
    steps = [
        "[bold #C9962E]   ▹ Initializing Security Engine[/bold #C9962E]",
        "[bold #C9962E]   ▹ Loading Vulnerability Database[/bold #C9962E]",
        "[bold #C9962E]   ▹ Connecting to Android Device[/bold #C9962E]",
        "[bold #C9962E]   ▹ Syncing Device Configuration[/bold #C9962E]",
        "[bold #C9962E]   ▹ Preparing Analysis Framework[/bold #C9962E]",
    ]
    
    for step in steps:
        console.print(f"   {step}", end="\r", highlight=False)
        for _ in range(3):
            time.sleep(0.1)
            console.print(".", end="", highlight=False)
        console.print(" [#6FA876]✓[/#6FA876]")
        time.sleep(0.2)
    
    console.print()


def print_main_menu(device_info: str = None):
    """Print styled main menu (brass panel, honest ADB status line)."""
    menu_items = [
        ("1", "📱", "List Applications", "View all installed apps"),
        ("2", "🔍", "Analyze Single App", "Deep security analysis"),
        ("3", "🔒", "Full Device Scan", "Complete security audit"),
        ("4", "⚙️ ", "Admin Operations", "App control & management"),
        ("5", "📡", "Sensor Monitoring", "Track device sensors"),
        ("6", "ℹ️ ", "Full Device Info", "Complete device details"),
        ("7", "📊", "Demo Mode", "See sample results"),
        ("8", "🔄", "Change Device", "Switch to different device"),
        ("9", "⚙️ ", "Reconfigure ADB", "Update ADB settings"),
        ("10", "📸", "Screen Share", "View connected phone screen"),
        ("11", "🔍", "Digital Forensics", "Forensic evidence extraction"),
        ("12", "🩺", "Doctor", "Environment & dependency report (read-only)"),
        ("13", "❌", "Exit", "Close application"),
    ]

    status = device_info
    if not status:
        status = None
        try:
            # Engine config is authoritative (the desktop/TUI write it);
            # the legacy cli/adb_config.json is only a fallback. Never
            # let legacy probing print DEBUG noise into the menu.
            import contextlib
            import io
            import json as _json

            from vscanner.core.paths import config_dir as _config_dir

            cfg_path = _config_dir() / "config.json"
            if cfg_path.is_file():
                saved = _json.loads(cfg_path.read_text(encoding="utf-8")).get("adb_path")
                if saved:
                    status = f"ADB bridge: {saved}"
        except Exception:
            status = None
        if not status:
            try:
                from adb_setup import get_adb_path

                with contextlib.redirect_stdout(io.StringIO()):
                    adb_path = get_adb_path()
                status = (
                    f"ADB bridge: {adb_path}"
                    if adb_path
                    else "ADB bridge: not configured — press 9 to set it up"
                )
            except Exception:
                status = "ADB bridge: not configured — press 9 to set it up"
    console.print(f"\n[dim #A79B86]{status}[/dim #A79B86]\n")

    table = Table(show_header=False, box=None, padding=(0, 1))
    table.add_column("num", width=4, no_wrap=True)
    table.add_column("title", width=28, no_wrap=True)
    table.add_column("desc")

    for num, _icon, title, desc in menu_items:
        num_style = "#E06C5B" if num == "13" else "#C9962E"
        table.add_row(
            f"[bold {num_style}]{num}[/bold {num_style}]",
            f"[bold #E8E2D5]{title:<25}[/bold #E8E2D5]",
            f"[#A79B86]{desc}[/#A79B86]",
        )

    console.print(Panel(
        table,
        title="[bold #C9962E]MAIN MENU[/bold #C9962E]",
        border_style="#C9962E",
        box=box.ROUNDED,
        padding=(1, 2),
    ))

def print_device_selector_animation(devices: List[str]):
    """Print animated device selection."""
    console.print("\n[bold #C9962E]🔍 Scanning for Android Devices...[/bold #C9962E]\n")
    
    spinner_chars = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
    
    for _ in range(5):
        for char in spinner_chars:
            console.print(f"   {char} Searching...", end="\r")
            time.sleep(0.05)
    
    console.print(f"   [bold green]✓ Found {len(devices)} device(s)[/bold green]           \n")
    time.sleep(0.3)
    
    # Display devices
    table = Table(box=box.ROUNDED, border_style="#C9962E")
    table.add_column("[bold #C9962E]#[/bold #C9962E]", style="yellow", width=3)
    table.add_column("[bold #C9962E]Device ID[/bold #C9962E]", style="#C9962E")
    table.add_column("[bold #C9962E]Status[/bold #C9962E]", style="green")
    
    for i, device in enumerate(devices, 1):
        table.add_row(str(i), device, "[bold green]●[/bold green] Connected")
    
    console.print(table)


def print_scanning_progress(current: int, total: int, app_name: str):
    """Print scanning progress with styled output."""
    percent = (current / total) * 100
    filled = int(percent / 5)
    empty = 20 - filled
    
    progress_bar = f"[bold #C9962E]{'█' * filled}{'░' * empty}[/bold #C9962E]"
    
    console.print(
        f"\n  [bold #C9962E]Scanning:[/bold #C9962E] {app_name:<30} "
        f"{progress_bar} {percent:>5.1f}%\n",
        end="\r"
    )


def print_security_score_card(score: int, total_apps: int, risk_breakdown: Dict[str, int]):
    """Print styled security score card."""
    
    # Determine color based on score
    if score >= 80:
        score_color = "green"
        emoji = "🟢"
    elif score >= 60:
        score_color = "yellow"
        emoji = "🟡"
    else:
        score_color = "red"
        emoji = "🔴"
    
    score_display = f"[bold {score_color}]{score}[/bold {score_color}]"
    
    card = f"""
[bold #C9962E]┌─────────────────────────────────────┐[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]      [bold magenta]DEVICE SECURITY SCORE[/bold magenta]          [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]├─────────────────────────────────────┤[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]                                       [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]         {emoji} [{score_display}/100]                      [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]                                       [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]├─────────────────────────────────────┤[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]  [bold white]Total Apps:[/bold white]    {str(total_apps):<20}  [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]  [bold red]🔴 High Risk:[/bold red]   {str(risk_breakdown.get('high', 0)):<20}  [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]  [bold yellow]🟡 Medium Risk:[/bold yellow]  {str(risk_breakdown.get('medium', 0)):<20}  [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]  [bold green]🟢 Low Risk:[/bold green]    {str(risk_breakdown.get('low', 0)):<20}  [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]│[/bold #C9962E]                                       [bold #C9962E]│[/bold #C9962E]
[bold #C9962E]└─────────────────────────────────────┘[/bold #C9962E]
    """
    console.print(card)


def print_app_analysis_header(app_name: str, package: str):
    """Print styled app analysis header."""
    console.print("\n[bold #C9962E]╔════════════════════════════════════════════╗[/bold #C9962E]")
    console.print(f"[bold #C9962E]║[/bold #C9962E]  [bold magenta]🔎 SECURITY ANALYSIS[/bold magenta]")
    console.print("[bold #C9962E]║[/bold #C9962E]")
    console.print(f"[bold #C9962E]║[/bold #C9962E]  [bold #C9962E]Application:[/bold #C9962E] {app_name}")
    console.print(f"[bold #C9962E]║[/bold #C9962E]  [bold #C9962E]Package:[/bold #C9962E] {package}")
    console.print("[bold #C9962E]╚════════════════════════════════════════════╝[/bold #C9962E]\n")


def print_permission_alert(permission: str, risk_level: str, description: str):
    """Print styled permission alert."""
    if risk_level == "HIGH":
        icon = "🔴"
        color = "red"
    elif risk_level == "MEDIUM":
        icon = "🟡"
        color = "yellow"
    else:
        icon = "🟢"
        color = "green"
    
    risk_display = f"[bold {color}]{risk_level}[/bold {color}]"
    console.print(f"  {icon} {risk_display} [bold #C9962E]{permission}[/bold #C9962E] - {description}")


def print_loading_spinner(message: str = "Loading", duration: float = 1.0):
    """Print a loading spinner."""
    spinner_chars = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"]
    start_time = time.time()
    
    while time.time() - start_time < duration:
        for char in spinner_chars:
            console.print(f"  {char} {message}...", end="\r")
            time.sleep(0.05)


def print_success_message(title: str, message: str):
    """Print a success message."""
    console.print(Panel(
        f"[bold green]{title}[/bold green]\n\n{message}",
        border_style="green",
        padding=(1, 2)
    ))


def print_error_message(title: str, message: str):
    """Print an error message."""
    console.print(Panel(
        f"[bold red]{title}[/bold red]\n\n{message}",
        border_style="red",
        padding=(1, 2)
    ))


def print_warning_message(title: str, message: str):
    """Print a warning message."""
    console.print(Panel(
        f"[bold yellow]{title}[/bold yellow]\n\n{message}",
        border_style="yellow",
        padding=(1, 2)
    ))


def print_info_message(title: str, message: str):
    """Print an info message."""
    console.print(Panel(
        f"[bold #C9962E]{title}[/bold #C9962E]\n\n{message}",
        border_style="#C9962E",
        padding=(1, 2)
    ))


def print_risk_summary_table(apps_by_risk: Dict[str, List]):
    """Print a summary of apps by risk level."""
    table = Table(title="[bold]Risk Analysis Summary[/bold]", box=box.ROUNDED, border_style="#C9962E")
    
    table.add_column("Risk Level", style="bold")
    table.add_column("Count", style="yellow")
    table.add_column("Top Apps", style="#C9962E")
    
    for risk, apps in apps_by_risk.items():
        if risk == "HIGH":
            risk_display = "[bold red]🔴 HIGH[/bold red]"
        elif risk == "MEDIUM":
            risk_display = "[bold yellow]🟡 MEDIUM[/bold yellow]"
        else:
            risk_display = "[bold green]🟢 LOW[/bold green]"
        
        count = len(apps)
        top_apps = ", ".join(apps[:3]) if apps else "None"
        
        table.add_row(risk_display, str(count), top_apps)
    
    console.print(table)


def print_divider(length: int = 50, style: str = "cyan"):
    """Print a styled divider."""
    console.print(f"[bold {style}]{'─' * length}[/bold {style}]")


def create_gradient_text(text: str, start_color: str = "cyan", end_color: str = "magenta") -> Text:
    """Create a gradient text effect (simplified version)."""
    # In a real implementation, you'd calculate colors between start and end
    # For now, we'll alternate
    result = Text()
    for i, char in enumerate(text):
        if i % 2 == 0:
            result.append(char, style=f"bold {start_color}")
        else:
            result.append(char, style=f"bold {end_color}")
    return result


def print_scan_complete_animation():
    """Print scan complete animation."""
    console.print("\n[bold green]")
    console.print("   ╔═══════════════════════════════╗")
    console.print("   ║   ✓ SCAN COMPLETE             ║")
    console.print("   ║                               ║")
    console.print("   ║   Analysis successful!        ║")
    console.print("   ║   Report is ready for review  ║")
    console.print("   ║                               ║")
    console.print("   ╚═══════════════════════════════╝")
    console.print("[/bold green]\n")


def print_footer():
    """Print styled footer."""
    console.print("\n[bold #C9962E]╔════════════════════════════════════════╗[/bold #C9962E]")
    console.print("[bold #C9962E]║[/bold #C9962E]     [bold yellow]V Scanner 2.0[/bold yellow] • Enterprise Security Edition")
    console.print("[bold #C9962E]║[/bold #C9962E]     [bold dim]Powered by Android Security Framework[/bold dim]")
    console.print("[bold #C9962E]╚════════════════════════════════════════╝[/bold #C9962E]\n")
