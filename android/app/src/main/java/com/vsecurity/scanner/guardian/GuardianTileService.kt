package com.vsecurity.scanner.guardian

import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.vsecurity.scanner.data.preferences.PreferencesManager
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Quick Settings tile for the Privacy Guardian: one-tap enable/disable
 * from the system shade, mirroring the in-app Guardian toggle exactly
 * (same preference + foreground service lifecycle).
 */
@AndroidEntryPoint
class GuardianTileService : TileService() {

    @Inject
    lateinit var preferencesManager: PreferencesManager

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onStartListening() {
        super.onStartListening()
        scope.launch {
            updateTile(preferencesManager.guardianEnabled.first())
        }
    }

    override fun onClick() {
        super.onClick()
        scope.launch {
            val next = !preferencesManager.guardianEnabled.first()
            preferencesManager.setGuardianEnabled(next)
            if (next) {
                val intent = Intent(applicationContext, PrivacyGuardianService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    applicationContext.startForegroundService(intent)
                } else {
                    applicationContext.startService(intent)
                }
            } else {
                applicationContext.stopService(
                    Intent(applicationContext, PrivacyGuardianService::class.java)
                )
            }
            updateTile(next)
        }
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    private fun updateTile(active: Boolean) {
        val tile = qsTile ?: return
        tile.label = "Guardian"
        tile.state = if (active) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.contentDescription = if (active) {
            "Guardian active — tap to disable"
        } else {
            "Guardian off — tap to enable"
        }
        tile.updateTile()
    }
}
