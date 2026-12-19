import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Replay diagnostic", sessionRole: session.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = ProbeViewController()
        window.makeKeyAndVisible()
        self.window = window
    }
}

final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: ProbeViewController?
    init(_ target: ProbeViewController) { self.target = target }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.receive(message)
    }
}

final class ProbeViewController: UIViewController, WKNavigationDelegate {
    private var webView: WKWebView!
    private let statusLabel = UILabel()
    private var nonce = ""
    private var output: URL?
    private var resourceRoot: URL?
    private var received = Set<String>()
    private var completed = false
    private var startedAt = Date()
    private var watchdog: Timer?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(white: 0.08, alpha: 1)
        statusLabel.textColor = .white
        statusLabel.numberOfLines = 0
        statusLabel.font = .monospacedSystemFont(ofSize: 15, weight: .medium)
        statusLabel.text = "PRL · WKWebView replay diagnostic\nPreparing local synthetic checks…"
        statusLabel.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(statusLabel)
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(WeakMessageHandler(self), name: "replayProbe")
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = view.backgroundColor
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        NSLayoutConstraint.activate([
            statusLabel.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 16),
            statusLabel.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 16),
            statusLabel.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -16),
            webView.topAnchor.constraint(equalTo: statusLabel.bottomAnchor, constant: 16),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
        ])
        do {
            guard let root = Bundle.main.resourceURL,
                  let configURL = Bundle.main.url(forResource: "run-config", withExtension: "json"),
                  let config = try JSONSerialization.jsonObject(with: Data(contentsOf: configURL)) as? [String: Any],
                  let value = config["nonce"] as? String,
                  value.range(of: "^[a-f0-9-]{36}$", options: .regularExpression) != nil else { throw ProbeError.invalidConfiguration }
            let arguments = ProcessInfo.processInfo.arguments
            guard let flag = arguments.firstIndex(of: "--run-nonce"), arguments.indices.contains(flag + 1), arguments[flag + 1] == value else {
                throw ProbeError.invalidConfiguration
            }
            nonce = value
            let directory = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
                .appendingPathComponent("replay-probe-" + nonce, isDirectory: true)
            guard !FileManager.default.fileExists(atPath: directory.path) else { throw ProbeError.existingRun }
            try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
            output = directory; resourceRoot = root
            try writeStatus("running", detail: "Loading local WKWebView resources")
            watchdog = Timer.scheduledTimer(withTimeInterval: 90, repeats: false) { [weak self] _ in self?.fail("Native watchdog exceeded 90 seconds") }
            webView.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        } catch { fail("Preparation failed: \(error)") }
    }

    enum ProbeError: Error { case invalidConfiguration, existingRun, invalidMessage, oversizedMessage }

    private func writeStatus(_ status: String, detail: String) throws {
        guard let output = output else { return }
        #if targetEnvironment(simulator)
        let isSimulator = true
        #else
        let isSimulator = false
        #endif
        let data: [String: Any] = ["version": 1, "nonce": nonce, "status": status, "detail": detail,
            "received": received.sorted(), "bundleId": Bundle.main.bundleIdentifier ?? "unknown",
            "processId": ProcessInfo.processInfo.processIdentifier, "systemVersion": UIDevice.current.systemVersion,
            "model": UIDevice.current.model, "isSimulator": isSimulator,
            "webKitVersion": Bundle(identifier: "com.apple.WebKit")?.infoDictionary?["CFBundleVersion"] as? String ?? "unavailable",
            "elapsedSeconds": Date().timeIntervalSince(startedAt)]
        try JSONSerialization.data(withJSONObject: data, options: [.prettyPrinted, .sortedKeys])
            .write(to: output.appendingPathComponent("status.json"), options: .atomic)
    }

    private func fail(_ message: String) {
        guard !completed else { return }
        completed = true; watchdog?.invalidate()
        statusLabel.text = "WKWebView diagnostic · FAILED\n" + String(message.prefix(512))
        try? writeStatus("error", detail: String(message.prefix(512)))
        webView?.stopLoading()
    }

    func receive(_ message: WKScriptMessage) {
        guard !completed else { return }
        do {
            guard message.name == "replayProbe", message.frameInfo.isMainFrame,
                  let body = message.body as? [String: Any], Set(body.keys) == Set(["nonce", "kind", "payload"]), body["nonce"] as? String == nonce,
                  let kind = body["kind"] as? String, let payload = body["payload"] as? String else { throw ProbeError.invalidMessage }
            if kind == "error" { fail("JavaScript: " + String(payload.prefix(512))); return }
            let files = ["generated": "wk-generated.json", "verified": "v8-to-wk.json"]
            guard let filename = files[kind], !received.contains(kind), let output = output else { throw ProbeError.invalidMessage }
            let bytes = Data(payload.utf8)
            guard bytes.count <= 32 * 1024 * 1024 else { throw ProbeError.oversizedMessage }
            guard let result = try JSONSerialization.jsonObject(with: bytes) as? [String: Any],
                  result["version"] as? Int == 1,
                  result["source"] as? String == "synthetic-engine-diagnostic-not-for-ranking" else { throw ProbeError.invalidMessage }
            try bytes.write(to: output.appendingPathComponent(filename), options: .atomic)
            received.insert(kind)
            if received.count == 2 {
                watchdog?.invalidate()
                statusLabel.text = "WKWebView diagnostic · EXPORTED\nSix synthetic tracks generated + six V8 replays checked.\nNode comparison still determines the result."
                try writeStatus("completed", detail: "Both JSON payloads exported; external comparison required")
                completed = true
            } else {
                statusLabel.text = "WKWebView diagnostic · RUNNING\nSynthetic captures exported; checking V8 inputs…"
                try writeStatus("running", detail: "One payload exported")
            }
        } catch { fail("Message rejected: \(error)") }
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, url.isFileURL, let root = resourceRoot,
              url.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/") else {
            decisionHandler(.cancel); fail("Non-local navigation blocked"); return
        }
        decisionHandler(.allow)
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { fail("Navigation: \(error.localizedDescription)") }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { fail("Loading: \(error.localizedDescription)") }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { fail("WebKit content process terminated") }
}
