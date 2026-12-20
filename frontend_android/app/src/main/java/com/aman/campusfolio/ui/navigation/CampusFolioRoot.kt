package com.aman.campusfolio.ui.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.Code
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewmodel.compose.viewModel
import com.aman.campusfolio.core.network.NetworkResult
import com.aman.campusfolio.core.notifications.CampusNotificationHelper
import com.aman.campusfolio.di.AppContainer
import com.aman.campusfolio.domain.model.NotificationItem
import com.aman.campusfolio.domain.model.UserRole
import com.aman.campusfolio.ui.auth.AuthViewModel
import com.aman.campusfolio.ui.auth.LoginScreen
import com.aman.campusfolio.ui.auth.RegisterScreen
import com.aman.campusfolio.ui.campus.CampusFeedScreen
import com.aman.campusfolio.ui.campus.CampusViewModel
import com.aman.campusfolio.ui.campus.NoticeBoardScreen
import com.aman.campusfolio.ui.components.AvatarPickerSheet
import com.aman.campusfolio.ui.components.AvatarView
import com.aman.campusfolio.ui.components.LoadingBox
import com.aman.campusfolio.ui.components.NotificationSheet
import com.aman.campusfolio.ui.contributions.ContributionsScreen
import com.aman.campusfolio.ui.contributions.ContributionsViewModel
import com.aman.campusfolio.ui.faculty.FacultyDirectoryScreen
import com.aman.campusfolio.ui.faculty.FacultyRagBotScreen
import com.aman.campusfolio.ui.faculty.FacultyViewModel
import com.aman.campusfolio.ui.student.PeerDirectoryScreen
import com.aman.campusfolio.ui.student.StudentPortfolioScreen
import com.aman.campusfolio.ui.student.StudentViewModel
import com.aman.campusfolio.ui.team.TeamScreen
import com.aman.campusfolio.ui.theme.Brand700
import com.aman.campusfolio.ui.theme.Rose700
import com.aman.campusfolio.ui.theme.SurfaceCanvas
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Suppress("UNCHECKED_CAST")
private fun factory(container: AppContainer) = object : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T = when (modelClass) {
        AuthViewModel::class.java -> AuthViewModel(container) as T
        CampusViewModel::class.java -> CampusViewModel(container) as T
        StudentViewModel::class.java -> StudentViewModel(container) as T
        FacultyViewModel::class.java -> FacultyViewModel(container) as T
        ContributionsViewModel::class.java -> ContributionsViewModel(container) as T
        else -> error("Unknown ViewModel: ${modelClass.name}")
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CampusFolioRoot(
    container: AppContainer,
    initialTargetLink: String? = null,
    onAuthenticated: () -> Unit = {},
) {
    val vmFactory = remember(container) { factory(container) }
    val authVm: AuthViewModel = viewModel(factory = vmFactory)
    val authState by authVm.state.collectAsState()
    var showRegister by remember { mutableStateOf(false) }

    if (authState.isCheckingSession) {
        Box(modifier = Modifier.fillMaxSize().background(SurfaceCanvas), contentAlignment = Alignment.Center) {
            LoadingBox("Starting CampusFolio…")
        }
        return
    }

    val user = authState.user
    if (user == null) {
        if (showRegister) {
            RegisterScreen(
                state = authState,
                onRegisterStudent = authVm::registerStudent,
                onRegisterFaculty = authVm::registerFaculty,
                onBackToLogin = {
                    authVm.clearTransient()
                    showRegister = false
                },
            )
        } else {
            LoginScreen(
                state = authState,
                onLogin = authVm::login,
                onNavigateRegister = {
                    authVm.clearTransient()
                    showRegister = true
                },
                onUpdateBaseUrl = authVm::updateBaseUrl,
            )
        }
        return
    }

    LaunchedEffect(user.id) { onAuthenticated() }

    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    val campusVm: CampusViewModel = viewModel(factory = vmFactory)
    val studentVm: StudentViewModel = viewModel(factory = vmFactory)
    val facultyVm: FacultyViewModel = viewModel(factory = vmFactory)
    val contribVm: ContributionsViewModel = viewModel(factory = vmFactory)

    val campusState by campusVm.state.collectAsState()
    val studentState by studentVm.state.collectAsState()
    val facultyState by facultyVm.state.collectAsState()
    val contribState by contribVm.state.collectAsState()

    val isFaculty = user.role == UserRole.FACULTY
    val navItems = remember(user.role) { AppDestination.forRole(user.role) }
    var currentDest by remember(user.role) { mutableStateOf(AppDestination.FEED) }

    var showNotifications by remember { mutableStateOf(false) }
    var showAvatarSheet by remember { mutableStateOf(false) }
    var notifications by remember { mutableStateOf<List<NotificationItem>>(emptyList()) }
    var unreadCount by remember { mutableStateOf(0) }

    suspend fun refreshNotifications(notifyNew: Boolean = false) {
        val res = container.notificationRepository.fetchNotifications(25)
        if (res is NetworkResult.Success) {
            val fetched = res.data.items
            val store = container.tokenStore
            if (!store.notificationsInitialized) {
                store.markNotificationsSeen(fetched.map { it.id })
                store.notificationsInitialized = true
            } else if (notifyNew) {
                val seen = store.seenNotificationIds
                val fresh = fetched.filter { !it.isRead && it.id !in seen }
                if (fresh.isNotEmpty()) {
                    fresh.asReversed().forEach { item ->
                        CampusNotificationHelper.showLiveNotification(context, item)
                    }
                    snackbarHostState.showSnackbar(fresh.first().title)
                    store.markNotificationsSeen(fresh.map { it.id })
                }
            }
            notifications = fetched
            unreadCount = res.data.unreadCount
        }
    }

    // Handle deep link from tapped Android notification
    LaunchedEffect(initialTargetLink) {
        when {
            initialTargetLink?.startsWith("/notices") == true -> currentDest = AppDestination.NOTICES
            initialTargetLink?.startsWith("/campus") == true -> currentDest = AppDestination.FEED
        }
    }

    // Load role-specific data once per signed-in user
    LaunchedEffect(user.id) {
        refreshNotifications()
        campusVm.refreshAll()
        contribVm.load()
        if (isFaculty) facultyVm.loadStudents()
        else {
            studentVm.loadProfile()
            studentVm.loadPeers()
        }
    }

    // Live SSE notification listener + automatic reconnect
    LaunchedEffect(user.id, authState.baseUrl) {
        while (true) {
            val token = container.authRepository.getToken() ?: break
            runCatching {
                container.streamClient.observe(authState.baseUrl, token).collect { incoming ->
                    if (notifications.none { it.id == incoming.id }) {
                        notifications = (listOf(incoming) + notifications).take(25)
                        unreadCount += 1
                    }
                    val seen = container.tokenStore.seenNotificationIds
                    if (incoming.id !in seen) {
                        container.tokenStore.markNotificationsSeen(listOf(incoming.id))
                        CampusNotificationHelper.showLiveNotification(context, incoming)
                        snackbarHostState.showSnackbar(incoming.title)
                    }
                }
            }
            delay(8_000)
        }
    }

    // Reliable foreground polling fallback (works on Vercel serverless where SSE drops)
    LaunchedEffect(user.id, authState.baseUrl) {
        while (true) {
            delay(20_000)
            refreshNotifications(notifyNew = true)
        }
    }

    // Surface transient feedback messages
    LaunchedEffect(campusState.message, studentState.message, contribState.message) {
        val msg = campusState.message ?: studentState.message ?: contribState.message
        if (msg != null) {
            snackbarHostState.showSnackbar(msg)
            campusVm.clearMessage()
            studentVm.clearMessage()
            contribVm.clearMessage()
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useRail = maxWidth >= 600.dp

        Scaffold(
            containerColor = SurfaceCanvas,
            snackbarHost = { SnackbarHost(snackbarHostState) },
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White),
                    title = {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Campus", fontWeight = FontWeight.ExtraBold, color = Color(0xFF0F2F36))
                            Text("Folio", fontWeight = FontWeight.ExtraBold, color = Brand700)
                        }
                    },
                    actions = {
                        IconButton(onClick = { currentDest = AppDestination.TEAM }) {
                            Icon(Icons.Rounded.Code, contentDescription = "Team", tint = if (currentDest == AppDestination.TEAM) Brand700 else Color(0xFF475569))
                        }
                        IconButton(onClick = {
                            showNotifications = true
                            scope.launch { refreshNotifications() }
                        }) {
                            BadgedBox(
                                badge = {
                                    if (unreadCount > 0) {
                                        Badge(containerColor = Rose700, contentColor = Color.White) {
                                            Text(if (unreadCount > 9) "9+" else "$unreadCount")
                                        }
                                    }
                                },
                            ) {
                                Icon(Icons.Rounded.Notifications, contentDescription = "Notifications")
                            }
                        }
                        Box(
                            modifier = Modifier
                                .padding(horizontal = 4.dp)
                                .clip(CircleShape)
                                .clickable { showAvatarSheet = true },
                        ) {
                            AvatarView(name = user.fullName, src = user.avatarUrl, baseUrl = authState.baseUrl, size = 34.dp)
                        }
                        IconButton(onClick = authVm::logout) {
                            Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = "Sign out")
                        }
                    },
                )
            },
            bottomBar = {
                if (!useRail) {
                    NavigationBar(containerColor = Color.White) {
                        navItems.forEach { dest ->
                            NavigationBarItem(
                                selected = currentDest == dest,
                                onClick = { currentDest = dest },
                                icon = { Icon(dest.icon, contentDescription = dest.label) },
                                label = { Text(dest.label, style = MaterialTheme.typography.labelSmall) },
                            )
                        }
                    }
                }
            },
        ) { innerPadding ->
            Row(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
                if (useRail) {
                    NavigationRail(containerColor = Color.White, modifier = Modifier.fillMaxHeight()) {
                        navItems.forEach { dest ->
                            NavigationRailItem(
                                selected = currentDest == dest,
                                onClick = { currentDest = dest },
                                icon = { Icon(dest.icon, contentDescription = dest.label) },
                                label = { Text(dest.label) },
                            )
                        }
                    }
                }

                Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                    when (currentDest) {
                        AppDestination.FEED -> CampusFeedScreen(
                            state = campusState,
                            baseUrl = authState.baseUrl,
                            onTopicChange = campusVm::setTopic,
                            onQueryChange = campusVm::setQuery,
                            onSearch = campusVm::searchFeed,
                            onPageChange = campusVm::loadFeed,
                            onRefresh = campusVm::refreshAll,
                            onSkillClick = { skill ->
                                if (isFaculty) {
                                    facultyVm.applySkillFilter(skill)
                                    currentDest = AppDestination.DIRECTORY
                                } else {
                                    studentVm.applySkillFilter(skill)
                                    currentDest = AppDestination.PEERS
                                }
                            },
                        )

                        AppDestination.NOTICES -> NoticeBoardScreen(
                            state = campusState,
                            isFaculty = isFaculty,
                            onPostNotice = campusVm::postNotice,
                            onDeleteNotice = campusVm::deleteNotice,
                            onPageChange = campusVm::setNoticesPage,
                        )

                        AppDestination.PORTFOLIO -> StudentPortfolioScreen(
                            state = studentState,
                            baseUrl = authState.baseUrl,
                            onEditProfile = { dept, prog, batch, cgpa, headline, bio, skills, gh, li, web, sum, done ->
                                studentVm.updateProfile(dept, prog, batch, cgpa, headline, bio, skills, gh, li, web, sum, done)
                            },
                            onAddProject = studentVm::addProject,
                            onDeleteProject = studentVm::deleteProject,
                            onAddAchievement = studentVm::addAchievement,
                            onUploadCertificate = studentVm::uploadCertificate,
                            onDeleteAchievement = studentVm::deleteAchievement,
                            onToggleShare = studentVm::toggleShare,
                            onOpenAvatarPicker = { showAvatarSheet = true },
                        )

                        AppDestination.PEERS -> PeerDirectoryScreen(
                            state = studentState,
                            baseUrl = authState.baseUrl,
                            onQueryChange = { studentVm.setPeerFilters(query = it) },
                            onBatchChange = { studentVm.setPeerFilters(batch = it) },
                            onSkillChange = { studentVm.setPeerFilters(skill = it) },
                            onSearch = studentVm::loadPeers,
                            onPageChange = studentVm::setPeerPage,
                            onOpenPeer = studentVm::openPeer,
                            onDismissPeer = studentVm::dismissPeer,
                        )

                        AppDestination.DIRECTORY -> FacultyDirectoryScreen(
                            state = facultyState,
                            baseUrl = authState.baseUrl,
                            onQueryChange = { facultyVm.setFilters(query = it) },
                            onBatchChange = { facultyVm.setFilters(batch = it) },
                            onSkillChange = { facultyVm.setFilters(skill = it) },
                            onMinCgpaChange = { facultyVm.setFilters(minCgpa = it) },
                            onSearch = facultyVm::loadStudents,
                            onPageChange = facultyVm::setPage,
                            onOpenStudent = facultyVm::openStudent,
                            onDismissStudent = facultyVm::dismissStudent,
                        )

                        AppDestination.AI_BOT -> FacultyRagBotScreen(
                            state = facultyState,
                            baseUrl = authState.baseUrl,
                            onQuery = { facultyVm.queryRag(it) },
                            onClearChat = facultyVm::clearRagChat,
                        )

                        AppDestination.CONTRIBUTIONS -> ContributionsScreen(
                            state = contribState,
                            onSelectGroup = contribVm::setActiveGroup,
                            onSelectStatus = contribVm::setStatusFilter,
                            onSave = contribVm::saveSubmission,
                        )

                        AppDestination.TEAM -> TeamScreen(baseUrl = authState.baseUrl)
                    }
                }
            }
        }
    }

    if (showNotifications) {
        NotificationSheet(
            items = notifications,
            unreadCount = unreadCount,
            onDismiss = { showNotifications = false },
            onMarkAllRead = {
                scope.launch {
                    container.notificationRepository.markAllRead()
                    notifications = notifications.map { it.copy(isRead = true) }
                    unreadCount = 0
                }
            },
            onItemClick = { item ->
                showNotifications = false
                if (!item.isRead) {
                    notifications = notifications.map { if (it.id == item.id) it.copy(isRead = true) else it }
                    unreadCount = (unreadCount - 1).coerceAtLeast(0)
                    scope.launch { container.notificationRepository.markRead(item.id) }
                }
                currentDest = if (item.link.startsWith("/notices")) AppDestination.NOTICES else AppDestination.FEED
            },
        )
    }

    if (showAvatarSheet) {
        AvatarPickerSheet(
            userName = user.fullName,
            currentAvatarUrl = user.avatarUrl,
            baseUrl = authState.baseUrl,
            busy = authState.avatarBusy,
            error = authState.error,
            onDismiss = { authVm.clearTransient(); showAvatarSheet = false },
            onSave = { selected, photo ->
                authVm.updateAvatar(selected, photo) {
                    showAvatarSheet = false
                    campusVm.refreshAll()
                    if (!isFaculty) studentVm.loadProfile()
                }
            },
        )
    }
}
