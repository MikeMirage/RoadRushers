import Foundation
import JavaScriptCore

// CLI only: no WebView, browser, networking, store, account or ranking access.
// The parent Node process enforces wall-clock/process-group deadlines.
func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}

func boundedText(_ path: String) throws -> String {
    let url = URL(fileURLWithPath: path)
    let values = try url.resourceValues(forKeys: [.isRegularFileKey, .fileSizeKey])
    guard values.isRegularFile == true, (values.fileSize ?? Int.max) <= 32 * 1024 * 1024 else {
        throw NSError(domain: "ReplayEngineProbe", code: 1, userInfo: [NSLocalizedDescriptionKey: "Input must be a regular file of at most 32 MiB"])
    }
    return try String(contentsOf: url, encoding: .utf8)
}

guard CommandLine.arguments.count == 4 else { fail("Usage: ReplayEngineProbe bundle.js request.json output.json") }
do {
    let bundle = try boundedText(CommandLine.arguments[1])
    let request = try boundedText(CommandLine.arguments[2])
    guard let context = JSContext() else { fail("Unable to create JavaScriptCore JSContext") }
    var exception: String? = nil
    context.exceptionHandler = { _, value in exception = value?.toString() ?? "Unknown JavaScript exception" }

    // JSContext has ECMAScript but no WHATWG TextEncoder. This bridge only supplies
    // UTF-8 bytes for the protocol's payload-size guard; it never changes physics.
    let encode: @convention(block) (String) -> NSArray = { value in value.utf8.map { NSNumber(value: $0) } as NSArray }
    context.setObject(encode, forKeyedSubscript: "__rrNativeUtf8" as NSString)
    context.evaluateScript("globalThis.TextEncoder = class TextEncoder { encode(value = '') { return new Uint8Array(__rrNativeUtf8(String(value))); } };")
    if let error = exception { fail("UTF-8 adapter: \(error)") }
    let framework = Bundle(for: JSContext.self)
    #if arch(arm64)
    let architecture = "arm64"
    #elseif arch(x86_64)
    let architecture = "x86_64"
    #else
    let architecture = "other"
    #endif
    let host: [String: Any] = [
        "engine": "JavaScriptCore", "embedding": "macOS JSContext (not WKWebView)",
        "frameworkPath": framework.bundlePath,
        "frameworkVersion": framework.infoDictionary?["CFBundleVersion"] as? String ?? "unavailable",
        "frameworkShortVersion": framework.infoDictionary?["CFBundleShortVersionString"] as? String ?? "unavailable",
        "os": ProcessInfo.processInfo.operatingSystemVersionString,
        "architecture": architecture, "textEncoder": "Foundation UTF-8 bridge",
    ]
    context.setObject(host, forKeyedSubscript: "__replayEngineHost" as NSString)
    context.evaluateScript(bundle, withSourceURL: URL(fileURLWithPath: CommandLine.arguments[1]))
    if let error = exception { fail("Bundle evaluation: \(error)") }
    guard let probe = context.objectForKeyedSubscript("ReplayEngineProbe"), !probe.isUndefined,
          let result = probe.invokeMethod("run", withArguments: [request]) else { fail("Missing engine probe export") }
    if let error = exception { fail("Probe execution: \(error)") }
    guard let output = result.toString(), output.utf8.count <= 32 * 1024 * 1024 else { fail("Missing or oversized result") }
    try output.write(to: URL(fileURLWithPath: CommandLine.arguments[3]), atomically: true, encoding: .utf8)
} catch { fail("ReplayEngineProbe: \(error.localizedDescription)") }
