package com.aman.campusfolio.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.Send
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp

enum class SectionArt(val start: Color, val end: Color, val accent: Color, val symbol: ImageVector?) {
    Directory(Color(0xFF102F55), Color(0xFF215584), Color(0xFFA6E5FF), Icons.Rounded.Groups),
    Notices(Color(0xFF4D2539), Color(0xFF913B41), Color(0xFFFFDA93), Icons.Rounded.Send),
    Stories(Color(0xFF252851), Color(0xFF5D448E), Color(0xFFE6D3FF), Icons.Rounded.Newspaper),
    Assistant(Color(0xFF241D51), Color(0xFF4247A1), Color(0xFFC1F0FF), Icons.Rounded.AutoAwesome),
    Profile(Color(0xFF072D40), Color(0xFF07685F), Color(0xFFABF6DB), null),
}

@Composable
fun SectionIllustration(art: SectionArt, modifier: Modifier) {
    val progress = remember(art) { Animatable(0f) }
    LaunchedEffect(art) { progress.animateTo(1f, spring(dampingRatio = .74f, stiffness = 115f)) }
    Box(modifier.background(Brush.linearGradient(listOf(art.start, art.end)))) {
        Canvas(Modifier.matchParentSize()) {
            val origin = Offset(size.width - 44.dp.toPx(),size.height - 42.dp.toPx())
            for (i in 1..4) {
                drawCircle(art.accent.copy(alpha = .18f), (i*28).dp.toPx() * progress.value,
                    origin, style = Stroke(1.dp.toPx()))
            }
            drawCircle(art.accent.copy(alpha = .10f), 56.dp.toPx(), origin)
            for (i in 0..7) {
                val center = Offset(size.width - (12 + (i*43)%96).dp.toPx(), size.height * (i*31%91)/100)
                drawCircle(art.accent.copy(alpha = .75f), 1.8.dp.toPx() * progress.value, center)
            }
        }
        art.symbol?.let {
            Icon(it, null, tint = art.accent, modifier = Modifier.align(Alignment.BottomEnd)
                .size(86.dp).graphicsLayer {
                    scaleX = .52f * progress.value
                    scaleY = scaleX
                    rotationZ = if (art == SectionArt.Notices) -20f else 10f
                    translationY = 28.dp.toPx() * (1 - progress.value)
                })
        }
    }
}
