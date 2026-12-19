package dev.roadrushers.prototype;

import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Capacitor 8.6.3 does not install SplashScreen itself. Its post-launch
        // theme is AppTheme.NoActionBar, shared with PRLLaunchTheme.
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        getWindow().setBackgroundDrawableResource(R.color.prl_launch_background);
    }
}
