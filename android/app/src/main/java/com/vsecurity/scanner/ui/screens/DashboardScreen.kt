package com.vsecurity.scanner.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavController
import com.vsecurity.scanner.data.model.RiskLevel
import com.vsecurity.scanner.ui.theme.*
import com.vsecurity.scanner.ui.components.AnimatedCounter
import com.vsecurity.scanner.ui.components.AnimatedScoreRing
import com.vsecurity.scanner.ui.components.BrandHeader
import com.vsecurity.scanner.ui.components.EntranceItem
import com.vsecurity.scanner.ui.viewmodel.DashboardViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    navController: NavController,
    viewModel: DashboardViewModel = hiltViewModel()
) {
    val uiState by viewModel.uiState.collectAsState()

    // The ViewModel loads once at creation; without this the dashboard
    // kept showing pre-scan numbers (0 apps / score 100) after returning
    // from the Scanner. Refresh honestly on every resume.
    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) {
                viewModel.refresh()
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
                    title = "V-Scanner",
                    subtitle = "Security overview · local only"
                ) {
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = if (uiState.guardianActive) {
                            SecurityGreen.copy(alpha = 0.18f)
                        } else {
                            MaterialTheme.colorScheme.surfaceVariant
                        },
                        onClick = { navController.navigate("guardian") }
                    ) {
                        Text(
                            text = if (uiState.guardianActive) "Guardian on" else "Guardian off",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = if (uiState.guardianActive) {
                                SecurityGreen
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            },
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        )
                    }
                }
            }
        }

        // Overall Security Score
        item {
            EntranceItem(1) {
                SecurityScoreCard(
                    score = uiState.overallScore,
                    riskLevel = uiState.overallRiskLevel
                )
            }
        }

        // Quick Stats
        item {
            EntranceItem(2) {
                Text(
                    text = "Quick Stats",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        item {
            EntranceItem(3) {
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    StatCard(
                        title = "Apps Scanned",
                        value = uiState.totalAppsScanned.toString(),
                        animatedValue = uiState.totalAppsScanned,
                        icon = Icons.Default.Apps,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
                item {
                    StatCard(
                        title = "High Risk",
                        value = uiState.highRiskApps.toString(),
                        animatedValue = uiState.highRiskApps,
                        icon = Icons.Default.Warning,
                        color = DangerRed
                    )
                }
                item {
                    StatCard(
                        title = "Alerts Today",
                        value = uiState.alertsToday.toString(),
                        animatedValue = uiState.alertsToday,
                        icon = Icons.Default.Notifications,
                        color = WarningOrange
                    )
                }
                item {
                    StatCard(
                        title = "Guardian",
                        value = if (uiState.guardianActive) "Active" else "Off",
                        icon = Icons.Default.Shield,
                        color = if (uiState.guardianActive) SecurityGreen else Color.Gray
                    )
                }
            }
            }
        }

        // Recent Alerts Section
        if (uiState.recentAlerts.isNotEmpty()) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Recent Alerts",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    TextButton(onClick = { navController.navigate("alerts") }) {
                        Text("See All")
                    }
                }
            }

            itemsIndexed(uiState.recentAlerts.take(3)) { index, alert ->
                EntranceItem(4 + index) {
                    AlertListItem(
                        appName = alert.appName,
                        message = alert.message,
                        time = formatTime(alert.timestamp)
                    )
                }
            }
        }

        // High Risk Apps Section
        if (uiState.topRiskyApps.isNotEmpty()) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "High Risk Apps",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    TextButton(onClick = { navController.navigate("scanner") }) {
                        Text("View All")
                    }
                }
            }

            itemsIndexed(uiState.topRiskyApps.take(5)) { index, app ->
                EntranceItem(5 + index) {
                    RiskyAppCard(
                        appName = app.appName,
                        packageName = app.packageName,
                        riskLevel = app.riskLevel,
                        riskScore = app.riskScore,
                        dangerousPermCount = app.dangerousPermissions.size
                    )
                }
            }
        }

        // Sensor Usage Summary
        item {
            EntranceItem(8) {
                Text(
                    text = "Today's Sensor Usage",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        item {
            EntranceItem(9) {
                SensorUsageCard(
                    cameraAccesses = uiState.todayCameraAccesses,
                    microphoneAccesses = uiState.todayMicAccesses,
                    locationAccesses = uiState.todayLocationAccesses,
                    backgroundAccesses = uiState.todayBackgroundAccesses
                )
            }
        }

        // Quick Actions
        item {
            EntranceItem(10) {
                Text(
                    text = "Quick Actions",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        item {
            EntranceItem(11) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                QuickActionButton(
                    modifier = Modifier.weight(1f),
                    icon = Icons.Default.Security,
                    label = "Scan Now",
                    onClick = { navController.navigate("scanner") }
                )
                QuickActionButton(
                    modifier = Modifier.weight(1f),
                    icon = Icons.Default.Shield,
                    label = "Guardian",
                    onClick = { navController.navigate("guardian") }
                )
            }
            }
        }

        // Bottom spacing
        item { Spacer(modifier = Modifier.height(16.dp)) }
    }
}

@Composable
fun SecurityScoreCard(
    score: Int,
    riskLevel: RiskLevel
) {
    val (backgroundColor, textColor, statusText) = when (riskLevel) {
        RiskLevel.CRITICAL -> Triple(Color(0xFF3D0000), DangerRed, "Critical Risk")
        RiskLevel.HIGH -> Triple(Color(0xFF3D2200), WarningOrange, "High Risk")
        RiskLevel.MEDIUM -> Triple(Color(0xFF3A2A12), WarningOrange, "Moderate Risk")
        RiskLevel.LOW -> Triple(Color(0xFF1E3324), SecurityGreen, "Low Risk")
        RiskLevel.INFO -> Triple(Color(0xFF1E3324), SecurityGreen, "Secure")
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = backgroundColor),
        shape = RoundedCornerShape(28.dp),
        border = BorderStroke(1.dp, textColor.copy(alpha = 0.35f))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Security Score",
                    style = MaterialTheme.typography.titleMedium,
                    color = Color.White.copy(alpha = 0.7f)
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = statusText,
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                    color = textColor
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Based on your last scan · 100 is the ceiling",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color.White.copy(alpha = 0.55f)
                )
            }

            AnimatedScoreRing(score = score, color = textColor, size = 104.dp) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    AnimatedCounter(
                        value = score,
                        style = MaterialTheme.typography.headlineMedium,
                        color = textColor
                    )
                    Text(
                        text = "/ 100",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color.White.copy(alpha = 0.6f)
                    )
                }
            }
        }
    }
}

