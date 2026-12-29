import SwiftUI
import UIKit
import WebKit

@main
struct ThunderBucketApp: App {
    @State private var showSafariHelp = false

    var body: some Scene {
        WindowGroup {
            VStack(spacing: 0) {
                CabinetView()
                Button("Use in Safari") {
                    showSafariHelp = true
                }
                .font(.system(size: 13, weight: .semibold, design: .monospaced))
                .foregroundStyle(Color(red: 0.98, green: 0.96, blue: 0.90))
                .padding(.horizontal, 18)
                .frame(minHeight: 44)
            }
            .background(Color(red: 0.06, green: 0.09, blue: 0.13).ignoresSafeArea())
            .alert("Use ThunderBucket in Safari", isPresented: $showSafariHelp) {
                Button("Done", role: .cancel) {}
            } message: {
                Text("In Safari, open the page menu and choose Manage Extensions. Turn on ThunderBucket Arcade, then choose Show launcher from its page menu. Tap the lightning bucket to open the arcade.")
            }
        }
    }
}

struct CabinetView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        let controller = configuration.userContentController
        for name in ["haptic", "cabinetSave", "cabinetExport"] {
            controller.add(context.coordinator, name: name)
        }
        if let data = try? JSONEncoder().encode(context.coordinator.savedValues()),
           let json = String(data: data, encoding: .utf8) {
            controller.addUserScript(WKUserScript(
                source: "globalThis.ThunderBucketNativeSave = \(json);",
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            ))
        }

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.isOpaque = false
        webView.backgroundColor = .clear
        webView.scrollView.backgroundColor = .clear
        webView.scrollView.isScrollEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        context.coordinator.webView = webView
        NotificationCenter.default.addObserver(
            context.coordinator,
            selector: #selector(Coordinator.park),
            name: UIApplication.didEnterBackgroundNotification,
            object: nil
        )

        if let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "cabinet") {
            webView.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        } else {
            webView.loadHTMLString("<p>The cabinet resources are missing.</p>", baseURL: nil)
        }
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}

    static func dismantleUIView(_ webView: WKWebView, coordinator: Coordinator) {
        coordinator.park()
        NotificationCenter.default.removeObserver(coordinator)
        for name in ["haptic", "cabinetSave", "cabinetExport"] {
            webView.configuration.userContentController.removeScriptMessageHandler(forName: name)
        }
    }

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        weak var webView: WKWebView?
        private let saveKeys = ["thunderbucket.arcade.v1", "thunderbucket.arcade.quarantine"]
        private let backupNames = ["thunderbucket-arcade-backup.json", "thunderbucket-quarantine.json"]

        func savedValues() -> [String: String] {
            var values: [String: String] = [:]
            for key in saveKeys {
                values[key] = UserDefaults.standard.string(forKey: key)
            }
            return values
        }

        @objc func park() {
            webView?.evaluateJavaScript("window.dispatchEvent(new Event('thunderbucket:park'))")
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let url = action.request.url
            let cabinet = Bundle.main.resourceURL?.appendingPathComponent("cabinet", isDirectory: true)
            let directory = cabinet?.standardizedFileURL.path
            let requestedDirectory = url?.deletingLastPathComponent().standardizedFileURL.path
            let isCabinet = url?.isFileURL == true && directory == requestedDirectory
            decisionHandler(isCabinet || url?.absoluteString == "about:blank" ? .allow : .cancel)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
                  let payload = message.body as? [String: Any] else { return }
            switch message.name {
            case "haptic":
                if let pattern = payload["pattern"] as? String { playHaptic(pattern) }
            case "cabinetSave":
                guard let key = payload["key"] as? String, saveKeys.contains(key),
                      let value = payload["value"] as? String else { return }
                UserDefaults.standard.set(value, forKey: key)
            case "cabinetExport":
                guard let filename = payload["filename"] as? String, backupNames.contains(filename),
                      let text = payload["text"] as? String else { return }
                shareBackup(text, filename: filename)
            default:
                break
            }
        }

        private func playHaptic(_ pattern: String) {
            switch pattern {
            case "selection": UISelectionFeedbackGenerator().selectionChanged()
            case "confirm": UIImpactFeedbackGenerator(style: .light).impactOccurred()
            case "coin": UIImpactFeedbackGenerator(style: .rigid).impactOccurred()
            case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "achievement": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "record": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            default: break
            }
        }

        private func shareBackup(_ text: String, filename: String) {
            guard let webView, let root = webView.window?.rootViewController else { return }
            var presenter = root
            while let top = presenter.presentedViewController { presenter = top }
            let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            let file = folder.appendingPathComponent(filename)
            do {
                try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
                try text.write(to: file, atomically: true, encoding: .utf8)
            } catch {
                try? FileManager.default.removeItem(at: folder)
                let alert = UIAlertController(title: "Backup unavailable", message: error.localizedDescription, preferredStyle: .alert)
                alert.addAction(UIAlertAction(title: "OK", style: .default))
                presenter.present(alert, animated: true)
                return
            }
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = webView
            sheet.popoverPresentationController?.sourceRect = CGRect(
                x: webView.bounds.midX, y: webView.bounds.midY, width: 1, height: 1
            )
            sheet.completionWithItemsHandler = { _, _, _, _ in
                try? FileManager.default.removeItem(at: folder)
            }
            presenter.present(sheet, animated: true)
        }
    }
}
