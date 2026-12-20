package com.aman.campusfolio.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.R

@Composable
fun CampusFolioMark(modifier: Modifier = Modifier) {
    Image(
        painter = painterResource(R.drawable.ic_launcher_foreground),
        contentDescription = null,
        modifier = modifier
            .size(46.dp)
            .clip(RoundedCornerShape(23))
            .background(Brush.linearGradient(listOf(Color(0xFF108477), Color(0xFF08343F))))
            // The launcher asset includes extra space for adaptive masks.
            .scale(108f / 88f),
    )
}
