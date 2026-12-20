package com.aman.campusfolio.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.draw.clipToBounds

@Composable
fun Modifier.arrive(): Modifier {
    val progress = remember { Animatable(0f) }
    LaunchedEffect(progress) { progress.animateTo(1f, tween(420, easing = FastOutSlowInEasing)) }
    return graphicsLayer {
        alpha = progress.value
        translationY = (1f - progress.value) * 18f * density
    }
}

// Draw in a 400 by 190 landscape. Anchor the horizon to the bottom as the layout grows.
@Composable
fun CampusScene(modifier: Modifier, compact: Boolean = false) {
    val sunrise = remember { Animatable(0f) }
    LaunchedEffect(sunrise) { sunrise.animateTo(1f, tween(1050)) }
    Canvas(modifier.clipToBounds()) {
        val scale = if (compact) size.width / 600f else size.width / 400f
        if (scale <= 0f) return@Canvas
        drawRect(Brush.verticalGradient(
            listOf(Color(0xFF072D40), Color(0xFF096276), Color(0xFF5CC6BE), Color(0xFFFFDC97)),
            startY = size.height - 250 * scale, endY = size.height - 26 * scale,
        ))
        withTransform({
            translate(size.width - 400 * scale, size.height - 190 * scale)
            scale(scale, scale, Offset.Zero)
        }) {
            landscape(sunrise.value, compact)
        }
        if (compact) drawRect(Brush.horizontalGradient(
            0f to Color(0xFF092F40), .48f to Color(0xFA094254), .76f to Color(0xCC084454), 1f to Color(0x440A3449),
        ))
    }
}

private fun DrawScope.landscape(t: Float, compact: Boolean) {
    val navy = Color(0xFF093448)
    val blue = Color(0xFF16546A)
    val mint = Color(0xFF86E1CB)
    val light = Color(0xFFFFE8AB)
    fun block(x: Float, y: Float, w: Float, h: Float, c: Color) =
        drawRect(c, Offset(x,y), Size(w,h))
    fun triangle(x: Float, y: Float, w: Float, h: Float, c: Color) =
        drawPath(Path().apply {
            moveTo(x,y); lineTo(x+w/2,y-h); lineTo(x+w,y); close()
        }, c)

    val sun = Offset(if (compact) 340f else 290f, 80f + 54f * (1-t))
    drawCircle(light.copy(alpha=.12f),65f,sun)
    drawCircle(light.copy(alpha=.21f),48f,sun)
    drawCircle(light,34f,sun)
    for (i in 0..15) {
        val p = Offset((i*149%399).toFloat(), (i*53%77).toFloat())
        drawCircle(Color.White.copy(alpha=.65f), if (i%4==0) 1.4f else .75f,p)
    }
    for (i in 0..4) {
        val x = i*93f - 38f + t*18f
        val y = 54f + (i*23%49)
        drawOval(Color.White.copy(alpha=.24f),Offset(x,y),Size(74f,3f))
        drawOval(Color.White.copy(alpha=.28f),Offset(x+21,y-5),Size(45f,2f))
    }
    for (i in 0..3) {
        val x = 62f + 16*i + t*24
        val y = 35f + (i*19%34) - t*8
        drawPath(Path().apply {
            moveTo(x,y); quadraticTo(x+5,y,x+7,y+4); quadraticTo(x+10,y-2,x+15,y-3)
            quadraticTo(x+10,y,x+7,y+6); close()
        }, navy)
    }
    for (i in 0..14) {
        drawCircle(Color(0xFF52A6A2), 40f+(i*19%34), Offset(i*32f,163f))
        block(i*32f,110f+(i*17%30),28f,80f,Color(0xFF328790))
    }
    // Main hall, colonnade and clock tower
    val x = if (compact) 298f else 202f
    for (side in listOf(-1,1)) {
        val left = if(side < 0) x-132 else x+32
        block(left,120f,100f,70f,blue)
        block(left-3,116f,106f,6f,navy)
        block(left,122f,100f,2f,mint)
        for (k in 0..8) for (j in 0..1) {
            block(left+5+k*11,130f+j*19,5f,12f,if ((k+j)%3==0) light else mint)
        }
    }
    block(x-20,73f,40f,85f,blue)
    block(x-17,74f,34f,53f,navy)
    drawCircle(blue,18f,Offset(x,65f))
    block(x-1,29f,2f,27f,navy)
    drawPath(Path().apply { moveTo(x+1,29f);lineTo(x+19,34f);lineTo(x+1,39f);close() },Color(0xFFFFAC58))
    block(x-23,64f,46f,5f,navy)
    block(x-21,69f,42f,3f,light)
    drawCircle(light,11f,Offset(x,88f))
    drawLine(navy,Offset(x,81f),Offset(x,88f),2f)
    drawLine(navy,Offset(x,88f),Offset(x+6,91f),2f)
    triangle(x-51,126f,102f,24f,light)
    triangle(x-43,126f,86f,19f,blue)
    block(x-50,126f,100f,5f,light)
    block(x-48,131f,96f,46f,navy)
    for (p in listOf(-42,-30,-18,12,24,36)) block(x+p,131f,6f,35f,mint)
    drawCircle(light,8f,Offset(x,150f))
    block(x-8,150f,16f,20f,light)
    for(i in 0..3) block(x-48-i*3,166f+i*4,96f+i*6,2f,mint)
    for (i in 0..19) {
        val a = if (i < 10) x-64-i*22 else x+64+(i-10)*22
        val h = 23f + (i*31%48)
        drawOval(if (i%2==0) Color(0xFF117675) else navy,Offset(a-15,174-h),Size(30f,h))
        block(a-1,158-h/3,2f,h,navy)
        drawCircle(navy,21f,Offset(a,180f))
    }
    block(-220f,182f,640f,10f,navy)
}
