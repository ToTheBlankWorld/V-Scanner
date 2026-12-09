package com.vsecurity.scanner.ui.navigation

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import com.vsecurity.scanner.ui.screens.*
import com.vsecurity.scanner.ui.viewmodel.AlertsViewModel

/**
 * Navigation destinations
 */
sealed class Screen(
    val route: String,
    val title: String,
    val icon: ImageVector
) {
    object Dashboard : Screen("dashboard", "Dashboard", Icons.Default.Home)
    object Scanner : Screen("scanner", "Scanner", Icons.Default.Security)
    object Guardian : Screen("guardian", "Guardian", Icons.Default.Shield)
    object Alerts : Screen("alerts", "Alerts", Icons.Default.Warning)
    object Settings : Screen("settings", "Settings", Icons.Default.Settings)
}

val bottomNavItems = listOf(
    Screen.Dashboard,
    Screen.Scanner,
    Screen.Guardian,
    Screen.Alerts,
    Screen.Settings
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VScannerNavigation(navController: NavHostController) {
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val alertsViewModel: AlertsViewModel = hiltViewModel()
    val alertsState by alertsViewModel.uiState.collectAsState()
    val unreadCount = alertsState.unacknowledgedCount

    Scaffold(
        bottomBar = {
            NavigationBar(
                containerColor = MaterialTheme.colorScheme.surface,
                tonalElevation = 0.dp
            ) {
                bottomNavItems.forEach { screen ->
                    val selected = currentRoute == screen.route
                    NavigationBarItem(
                        icon = {
                            if (screen == Screen.Alerts && unreadCount > 0) {
                                BadgedBox(
                                    badge = {
                                        Badge {
                                            Text(unreadCount.toString())
                                        }
                                    }
                                ) {
                                    Icon(screen.icon, contentDescription = screen.title)
                                }
                            } else {
                                Icon(screen.icon, contentDescription = screen.title)
                            }
                        },
                        label = { Text(screen.title) },
                        selected = selected,
                        onClick = {
                            navController.navigate(screen.route) {
                                popUpTo(navController.graph.startDestinationId) {
                                    saveState = true
                                }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.primary,
                            selectedTextColor = MaterialTheme.colorScheme.onSurface,
                            indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                            unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
                            unselectedTextColor = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    )
                }
            }
        }
    ) { paddingValues ->
        NavHost(
            navController = navController,
            startDestination = Screen.Dashboard.route,
            modifier = Modifier.padding(paddingValues),
            enterTransition = {
                fadeIn(animationSpec = tween(350, easing = FastOutSlowInEasing)) +
                    slideInHorizontally(
                        animationSpec = tween(350, easing = FastOutSlowInEasing),
                        initialOffsetX = { it / 10 }
                    )
            },
            exitTransition = {
                fadeOut(animationSpec = tween(250, easing = FastOutSlowInEasing)) +
                    slideOutHorizontally(
                        animationSpec = tween(250, easing = FastOutSlowInEasing),
                        targetOffsetX = { -it / 10 }
                    )
            },
            popEnterTransition = {
                fadeIn(animationSpec = tween(350, easing = FastOutSlowInEasing)) +
                    slideInHorizontally(
                        animationSpec = tween(350, easing = FastOutSlowInEasing),
                        initialOffsetX = { -it / 10 }
                    )
            },
            popExitTransition = {
                fadeOut(animationSpec = tween(250, easing = FastOutSlowInEasing)) +
                    slideOutHorizontally(
                        animationSpec = tween(250, easing = FastOutSlowInEasing),
                        targetOffsetX = { it / 10 }
                    )
            }
        ) {
            composable(Screen.Dashboard.route) {
                DashboardScreen(navController)
            }
            composable(Screen.Scanner.route) {
                ScannerScreen(navController)
            }
            composable(Screen.Guardian.route) {
                GuardianScreen(navController)
            }
            composable(Screen.Alerts.route) {
                AlertsScreen(navController)
            }
            composable(Screen.Settings.route) {
                SettingsScreen(navController)
            }
        }
    }
}