@Composable
fun StatCard(
    title: String,
    value: String,
    icon: ImageVector,
    color: Color,
    animatedValue: Int? = null
) {
    Card(
        modifier = Modifier.width(140.dp),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant
        )
    ) {
        Column(
            modifier = Modifier.padding(16.dp)
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = color,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.height(12.dp))
            if (animatedValue != null) {
                AnimatedCounter(
                    value = animatedValue,
                    style = MaterialTheme.typography.headlineSmall
                )
            } else {
                Text(
                    text = value,
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold
                )
            }
            Text(
                text = title,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
fun AlertListItem(
    appName: String,
    message: String,
    time: String
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Default.Warning,
                contentDescription = null,
                tint = WarningOrange,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = appName,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = message,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Text(
                text = time,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
fun RiskyAppCard(
    appName: String,
    packageName: String,
    riskLevel: RiskLevel,
    riskScore: Int,
    dangerousPermCount: Int
) {
    val riskColor = when (riskLevel) {
        RiskLevel.CRITICAL -> DangerRed
        RiskLevel.HIGH -> WarningOrange
        RiskLevel.MEDIUM -> Color(0xFFFFEB3B)
        else -> SecurityGreen
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant
        )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(riskColor.copy(alpha = 0.2f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Default.Warning,
                    contentDescription = null,
                    tint = riskColor,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = appName,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = "$dangerousPermCount dangerous permissions",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(
                    text = riskLevel.name,
                    style = MaterialTheme.typography.labelMedium,
                    color = riskColor,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "Score: $riskScore",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
fun SensorUsageCard(
    cameraAccesses: Int,
    microphoneAccesses: Int,
    locationAccesses: Int,
    backgroundAccesses: Int
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant
        )
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            val maxCount = maxOf(
                cameraAccesses, microphoneAccesses, locationAccesses,
                backgroundAccesses, 1
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly
            ) {
                SensorStat(Icons.Default.CameraAlt, "Camera", cameraAccesses, maxCount)
                SensorStat(Icons.Default.Mic, "Mic", microphoneAccesses, maxCount)
                SensorStat(Icons.Default.LocationOn, "Location", locationAccesses, maxCount)
                SensorStat(Icons.Default.VisibilityOff, "Background", backgroundAccesses, maxCount)
            }
        }
    }
}

@Composable
fun SensorStat(icon: ImageVector, label: String, count: Int, maxCount: Int = 1) {
    val barFraction by animateFloatAsState(
        targetValue = if (maxCount > 0) count.toFloat() / maxCount else 0f,
        animationSpec = tween(800),
        label = "sensorBar"
    )
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (count > 0) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.size(24.dp)
        )
        Spacer(modifier = Modifier.height(4.dp))
        AnimatedCounter(value = count, style = MaterialTheme.typography.titleMedium)
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(modifier = Modifier.height(6.dp))
        Box(
            modifier = Modifier
                .width(56.dp)
                .height(6.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.6f))
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(barFraction)
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp))
                    .background(
                        if (count > 0) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.onSurfaceVariant
                    )
            )
        }
    }
}

@Composable
fun QuickActionButton(
    modifier: Modifier = Modifier,
    icon: ImageVector,
    label: String,
    onClick: () -> Unit
) {
    val interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.96f else 1f,
        animationSpec = tween(160),
        label = "quickActionScale"
    )
    Button(
        onClick = onClick,
        interactionSource = interactionSource,
        modifier = modifier
            .height(60.dp)
            .graphicsLayer { scaleX = scale; scaleY = scale },
        shape = RoundedCornerShape(20.dp)
    ) {
        Icon(icon, contentDescription = null)
        Spacer(modifier = Modifier.width(8.dp))
        Text(label)
    }
}

private fun formatTime(timestamp: Long): String {
    val diff = System.currentTimeMillis() - timestamp
    return when {
        diff < 60_000 -> "Just now"
        diff < 3600_000 -> "${diff / 60_000}m ago"
        diff < 86400_000 -> "${diff / 3600_000}h ago"
        else -> "${diff / 86400_000}d ago"
    }
}
