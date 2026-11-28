"""Embed the game's first-party resources into its two offline HTML documents."""
import base64
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

game = Path(__file__).resolve().parents[1] / "game"
output = Path(sys.argv[1])
output.mkdir(parents=True, exist_ok=True)


def data_url(mime, contents):
    return "data:" + mime + ";base64," + base64.b64encode(contents).decode("ascii")


def script(match):
    name = urlsplit(match[2]).path
    if Path(name).name != name:
        raise ValueError("Unexpected script URL: " + name)
    return '<script' + match[1] + 'src="' + data_url("text/javascript", (game / name).read_bytes()) + '"'


for name in ("undercover", "undercover-local"):
    page = (game / (name + ".html")).read_text()
    page = re.sub(r'<script([^>]*?)src="([^"]+)"', script, page)
    page = page.replace('href="/gameicon.png"', 'href="data:,"')
    if name == "undercover":
        css = (game / "undercover.css").read_text().replace(
            "undercover-portraits.png", data_url("image/png", (game / "undercover-portraits.png").read_bytes())
        )
        page, count = re.subn(r'<link rel="stylesheet" href="undercover\.css[^"]*"\s*/?>', lambda _: "<style>" + css + "</style>", page)
        if count != 1:
            raise ValueError("Could not bundle the game stylesheet")
        native_menu = '<button type="button" id="nativeMenu" class="brand nav-action"><span class="brand-icon" aria-hidden="true">•••</span><span data-zh="游戏菜单">Game menu</span></button>'
        page, count = re.subn(r'<a class="brand".*?</a\s*>', native_menu, page, flags=re.DOTALL)
        if count != 1:
            raise ValueError("Could not place the native menu")
        offline = '<p class="hint"><a class="text-btn" href="undercover-local.html" data-zh="线下面对面玩">Play offline in person</a></p>'
        page = page.replace("</form>", "</form>" + offline, 1)
    (output / (name + ".html")).write_text(page)
