package com.vsecurity.scanner.ui.screens

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.navigation.NavController
import com.vsecurity.scanner.ui.components.BrandHeader
import com.vsecurity.scanner.ui.components.EntranceItem
import com.vsecurity.scanner.ui.theme.*
import com.vsecurity.scanner.ui.viewmodel.SettingsViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    navController: NavController,
    viewModel: SettingsViewModel = hiltViewModel()
) {
    val uiState by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    // Refresh permission status when user returns from system settings
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                viewModel.refreshPermissions()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Header
        item {
            EntranceItem(0) {
                BrandHeader(
                    title = "Settings",
                    subtitle = "Permissions, guardian and app behaviour"
                )
            }
        }

        // Permissions Section
        item {
            SettingsSection(title = "Permissions", index = 1) {
                PermissionItem(
                    title = "Usage Access",
                    description = "Required for sensor monitoring",
                    isGranted = uiState.hasUsageStatsPermission,
                    onRequest = {
                        context.startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS))
                    }
                )
                Divider()
                PermissionItem(
                    title = "Notifications",
                    description = "For privacy alerts",
                    isGranted = uiState.hasNotificationPermission,
                    onRequest = {
                        context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                            putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                        })
                    }
                )
            }
        }

        // Scanner Settings
        item {
            SettingsSection(title = "Scanner", index = 2) {
                SettingsToggleItem(
                    icon = Icons.Default.Android,
                    title = "Include System Apps",
                    description = "Scan system apps along with user apps",
                    checked = uiState.includeSystemApps,
                    onCheckedChange = { viewModel.setIncludeSystemApps(it) }
                )
            }
        }

        // Guardian Settings
        item {
            SettingsSection(title = "Privacy Guardian", index = 3) {
                SettingsToggleItem(
                    icon = Icons.Default.Shield,
                    title = "Enable Guardian",
                    description = "Monitor sensor access by apps",
                    checked = uiState.guardianEnabled,
                    onCheckedChange = { viewModel.setGuardianEnabled(it) }
                )
                Divider()
                SettingsToggleItem(
                    icon = Icons.Default.PowerSettingsNew,
                    title = "Start on Boot",
                    description = "Automatically start Guardian on device boot",
                    checked = uiState.startOnBoot,
                    onCheckedChange = { viewModel.setStartOnBoot(it) }
                )
            }
        }

        // Alert Threshold
        item {
            SettingsSection(title = "Alert Threshold", index = 4) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text("Frequent access threshold")
                        Text("${uiState.frequentThreshold}/hour")
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Slider(
                        value = uiState.frequentThreshold.toFloat(),
                        onValueChange = { viewModel.setFrequentThreshold(it.toInt()) },
                        valueRange = 5f..50f,
                        steps = 8
                    )
                    Text(
                        text = "Alert when an app accesses a sensor more than ${uiState.frequentThreshold} times per hour",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        // Data Management
        item {
            SettingsSection(title = "Data Management", index = 5) {
                SettingsActionItem(
                    icon = Icons.Default.Delete,
                    title = "Clear Scan History",
                    description = "Remove all scanned app data",
                    onClick = { viewModel.clearScanHistory() }
                )
                Divider()
                SettingsActionItem(
                    icon = Icons.Default.DeleteSweep,
                    title = "Clear Sensor Logs",
                    description = "Remove all sensor access logs",
                    onClick = { viewModel.clearSensorLogs() }
                )
                Divider()
                SettingsActionItem(
                    icon = Icons.Default.NotificationsOff,
                    title = "Clear All Alerts",
                    description = "Dismiss all privacy alerts",
                    onClick = { viewModel.clearAllAlerts() }
                )
            }
        }

        // Appearance
        item {
            SettingsSection(title = "Appearance", index = 6) {
                SettingsToggleItem(
                    icon = Icons.Default.DarkMode,
                    title = "Dark Theme",
                    description = "Use dark color scheme",
                    checked = uiState.darkTheme,
                    onCheckedChange = { viewModel.setDarkTheme(it) }
                )
            }
        }

        // About
        item {
            SettingsSection(title = "About", index = 7) {
                SettingsInfoItem(
                    icon = Icons.Default.Info,
                    title = "Version",
                    value = "1.0.0"
                )
                Divider()
                SettingsInfoItem(
                    icon = Icons.Default.Security,
                    title = "V Scanner",
                    value = "Mobile Security Suite"
                )
            }
        }

        // Bottom spacing
        item { Spacer(modifier = Modifier.height(16.dp)) }
    }
}

@Composable
fun SettingsSection(
    title: String,
    index: Int = 0,
    content: @Composable ColumnScope.() -> Unit
) {
    EntranceItem(index) {
    Column {
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            color = MaterialTheme.colorScheme.primary
        )
        Spacer(modifier = Modifier.height(8.dp))
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(20.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            colors = CardDefaults.cardColors(
                containerColor = MaterialTheme.colorScheme.surface
            )
        ) {
            Column(content = content)
        }
    }
    }
}

@Composable
fun PermissionItem(
    title: String,
    description: String,
    isGranted: Boolean,
    onRequest: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.width(8.dp))
                if (isGranted) {
                    Icon(
                        imageVector = Icons.Default.CheckCircle,
                        contentDescription = "Granted",
                        tint = SecurityGreen,
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
            Text(
                text = description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (!isGranted) {
            Button(
                onClick = onRequest,
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text("Grant")
            }
        }
    }
}

@Composable
fun SettingsToggleItem(
    icon: ImageVector,
    title: String,
    description: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            modifier = Modifier.weight(1f),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.width(16.dp))
            Column {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange
        )
    }
}

@Composable
fun SettingsActionItem(
    icon: ImageVector,
    title: String,
    description: String,
    onClick: () -> Unit
) {
    var showConfirmDialog by remember { mutableStateOf(false) }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(
            modifier = Modifier.weight(1f),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = DangerRed,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.width(16.dp))
            Column {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = description,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        IconButton(onClick = { showConfirmDialog = true }) {
            Icon(
                imageVector = Icons.Default.ChevronRight,
                contentDescription = "Open confirmation"
            )
        }
    }

    if (showConfirmDialog) {
        AlertDialog(
            onDismissRequest = { showConfirmDialog = false },
            title = { Text("Confirm Action") },
            text = { Text("Are you sure you want to $title?") },
            confirmButton = {
                TextButton(
                    onClick = {
                        onClick()
                        showConfirmDialog = false
                    }
                ) {
                    Text("Confirm", color = DangerRed)
                }
            },
            dismissButton = {
                TextButton(onClick = { showConfirmDialog = false }) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
fun SettingsInfoItem(
    icon: ImageVector,
    title: String,
    value: String
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.width(16.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold
            )
        }
        Text(
            text = value,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
