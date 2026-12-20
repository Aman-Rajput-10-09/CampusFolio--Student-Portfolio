package com.aman.campusfolio.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val CampusFolioColorScheme = lightColorScheme(
    primary = Brand700,
    onPrimary = Color.White,
    primaryContainer = Brand100,
    onPrimaryContainer = Brand950,
    secondary = Slate900,
    onSecondary = Color.White,
    secondaryContainer = Slate100,
    onSecondaryContainer = Slate900,
    tertiary = Amber600,
    onTertiary = Color.White,
    background = SurfaceCanvas,
    onBackground = Slate900,
    surface = Color.White,
    onSurface = Slate900,
    surfaceContainerLow = Color.White,
    surfaceContainer = SurfaceCanvas,
    surfaceContainerHigh = Slate100,
    surfaceVariant = Slate100,
    onSurfaceVariant = Slate600,
    outline = Slate500,
    outlineVariant = Slate200,
    error = Rose700,
    onError = Color.White,
    errorContainer = Rose50,
    onErrorContainer = Rose700,
)

private val CampusFolioShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
)

@Composable
fun CampusFolioTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = CampusFolioColorScheme,
        typography = Typography,
        shapes = CampusFolioShapes,
        content = content,
    )
}
