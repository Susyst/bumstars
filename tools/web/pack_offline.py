"""Packs a web export into one .html file that also runs from a double-click, without a server.

python3 tools/web/pack_offline.py build/web build/Bumstars.html
Browsers refuse to fetch() files next to a local page, so the files travel inside it, compressed, and fetch() is redirected to them.
"""
import base64
import gzip
import re
import sys
from pathlib import Path

EMBEDDED = (".wasm", ".pck", ".worklet.js")
REDIRECT = """<script>
(() => {
	const fromBase64 = (text) => {
		if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
		const raw = atob(text), bytes = new Uint8Array(raw.length);
		for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
		return bytes;
	};
	const find = (url) => document.getElementById('file:' + String(url.url || url).split('/').pop().split('?')[0]);
	const unpack = (element) => {
		const bytes = fromBase64(element.textContent);
		element.remove();   // each file is read once, so its text can be freed
		return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')), { headers: { 'Content-Type': element.dataset.type } });
	};
	const realFetch = window.fetch.bind(window);
	window.fetch = (url, options) => { const file = find(url); return file ? Promise.resolve(unpack(file)) : realFetch(url, options); };
	if (window.AudioWorklet) {
		const realAdd = AudioWorklet.prototype.addModule;
		AudioWorklet.prototype.addModule = async function (url, options) {
			const file = find(url);
			return realAdd.call(this, file ? 'data:text/javascript;base64,' + btoa(await unpack(file).text()) : url, options);
		};
	}
})();
</script>
"""


def embed(path: Path) -> str:
    kind = "application/wasm" if path.suffix == ".wasm" else "application/octet-stream"
    data = base64.b64encode(gzip.compress(path.read_bytes(), 9)).decode()
    return f'<script type="text/plain" id="file:{path.name}" data-type="{kind}">{data}</script>\n'


def main():
    folder, output = Path(sys.argv[1]), Path(sys.argv[2])
    page = (folder / "index.html").read_text()
    files = "".join(embed(p) for p in sorted(folder.iterdir()) if p.name.endswith(EMBEDDED))
    engine = (folder / "index.js").read_text().replace("</script", "<\\/script")
    page = page.replace("<!--EMBEDDED_FILES-->", files + REDIRECT)
    page = re.sub(r'<script src="index\.js"></script>', lambda _: f"<script>{engine}</script>", page)
    page = re.sub(r'<link[^>]*rel="[^"]*icon"[^>]*>', "", page)
    output.write_text(page)
    print(f"{output}: {output.stat().st_size / 1e6:.1f} MB")


main()
