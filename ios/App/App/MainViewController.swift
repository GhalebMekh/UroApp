import Capacitor

/// The app's web view controller (Main.storyboard): registers UroApp's own plugin.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(UroNativePlugin())
        // Capacitor turns the iOS rubber-band bounce off; the owner wants lists to
        // spring back at the ends like Apple's own apps (2026-12-12). Vertical only,
        // so a sideways swipe never drags the page.
        webView?.scrollView.bounces = true
        webView?.scrollView.alwaysBounceVertical = true
        webView?.scrollView.alwaysBounceHorizontal = false
    }
}
