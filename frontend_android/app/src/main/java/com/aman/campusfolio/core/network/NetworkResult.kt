package com.aman.campusfolio.core.network

import org.json.JSONObject
import retrofit2.HttpException
import java.io.IOException

sealed interface NetworkResult<out T> {
    data class Success<T>(val data: T) : NetworkResult<T>
    data class Error(val message: String, val code: Int? = null, val adminWebOnly: Boolean = false) : NetworkResult<Nothing>
}

inline fun <T> safeApiCall(block: () -> T): NetworkResult<T> {
    return try {
        NetworkResult.Success(block())
    } catch (e: HttpException) {
        val detail = parseErrorDetail(e.response()?.errorBody()?.string())
            ?: "Request failed (${e.code()})"
        NetworkResult.Error(detail, e.code())
    } catch (_: IOException) {
        NetworkResult.Error("Cannot reach server. Check your network and backend URL.")
    } catch (e: Exception) {
        NetworkResult.Error(e.message ?: "Unexpected error occurred.")
    }
}

fun parseErrorDetail(body: String?): String? {
    if (body.isNullOrBlank()) return null
    return try {
        val json = JSONObject(body)
        when {
            json.has("detail") -> {
                val raw = json.get("detail")
                if (raw is String) raw else raw.toString()
            }
            else -> null
        }
    } catch (_: Exception) {
        null
    }
}
