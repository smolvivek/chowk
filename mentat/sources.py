"""Turns a file or a web address into plain text for the brief reader.

Reads .txt, .md, .pdf (text only, not scans), .docx, and web pages. Nothing is run or
rendered: only text is pulled out. A web address must be public: addresses that point at this
computer or a private network are refused, and so is every redirect that lands on one.
"""
import html
import io
import ipaddress
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from html.parser import HTMLParser

MAX_UPLOAD = 12 * 1024 * 1024          # bytes
MAX_PAGE = 3 * 1024 * 1024             # bytes downloaded from a web address
MAX_TEXT = 400_000                     # characters kept
MAX_PDF_PAGES = 300
MAX_UNZIPPED = 30 * 1024 * 1024
TEXT_TYPES = (".txt", ".md", ".markdown", ".csv")
CHUNK = 6000                           # a long document is read in pieces of about this size
MAX_CHUNKS = 12                        # at most this many pieces, in order, from the start
READ_PARALLEL = 4


class SourceError(ValueError):
    """Something the user can fix, said in plain words."""


def _tidy(text):
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", "")
    text = re.sub(r"[ \t ]+", " ", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def _done(text, **extra):
    text = _tidy(text)
    if not text:
        raise SourceError("No readable text was found in that. If it is a scan or a set of "
                          "images, paste the text instead.")
    return {"text": text[:MAX_TEXT], "chars": len(text[:MAX_TEXT]), "cut": len(text) > MAX_TEXT, **extra}


def _pdf(raw):
    from pypdf import PdfReader
    from pypdf.errors import PyPdfError
    try:
        reader = PdfReader(io.BytesIO(raw))
        if reader.is_encrypted:
            raise SourceError("That PDF is password protected. Remove the password and try again.")
        pages = reader.pages[:MAX_PDF_PAGES]
        text = "\n\n".join((page.extract_text() or "") for page in pages)
    except SourceError:
        raise
    except (PyPdfError, ValueError, KeyError, OSError, RecursionError) as err:
        raise SourceError(f"That PDF could not be read ({type(err).__name__}).") from err
    return _done(text, pages=len(pages), pages_total=len(reader.pages))


def _docx(raw):
    try:
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            info = z.getinfo("word/document.xml")
            if info.file_size > MAX_UNZIPPED:
                raise SourceError("That Word file is too large to read.")
            xml = z.read(info).decode("utf-8", "replace")
    except (zipfile.BadZipFile, KeyError) as err:
        raise SourceError("That does not look like a Word (.docx) file.") from err
    paragraphs = []
    for block in re.split(r"</w:p>", xml):
        block = re.sub(r"<w:tab\s*/>", "\t", block)
        block = re.sub(r"<w:br\s*/>", "\n", block)
        parts = re.findall(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>|(\t|\n)", block, flags=re.S)
        line = "".join(html.unescape(a) or b for a, b in parts)
        paragraphs.append(line)
    return _done("\n".join(paragraphs))


class _Visible(HTMLParser):
    SKIP = {"script", "style", "noscript", "template", "svg", "head", "iframe"}
    BREAK = {"p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section", "article"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        elif tag in self.BREAK:
            self.out.append("\n")

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.skip:
            self.skip -= 1
        elif tag in self.BREAK:
            self.out.append("\n")

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def _page(raw, charset):
    parser = _Visible()
    parser.feed(raw.decode(charset or "utf-8", "replace"))
    parser.close()
    return _done("".join(parser.out))


def _decode(raw):
    for charset in ("utf-8-sig", "utf-16"):
        try:
            return raw.decode(charset)
        except UnicodeError:
            pass
    return raw.decode("latin-1")


def from_file(name, raw):
    """Text from an uploaded file, chosen by its name."""
    name = str(name or "").lower()
    if not raw:
        raise SourceError("That file is empty.")
    if len(raw) > MAX_UPLOAD:
        raise SourceError(f"That file is over {MAX_UPLOAD // 1024 // 1024} MB. Paste the key pages instead.")
    if name.endswith(".pdf") or raw[:5] == b"%PDF-":
        return _pdf(raw)
    if name.endswith(".docx") or raw[:2] == b"PK":
        return _docx(raw)
    if name.endswith((".doc", ".pages", ".key", ".pptx", ".xlsx")):
        raise SourceError("That format is not read. Save it as .docx, .pdf or .txt, or paste the text.")
    if name.endswith(TEXT_TYPES) or not name:
        return _done(_decode(raw))
    raise SourceError("Only .txt, .md, .pdf and .docx files are read.")


# --------------------------------------------------------------- web addresses
def is_public(host):
    """True only when every address the name points at is a public one."""
    try:
        found = {item[4][0] for item in socket.getaddrinfo(host, None)}
    except OSError:
        return False
    if not found:
        return False
    for text in found:
        ip = ipaddress.ip_address(text.split("%")[0])
        if not ip.is_global or ip.is_multicast:
            return False
    return True


class _Hop(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None            # every hop is checked and followed by hand


def _check(url):
    parts = urllib.parse.urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise SourceError("Give a web address that starts with http:// or https://")
    if parts.username or parts.password:
        raise SourceError("Leave sign-in details out of the address.")
    if not is_public(parts.hostname):
        raise SourceError("That address is not public, so it was not fetched.")
    return parts


def from_url(url, opener=None):
    """Text from a public web page, text file or PDF."""
    url = str(url or "").strip()
    if len(url) > 2000:
        raise SourceError("That address is too long.")
    opener = opener or urllib.request.build_opener(_Hop)
    for _ in range(4):
        _check(url)
        req = urllib.request.Request(url, headers={"User-Agent": "mentat (educational rehearsal tool)",
                                                   "Accept": "text/html,text/plain,application/pdf"})
        try:
            res = opener.open(req, timeout=15)
        except urllib.error.HTTPError as err:
            if err.code in (301, 302, 303, 307, 308) and err.headers.get("Location"):
                url = urllib.parse.urljoin(url, err.headers["Location"])
                continue
            raise SourceError(f"The site answered {err.code}, so nothing was read.") from err
        except (urllib.error.URLError, OSError, ValueError) as err:
            raise SourceError("That address could not be reached.") from err
        with res:
            kind = res.headers.get_content_type()
            charset = res.headers.get_content_charset()
            raw = res.read(MAX_PAGE + 1)
        if len(raw) > MAX_PAGE:
            raise SourceError("That page is too large to read.")
        if kind == "application/pdf":
            return {**_pdf(raw), "url": url}
        if kind in ("text/html", "application/xhtml+xml"):
            return {**_page(raw, charset), "url": url}
        if kind.startswith("text/"):
            return {**_done(raw.decode(charset or "utf-8", "replace")), "url": url}
        raise SourceError(f"That address gives {kind}, which is not read.")
    raise SourceError("That address redirected too many times.")


def chunks(text, size=CHUNK, limit=MAX_CHUNKS):
    """Pieces of about `size` characters, cut between paragraphs where possible, from the start."""
    out, current = [], ""
    for para in re.split(r"\n\s*\n", text):
        para = para.strip()
        while len(para) > size:                       # one enormous paragraph
            cut = para.rfind(". ", 0, size) + 1 or size
            if current:
                out.append(current)
                current = ""
            out.append(para[:cut].strip())
            para = para[cut:].strip()
        if current and len(current) + len(para) + 2 > size:
            out.append(current)
            current = ""
        current = f"{current}\n\n{para}" if current else para
    if current:
        out.append(current)
    return [c for c in out if c][:limit]
