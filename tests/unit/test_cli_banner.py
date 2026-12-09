"""CLI pixel banner: frame structure, reveal/sweep/blink variants."""

from __future__ import annotations

import ui_styles


def test_banner_frame_structure() -> None:
    frame = ui_styles._banner_frame()
    lines = frame.plain.splitlines()
    assert len(lines) == 13
    assert len({len(line) for line in lines}) == 1
    assert "Welcome to" in frame.plain
    assert "Android security auditing" in frame.plain
    assert "█" in frame.plain


def test_pixel_word_width() -> None:
    assert ui_styles._pixel_word_width() == 51


def test_banner_variants_differ() -> None:
    full = ui_styles._banner_frame()
    blink = ui_styles._banner_frame(blink=True).plain
    swept = ui_styles._banner_frame(sweep_x=20)
    revealed = ui_styles._banner_frame(reveal=10, mascot=False).plain
    assert blink != full.plain
    # The sweep recolors one column; the characters stay the same.
    assert [span.style for span in swept.spans] != [span.style for span in full.spans]
    assert revealed != full.plain
    assert "Android security auditing" in revealed
