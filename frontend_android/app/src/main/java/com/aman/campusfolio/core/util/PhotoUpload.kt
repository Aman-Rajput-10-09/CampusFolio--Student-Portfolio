package com.aman.campusfolio.core.util

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.net.Uri
import com.aman.campusfolio.core.network.NetworkResult
import java.io.ByteArrayOutputStream
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

// Decode at a bounded size and re-encode without location metadata.
suspend fun <T> uploadPhoto(
    resolver: ContentResolver,
    uri: Uri,
    maxSide: Int,
    send: suspend (ByteArray) -> NetworkResult<T>,
): NetworkResult<T> {
    val bytes = try {
        withContext(Dispatchers.IO) {
            require(uri.scheme == ContentResolver.SCHEME_CONTENT)
            val source = ImageDecoder.createSource(resolver, uri)
            val bitmap = ImageDecoder.decodeBitmap(source) { decoder, info, _ ->
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                val size = info.size
                val ratio = maxSide.toDouble() / maxOf(size.width, size.height)
                if (ratio < 1) {
                    decoder.setTargetSize(
                        (size.width * ratio).toInt().coerceAtLeast(1),
                        (size.height * ratio).toInt().coerceAtLeast(1),
                    )
                }
            }
            try {
                val out = ByteArrayOutputStream()
                check(bitmap.compress(Bitmap.CompressFormat.JPEG, 90, out))
                out.toByteArray()
            } finally {
                bitmap.recycle()
            }
        }
    } catch (e: CancellationException) {
        throw e
    } catch (_: Exception) {
        return NetworkResult.Error("Could not read this photo. Choose another image.")
    }
    if (bytes.size > 4_000_000) return NetworkResult.Error("Please choose a smaller photo.")
    return send(bytes)
}
