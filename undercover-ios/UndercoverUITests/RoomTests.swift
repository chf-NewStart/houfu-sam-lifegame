import XCTest

final class RoomTests: XCTestCase {
    @MainActor
    func testInviteLinkOpensJoinForm() {
        let app = XCUIApplication()
        app.open(URL(string: "undercovergame://join?room=ABCD234")!)
        let code = app.webViews.textFields["Room code or invite link"]
        XCTAssertTrue(code.waitForExistence(timeout: 10))
        XCTAssertEqual(code.value as? String, "ABCD234")
    }

    @MainActor
    func testOfflineGameAndLanguage() {
        let app = XCUIApplication()
        app.launch()
        let home = app.webViews
        XCTAssertTrue(home.buttons["Game menu"].waitForExistence(timeout: 10))
        home.buttons["Game menu"].tap()
        let menu = app.sheets.firstMatch
        XCTAssertTrue(menu.buttons["Help & support"].waitForExistence(timeout: 8))
        if menu.buttons["Close"].exists { menu.buttons["Close"].tap() }
        else { app.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.55)).tap() }
        home.buttons["中文"].tap()
        XCTAssertTrue(home.links["线下面对面玩"].exists)
        home.links["线下面对面玩"].tap()
        XCTAssertTrue(home.links["联机房间"].waitForExistence(timeout: 10))
        home.buttons["› 开始发词"].tap()
        let reveal = home.buttons.matching(NSPredicate(format: "label CONTAINS %@", "点击查看我的词语")).firstMatch
        XCTAssertTrue(reveal.waitForExistence(timeout: 5))
        reveal.tap()
        XCTAssertTrue(home.buttons.matching(NSPredicate(format: "label CONTAINS %@", "隐藏并传给下一位")).firstMatch.exists)
        home.links["联机房间"].tap()
        XCTAssertTrue(home.buttons["English"].waitForExistence(timeout: 8))
        home.buttons["English"].tap()
        XCTAssertTrue(home.buttons["Game menu"].waitForExistence(timeout: 10))
    }

    @MainActor
    func testOnlineRoomShareAndReconnect() {
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews
        if web.buttons["English"].exists { web.buttons["English"].tap() }
        if web.buttons["Join chat room"].exists { web.staticTexts["Create room"].firstMatch.tap() }
        let nickname = web.textFields["Your nickname"]
        XCTAssertTrue(nickname.waitForExistence(timeout: 10))
        nickname.tap()
        nickname.typeText("Jun\n")
        let invite = web.buttons["Invite friends"]
        if !invite.waitForExistence(timeout: 3) { web.buttons["Create chat room"].tap() }
        XCTAssertTrue(invite.waitForExistence(timeout: 20))
        let code = web.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Copy room code ")).firstMatch
        XCTAssertTrue(code.exists)
        let original = code.label
        invite.tap()
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 10))
        app.terminate()
        app.launch()
        XCTAssertTrue(web.buttons[original].waitForExistence(timeout: 20))
        web.buttons["Leave"].tap()
        web.buttons["Leave room"].tap()
        XCTAssertTrue(web.textFields["Your nickname"].waitForExistence(timeout: 12))
        XCTAssertFalse(invite.exists)
    }
}
