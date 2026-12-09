package com.vsecurity.scanner.ui.theme

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat

// Brand palette — graphite & brass, matching the V-Scanner 3.0 desktop/TUI.
// Semantic names kept stable for existing call sites; values re-tuned to
// muted, institutional tones (sage / steel / copper / brick / mauve).
val SecurityGreen = Color(0xFF6FA876)
val SecurityBlue = Color(0xFF8AA5B8)
val WarningOrange = Color(0xFFE08A3C)
val DangerRed = Color(0xFFE06C5B)
val CriticalPurple = Color(0xFFB07D8C)

val Brass = Color(0xFFD9A441)
val PaleBrass = Color(0xFFEBCB7A)

private val DarkColorScheme = darkColorScheme(
    primary = Brass,
    onPrimary = Color(0xFF1B1405),
    primaryContainer = Color(0xFF3A2E18),
    onPrimaryContainer = Color(0xFFF2D492),
    secondary = SecurityGreen,
    onSecondary = Color(0xFF0E1B12),
    secondaryContainer = Color(0xFF24382A),
    onSecondaryContainer = Color(0xFFB9DCC0),
    tertiary = SecurityBlue,
    onTertiary = Color(0xFF101A21),
    tertiaryContainer = Color(0xFF2C3E4C),
    onTertiaryContainer = Color(0xFFCFE0EC),
    background = Color(0xFF141210),
    onBackground = Color(0xFFEDE6D6),
    surface = Color(0xFF1D1A14),
    onSurface = Color(0xFFEDE6D6),
    surfaceVariant = Color(0xFF2A251C),
    onSurfaceVariant = Color(0xFFB0A58E),
    outline = Color(0xFF57503F),
    outlineVariant = Color(0xFF3A352A),
    error = DangerRed,
    onError = Color(0xFF2B0E0A),
    errorContainer = Color(0xFF4A211B),
    onErrorContainer = Color(0xFFF5C6BC),
    scrim = Color.Black,
    inverseSurface = Color(0xFFEDE6D6),
    inverseOnSurface = Color(0xFF26221A),
    inversePrimary = Color(0xFF9A7018)
)

private val LightColorScheme = lightColorScheme(
    primary = Color(0xFF9A7018),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFF3E3B8),
    onPrimaryContainer = Color(0xFF3A2A05),
    secondary = Color(0xFF3E7A4C),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFDCEBDD),
    onSecondaryContainer = Color(0xFF14301C),
    tertiary = Color(0xFF4A6B84),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFD9E4EE),
    onTertiaryContainer = Color(0xFF16262F),
    background = Color(0xFFF5F1E8),
    onBackground = Color(0xFF26221A),
    surface = Color.White,
    onSurface = Color(0xFF26221A),
    surfaceVariant = Color(0xFFEFE7D8),
    onSurfaceVariant = Color(0xFF6B6250),
    outline = Color(0xFFB4A88F),
    outlineVariant = Color(0xFFD9D1BE),
    error = Color(0xFFB23A2A),
    onError = Color.White,
    errorContainer = Color(0xFFF6DAD3),
    onErrorContainer = Color(0xFF4A130C),
    scrim = Color.Black,
    inverseSurface = Color(0xFF26221A),
    inverseOnSurface = Color(0xFFF5F1E8),
    inversePrimary = Brass
)

private val AppTypography: Typography = Typography(
    headlineLarge = TextStyle(
        fontWeight = FontWeight.Bold, fontSize = 30.sp,
        lineHeight = 36.sp, letterSpacing = (-0.5).sp
    ),
    headlineMedium = TextStyle(
        fontWeight = FontWeight.Bold, fontSize = 26.sp,
        lineHeight = 32.sp, letterSpacing = (-0.5).sp
    ),
    headlineSmall = TextStyle(
        fontWeight = FontWeight.SemiBold, fontSize = 22.sp,
        lineHeight = 28.sp, letterSpacing = (-0.25).sp
    ),
    titleLarge = TextStyle(
        fontWeight = FontWeight.SemiBold, fontSize = 20.sp, lineHeight = 26.sp
    ),
    titleMedium = TextStyle(
        fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 22.sp
    ),
    titleSmall = TextStyle(
        fontWeight = FontWeight.SemiBold, fontSize = 14.sp, lineHeight = 20.sp
    ),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp),
    bodySmall = TextStyle(fontSize = 12.sp, lineHeight = 16.sp),
    labelLarge = TextStyle(fontWeight = FontWeight.Medium, fontSize = 14.sp),
    labelMedium = TextStyle(fontWeight = FontWeight.Medium, fontSize = 12.sp),
    labelSmall = TextStyle(fontWeight = FontWeight.Medium, fontSize = 11.sp)
)

private val AppShapes = Shapes(
    extraSmall = androidx.compose.foundation.shape.RoundedCornerShape(8.dp),
    small = androidx.compose.foundation.shape.RoundedCornerShape(12.dp),
    medium = androidx.compose.foundation.shape.RoundedCornerShape(16.dp),
    large = androidx.compose.foundation.shape.RoundedCornerShape(20.dp),
    extraLarge = androidx.compose.foundation.shape.RoundedCornerShape(28.dp)
)

@Composable
fun VScannerTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            window.statusBarColor = colorScheme.background.toArgb()
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !darkTheme
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = AppTypography,
        shapes = AppShapes,
        content = content
    )
}
