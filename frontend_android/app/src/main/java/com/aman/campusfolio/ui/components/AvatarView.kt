package com.aman.campusfolio.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.Image
import androidx.compose.ui.res.painterResource
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.SubcomposeAsyncImage
import com.aman.campusfolio.core.config.AppConfig
import com.aman.campusfolio.core.util.AvatarPresets

@Composable
fun AvatarView(
    name: String,
    src: String?,
    baseUrl: String,
    size: Dp = 44.dp,
    borderColor: Color = Color.White.copy(alpha = 0.85f),
    bundledAsset: String? = null,
) {
    val palette = AvatarPresets.paletteFor(name)
    val initials = AvatarPresets.initialsFor(name)
    val resolved = bundledAsset?.let { "file:///android_asset/$it" }
        ?: AppConfig.resolveMediaUrl(baseUrl, src)
    val showImage = resolved != null && !resolved.endsWith(".svg", ignoreCase = true)

    val fallback: @Composable () -> Unit = {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(size)
                .clip(CircleShape)
                .background(Brush.linearGradient(listOf(palette.bgTop, palette.bgBottom)))
                .border(1.5.dp, borderColor, CircleShape),
        ) {
            Text(
                text = initials,
                color = palette.fg,
                fontSize = (size.value * 0.34f).sp,
                fontWeight = FontWeight.Bold,
            )
        }
    }

    val portrait = AvatarPresets.drawable(src)
    if (portrait != null) {
        Image(painterResource(portrait), "$name avatar",
            Modifier.size(size).clip(CircleShape).border(1.5.dp, borderColor, CircleShape))
    } else if (showImage) {
        SubcomposeAsyncImage(
            model = resolved,
            contentDescription = "$name photo",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(size)
                .clip(CircleShape)
                .border(1.5.dp, borderColor, CircleShape),
            loading = { fallback() },
            error = { fallback() },
        )
    } else {
        fallback()
    }
}
