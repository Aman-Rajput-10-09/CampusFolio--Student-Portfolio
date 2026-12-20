package com.aman.campusfolio.ui.auth

import com.aman.campusfolio.core.config.AppConfig
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.Lock
import com.aman.campusfolio.ui.components.CampusFolioMark
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import com.aman.campusfolio.ui.components.CampusScene
import com.aman.campusfolio.ui.components.arrive
import com.aman.campusfolio.ui.theme.SurfaceCanvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.aman.campusfolio.ui.components.ErrorBanner
import com.aman.campusfolio.ui.team.TeamScreen
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Brand950
import com.aman.campusfolio.ui.theme.Slate600

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LoginScreen(
    state: AuthUiState,
    onLogin: (String, String) -> Unit,
    onDismissAdminMessage: () -> Unit,
    onNavigateRegister: () -> Unit,
    onUpdateBaseUrl: (String) -> Unit,
) {
    val scroll = rememberScrollState()
    val lightBackground by androidx.compose.runtime.remember { androidx.compose.runtime.derivedStateOf { scroll.value > 0 } }
    val view = LocalView.current
    DisposableEffect(view, lightBackground) {
        val window = (view.context as? android.app.Activity)?.window
        val controller = window?.let { WindowCompat.getInsetsController(it, view) }
        val previous = controller?.isAppearanceLightStatusBars
        controller?.isAppearanceLightStatusBars = lightBackground
        onDispose { if (previous != null) controller.isAppearanceLightStatusBars = previous }
    }
    val uriHandler = LocalUriHandler.current
    val loginUrl = "${AppConfig.DEFAULT_WEB_URL}/login"
    var browserUnavailable by remember { mutableStateOf(false) }
    fun openWebsite() {
        try {
            uriHandler.openUri(loginUrl)
            onDismissAdminMessage()
        } catch (_: IllegalArgumentException) {
            browserUnavailable = true
        }
    }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var showServerDialog by remember { mutableStateOf(false) }
    var showTeamDialog by remember { mutableStateOf(false) }
    var urlInput by remember(state.baseUrl) { mutableStateOf(state.baseUrl) }

    Box(Modifier.fillMaxSize().background(SurfaceCanvas).imePadding(), contentAlignment = Alignment.TopCenter) {
        Column(
            modifier = Modifier.widthIn(max = 540.dp).fillMaxWidth()
                .verticalScroll(scroll).navigationBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(Modifier.fillMaxWidth().heightIn(min = 260.dp).background(Brand950)) {
                CampusScene(Modifier.matchParentSize())
                Row(
                    Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 22.dp, vertical = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    CampusFolioMark()
                    Text("CampusFolio", style = MaterialTheme.typography.headlineSmall,
                        color = Color.White, modifier = Modifier.weight(1f))
                    IconButton(onClick = { showServerDialog = true }) {
                        Icon(Icons.Rounded.Settings, contentDescription = "Server URL", tint = Color.White)
                    }
                }
            }
            Card(
                shape = RoundedCornerShape(30.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp).offset(y = (-16).dp).arrive(),
            ) {
                Column(
                    modifier = Modifier.padding(22.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("Welcome back", style = MaterialTheme.typography.displaySmall)
                        Text(
                            "Sign in with your student or faculty account.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = Slate600,
                        )
                    }

                    state.error?.let { ErrorBanner(it) }

                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("University email") },
                        leadingIcon = { Icon(Icons.Rounded.Email, contentDescription = null) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )

                    OutlinedTextField(
                        value = password,
                        onValueChange = { password = it },
                        label = { Text("Password") },
                        leadingIcon = { Icon(Icons.Rounded.Lock, contentDescription = null) },
                        trailingIcon = {
                            IconButton(onClick = { showPassword = !showPassword }) {
                                Icon(
                                    if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                    contentDescription = "Toggle password visibility",
                                )
                            }
                        },
                        singleLine = true,
                        visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )

                    Button(
                        onClick = { onLogin(email, password) },
                        enabled = !state.loading,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth().height(54.dp),
                    ) {
                        if (state.loading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(20.dp),
                                color = Color.White,
                                strokeWidth = 2.dp,
                            )
                        } else {
                            Text("Sign in", fontWeight = FontWeight.Bold)
                            Spacer(Modifier.size(6.dp))
                            Icon(Icons.AutoMirrored.Rounded.ArrowForward, contentDescription = null, modifier = Modifier.size(18.dp))
                        }
                    }

                    androidx.compose.foundation.layout.FlowRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.Center,
                        itemVerticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("New to CampusFolio?", style = MaterialTheme.typography.bodyMedium, color = Slate600)
                        TextButton(onClick = onNavigateRegister) {
                            Text("Request access", fontWeight = FontWeight.Bold, color = Brand700)
                        }
                    }
                }
            }

            TextButton(onClick = { openWebsite() }) {
                Text("Admin sign-in · Website only ↗", color = Brand700)
            }
            TextButton(onClick = { showTeamDialog = true }) {
                Text("Development Team", fontWeight = FontWeight.Bold, color = Brand700)
            }
        }
    }

    state.adminMessage?.let { message ->
        LaunchedEffect(message) {
            password = ""
            showPassword = false
        }
        AlertDialog(
            onDismissRequest = onDismissAdminMessage,
            title = { Text("Admin sign-in is website only") },
            text = { Text(message) },
            confirmButton = { TextButton(onClick = { openWebsite() }) { Text("Open website") } },
            dismissButton = { TextButton(onClick = onDismissAdminMessage) { Text("Close") } },
        )
    }

    if (browserUnavailable) {
        AlertDialog(
            onDismissRequest = { browserUnavailable = false },
            title = { Text("No browser available") },
            text = { androidx.compose.foundation.text.selection.SelectionContainer { Text(loginUrl) } },
            confirmButton = { TextButton(onClick = { browserUnavailable = false }) { Text("Close") } },
        )
    }

    if (showTeamDialog) {
        Dialog(
            onDismissRequest = { showTeamDialog = false },
            properties = DialogProperties(usePlatformDefaultWidth = false),
        ) {
            Scaffold(
                topBar = {
                    TopAppBar(
                        title = { Text("Development Team", fontWeight = FontWeight.Bold) },
                        navigationIcon = {
                            IconButton(onClick = { showTeamDialog = false }) {
                                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                            }
                        },
                        colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White),
                    )
                },
            ) { innerPadding ->
                Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
                    TeamScreen(baseUrl = state.baseUrl)
                }
            }
        }
    }

    if (showServerDialog) {
        AlertDialog(
            onDismissRequest = { showServerDialog = false },
            title = { Text("Backend server URL") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Defaults to the deployed backend (${AppConfig.DEFAULT_BASE_URL}). For local testing, use http://10.0.2.2:8000 (emulator) or your LAN IP.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = Slate600,
                    )
                    OutlinedTextField(
                        value = urlInput,
                        onValueChange = { urlInput = it },
                        singleLine = true,
                        label = { Text("Server URL") },
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    onUpdateBaseUrl(urlInput)
                    showServerDialog = false
                }) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showServerDialog = false }) { Text("Cancel") }
            },
        )
    }
}
