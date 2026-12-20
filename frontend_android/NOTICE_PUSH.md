# Android notice delivery

The app listens for live events while visible, checks immediately on start or return, and checks again 10 seconds after each completed foreground request. Android schedules the periodic fallback at a minimum interval of 15 minutes and can defer it further. Enable Firebase Cloud Messaging (FCM) for timely background alerts.

## Enable background delivery

1. In the [Firebase console](https://console.firebase.google.com/), choose a project dedicated to this CampusFolio environment. Register the Android application `com.aman.campusfolio`. Download its Android configuration to `frontend_android/app/google-services.json`. This file is ignored by Git. Gradle enables the Google Services plugin when this file is present.
2. Enable the Firebase Cloud Messaging API (HTTP v1) for the same project. Give a dedicated server service account permission to send FCM messages. Set the backend secret `FIREBASE_SERVICE_ACCOUNT_JSON` to the service account's complete JSON as a single line. Use the deployment's secret manager. Keep the private key out of the Android app, Git and chat.
3. Redeploy the backend with `backend/requirements.txt`. Rebuild and install the Android app after adding the Android configuration. Sign in and allow notifications. Users who previously declined can enable them in Android Settings under Apps → CampusFolio → Notifications and reopen the app.
4. Put the signed-in phone in the background. From a different faculty or admin account, post a test notice. Confirm one system alert appears, tap it to open Notices, and check for duplicates after returning to the app. Repeat with the app open. Use a device with Google Play services and avoid force-stopping the app.

The topic `campusfolio_notices` carries only a notification ID. Android retrieves the notice through the authenticated notifications API, which excludes the author. An expired session can receive a generic sign-in reminder. Do not put names or notice contents in the topic. The backend logs a warning on FCM failure and retains the notice. Offline devices, denied permissions, OS scheduling and push service availability can all affect delivery time.

[Firebase Android setup](https://firebase.google.com/docs/android/setup) · [FCM server authorization](https://firebase.google.com/docs/cloud-messaging/send/v1-api) · [Android message priority](https://firebase.google.com/docs/cloud-messaging/android/message-priority)
