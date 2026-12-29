import Foundation

final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        // Cabinet assets and storage live in the Web Extension.
        context.completeRequest(returningItems: [], completionHandler: nil)
    }
}
