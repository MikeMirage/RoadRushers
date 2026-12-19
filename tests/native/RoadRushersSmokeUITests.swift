import XCTest

final class RoadRushersSmokeUITests: XCTestCase {
    private let bundleID = "dev.roadrushers.prototype"

    override func setUpWithError() throws {
        continueAfterFailure = false
        executionTimeAllowance = 120
    }

    @MainActor private func capture(_ app: XCUIApplication, _ name: String) {
        // Capture only the target app, never a global desktop/simulator screen.
        guard app.state == .runningForeground else { return }
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    @MainActor private func button(_ app: XCUIApplication, prefix: String, timeout: TimeInterval = 20) throws -> XCUIElement {
        let element = app.buttons.matching(NSPredicate(format: "label BEGINSWITH[c] %@", prefix)).firstMatch
        let predicate = NSPredicate(format: "exists == true AND hittable == true AND enabled == true")
        let ready = XCTNSPredicateExpectation(predicate: predicate, object: element)
        guard XCTWaiter.wait(for: [ready], timeout: timeout) == .completed else {
            capture(app, "failure-\(prefix)")
            if app.state == .runningForeground {
                let names = app.buttons.allElementsBoundByIndex.prefix(40).map { $0.label }
                let attachment = XCTAttachment(string: names.joined(separator: "\n"))
                attachment.name = "target-app-button-labels"
                attachment.lifetime = .keepAlways
                add(attachment)
            }
            XCTFail("Target app button not ready within \(Int(timeout)) s: \(prefix)")
            throw NSError(domain: "RoadRushersSmoke", code: 1)
        }
        return element
    }

    @MainActor func testTimeAttackStartPauseRestartExit() throws {
        // With no target-app product or dependency in this isolated project,
        // the public bundle-ID initializer launches the already installed app.
        let app = XCUIApplication(bundleIdentifier: bundleID)
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 15))
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 20), "Expected the game's WKWebView")

        let launch = try button(app, prefix: "Correr ahora")
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "Óvalo de bienvenida")).firstMatch.exists,
                      "Expected the initial school track in the time-attack hub")
        capture(app, "02-time-attack-hub")
        launch.tap()

        _ = try button(app, prefix: "Reiniciar intento de contrarreloj")
        let pause = try button(app, prefix: "Pausar")
        capture(app, "03-first-track-running")
        pause.tap()

        let restart = try button(app, prefix: "Reiniciar sesión")
        XCTAssertTrue(app.staticTexts["Pausa"].exists, "Expected the pause overlay")
        capture(app, "04-paused")
        restart.tap()

        _ = try button(app, prefix: "Reiniciar intento de contrarreloj")
        let pauseAfterRestart = try button(app, prefix: "Pausar")
        XCTAssertTrue(app.staticTexts["Pausa"].waitForNonExistence(timeout: 10), "Restart must close pause")
        capture(app, "05-restarted")
        pauseAfterRestart.tap()
        try button(app, prefix: "VOLVER A CARRERA").tap()

        _ = try button(app, prefix: "Correr ahora")
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] %@", "Óvalo de bienvenida")).firstMatch.exists)
        capture(app, "06-returned-to-tracks")

        let scope = XCTAttachment(string: "Automated UI navigation only: start, track entry, pause, restart, exit. No steering, completed lap, human driving, FPS, latency or physical-device performance is certified.")
        scope.name = "scope-of-observation"
        scope.lifetime = .keepAlways
        add(scope)
    }
}
