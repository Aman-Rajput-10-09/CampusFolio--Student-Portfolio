package com.aman.campusfolio

import android.app.Application
import com.aman.campusfolio.core.notifications.CampusNotificationHelper
import com.aman.campusfolio.core.notifications.NotificationPollWorker
import com.aman.campusfolio.di.AppContainer

class CampusFolioApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        CampusNotificationHelper.ensureChannels(this)
        NotificationPollWorker.schedule(this)
    }
}
