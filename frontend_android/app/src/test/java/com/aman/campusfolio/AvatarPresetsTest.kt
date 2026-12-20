package com.aman.campusfolio

import com.aman.campusfolio.core.util.AvatarPresets
import org.junit.Assert.*
import org.junit.Test

class AvatarPresetsTest {
    @Test fun everyPortraitHasADistinctAndroidResource() {
        val resources = AvatarPresets.paths.mapNotNull(AvatarPresets::drawable)
        assertEquals(12, resources.distinct().size)
        for (path in AvatarPresets.paths) {
            assertEquals(path, AvatarPresets.presetPath("https://example.org$path?v=1"))
        }
    }

    @Test fun photosAndInitialsRemainSeparateFromPresets() {
        assertNull(AvatarPresets.drawable(null))
        assertNull(AvatarPresets.drawable("/uploads/photo.jpg"))
        assertNull(AvatarPresets.drawable("https://example.org/image/upload/me.jpg"))
        assertNull(AvatarPresets.drawable("/assets/portraits/unknown.svg"))
    }
}
