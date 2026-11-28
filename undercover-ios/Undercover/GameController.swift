import SafariServices
import UIKit
import WebKit

final class GameController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private static let origin = "https://lifegameproject.com"
    private static let online = "/game/undercover.html"
    private static let offline = "/game/undercover-local.html"
    private static let savedRoom = "undercover.lastRoom"
    private var startRoom: String?
    private var activeRoom: String?
    private var browser: WKWebView!
    private var requestedURL: URL?
    private var authorizedNavigation: URL?
    private var chinese = Locale.preferredLanguages.first?.hasPrefix("zh") == true

    init(invite: URL?) {
        startRoom = invite.flatMap(Self.invitedRoom) ?? UserDefaults.standard.string(forKey: Self.savedRoom)
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { fatalError("Use init(invite:)") }

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "GameBackground")
        let config = WKWebViewConfiguration()
        config.userContentController.addUserScript(WKUserScript(source: Self.controls, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(self, name: "gameMenu")
        browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.isOpaque = false
        browser.backgroundColor = view.backgroundColor
        browser.scrollView.backgroundColor = view.backgroundColor
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(browser)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            browser.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            browser.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            browser.topAnchor.constraint(equalTo: safe.topAnchor),
            browser.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
        ])
        show(Self.online, room: startRoom)
    }

    // Use the same trusted origin as browser players. WebKit never fetches these documents:
    // the app ships both game engines, styles, avatar art and the offline word library.
    private func show(_ path: String, room: String? = nil) {
        var destination = URLComponents(string: Self.origin + path)!
        if let room { destination.queryItems = [URLQueryItem(name: "room", value: room)] }
        guard let url = destination.url,
              let file = Bundle.main.url(forResource: url.deletingPathExtension().lastPathComponent, withExtension: "html"),
              let page = try? String(contentsOf: file, encoding: .utf8) else {
            assertionFailure("A required game resource is missing")
            return
        }
        activeRoom = nil
        requestedURL = url
        authorizedNavigation = url
        browser.loadSimulatedRequest(URLRequest(url: url), responseHTML: page)
    }

    private static func invitedRoom(_ url: URL) -> String? {
        let universal = url.scheme == "https" && url.host == "lifegameproject.com" && url.path == online
        let custom = url.scheme == "undercovergame" && url.host == "join"
        guard universal || custom, url.user == nil, url.password == nil, url.port == nil,
              let code = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "room" })?.value?.uppercased(),
              code.utf8.count == 7, code.allSatisfy({ "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".contains($0) }) else { return nil }
        return code
    }

    func openInvite(_ url: URL) {
        guard let code = Self.invitedRoom(url) else { return }
        guard isViewLoaded else { startRoom = code; return }
        let current = activeRoom
        if current == code { return }
        if current != nil || browser.url?.path == Self.offline {
            let prompt = UIAlertController(title: local("Open another room?", "打开其他房间？"),
                message: local("Your current game will close on this phone.", "此设备将关闭当前对局。"), preferredStyle: .alert)
            prompt.addAction(UIAlertAction(title: local("Stay here", "留在这里"), style: .cancel))
            prompt.addAction(UIAlertAction(title: local("Open invite", "打开邀请"), style: .default) { [weak self] _ in
                self?.show(Self.online, room: code)
            })
            // An invite can arrive while the native share sheet or a support page is open.
            if presentedViewController != nil {
                dismiss(animated: false) { [weak self] in self?.present(prompt, animated: true) }
            } else { present(prompt, animated: true) }
        } else { show(Self.online, room: code) }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url, action.targetFrame?.isMainFrame != false else {
            decisionHandler(.cancel)
            return
        }
        if url == authorizedNavigation {
            authorizedNavigation = nil
            decisionHandler(.allow)
            return
        }
        decisionHandler(.cancel)
        guard url.scheme == "https", url.host == "lifegameproject.com", url.port == nil,
              url.user == nil, url.password == nil else { return }
        switch url.path {
        case Self.offline: show(Self.offline)
        case Self.online: show(Self.online, room: Self.invitedRoom(url))
        case "/game/undercover-support.html", "/game/undercover-privacy.html":
            present(SFSafariViewController(url: url), animated: true)
        default: break
        }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let url = webView.url ?? requestedURL
        show(url?.path == Self.offline ? Self.offline : Self.online, room: activeRoom ?? url.flatMap(Self.invitedRoom))
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == "https", origin.host == "lifegameproject.com",
              let body = message.body as? [String: String] else { return }
        chinese = body["language"]?.hasPrefix("zh") == true
        switch body["action"] {
        case "room":
            if let url = body["url"].flatMap(URL.init(string:)), let code = Self.invitedRoom(url) {
                activeRoom = code
                UserDefaults.standard.set(code, forKey: Self.savedRoom)
            } else if body["url"] == "" {
                activeRoom = nil
                UserDefaults.standard.removeObject(forKey: Self.savedRoom)
            }
        case "share":
            guard let reported = body["url"].flatMap(URL.init(string:)),
                  let code = Self.invitedRoom(reported),
                  let url = URL(string: Self.origin + Self.online + "?room=" + code),
                  presentedViewController == nil else { return }
            let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            anchor(share)
            present(share, animated: true)
        case "menu": openMenu()
        default: break
        }
    }

    private func openMenu() {
        guard presentedViewController == nil else { return }
        let sheet = UIAlertController(title: local("Undercover, but Introverted", "卧底但社恐"), message: nil, preferredStyle: .actionSheet)
        for (title, path) in [(local("Help & support", "帮助与支持"), "/game/undercover-support.html"),
                             (local("Privacy policy", "隐私政策"), "/game/undercover-privacy.html")] {
            sheet.addAction(UIAlertAction(title: title, style: .default) { [weak self] _ in
                guard let url = URL(string: Self.origin + path) else { return }
                self?.present(SFSafariViewController(url: url), animated: true)
            })
        }
        sheet.addAction(UIAlertAction(title: local("Close", "关闭"), style: .cancel))
        anchor(sheet)
        present(sheet, animated: true)
    }

    private func local(_ english: String, _ translated: String) -> String { chinese ? translated : english }

    private func anchor(_ presented: UIViewController) {
        presented.popoverPresentationController?.sourceView = view
        presented.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.safeAreaInsets.top, width: 1, height: 1)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: local("OK", "好"), style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    private static let controls = """
        const roomScreen = document.getElementById('roomScreen');
        if (roomScreen) {
          // Only restore a seat after the relay has admitted the player.
          const rememberRoom = () => {
            const code = new URL(location.href).searchParams.get('room');
            if (roomScreen.hidden && code) return;
            window.webkit.messageHandlers.gameMenu.postMessage({
              action: 'room', url: roomScreen.hidden ? '' : location.href, language: document.documentElement.lang
            });
          };
          new MutationObserver(rememberRoom).observe(roomScreen, {attributes: true, attributeFilter: ['hidden']});
          if (!roomScreen.hidden) rememberRoom();
        }
        document.addEventListener('click', function(event) {
          const target = event.target.closest('#nativeMenu, #inviteBtn');
          if (!target) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          window.webkit.messageHandlers.gameMenu.postMessage({
            action: target.id === 'inviteBtn' ? 'share' : 'menu',
            language: document.documentElement.lang, url: location.href
          });
        }, true);
        """
}
