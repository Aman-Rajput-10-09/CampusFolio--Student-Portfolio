package com.aman.campusfolio

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.aman.campusfolio.core.notifications.CampusNotificationHelper
import com.aman.campusfolio.ui.navigation.CampusFolioRoot
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.CampusFolioTheme

class MainActivity : ComponentActivity() {
    private val targetLinkState = mutableStateOf<String?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        targetLinkState.value = intent?.getStringExtra("target_link")
        val container = (application as CampusFolioApp).container

        setContent {
            CampusFolioTheme {
                var showPermissionDialog by remember { mutableStateOf(false) }

                val permissionLauncher = rememberLauncherForActivityResult(
                    contract = ActivityResultContracts.RequestPermission(),
                ) { _ ->
                    container.tokenStore.notificationPrompted = true
                }

                CampusFolioRoot(
                    container = container,
                    initialTargetLink = targetLinkState.value,
                    onAuthenticated = {
                        if (
                            Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                            !CampusNotificationHelper.hasNotificationPermission(this@MainActivity) &&
                            !container.tokenStore.notificationPrompted
                        ) {
                            showPermissionDialog = true
                        }
                    },
                )

                if (showPermissionDialog) {
                    AlertDialog(
                        onDismissRequest = {
                            showPermissionDialog = false
                            container.tokenStore.notificationPrompted = true
                        },
                        icon = {
                            Icon(
                                Icons.Rounded.NotificationsActive,
                                contentDescription = null,
                                tint = Brand700,
                            )
                        },
                        title = { Text("Enable Live Campus Alerts") },
                        text = {
                            Text(
                                "Get instant notifications when faculty post important notices or students share new projects, internships, and achievements on the Campus Feed.",
                            )
                        },
                        confirmButton = {
                            Button(
                                onClick = {
                                    showPermissionDialog = false
                                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                        permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                    }
                                },
                            ) {
                                Text("Allow notifications")
                            }
                        },
                        dismissButton = {
                            TextButton(
                                onClick = {
                                    showPermissionDialog = false
                                    container.tokenStore.notificationPrompted = true
                                },
                            ) {
                                Text("Not now")
                            }
                        },
                    )
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        targetLinkState.value = intent.getStringExtra("target_link")
    }
}
