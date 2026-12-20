"""Build public HTML from readable content files; no external dependencies."""
from pathlib import Path
from sitemap import write_sitemap
import os
from urllib.parse import urlparse
from html import escape
source=Path('content'); output=Path('_site')
base=os.environ.get('SITE_BASE','https://braaapaganda.github.io/braaapaganda-site/').rstrip('/')+'/'
parsed=urlparse(base)
assert parsed.scheme in ('http','https') and not parsed.username and not parsed.password
assert (parsed.netloc, parsed.path) in (('braaapaganda.com','/'), ('braaapaganda.github.io','/braaapaganda-site/'))
assert not parsed.query and not parsed.fragment
base=parsed._replace(scheme='https').geturl()
moto_strip = Path('partials/moto-strip.html').read_text(encoding='utf-8')
asset_base = escape(base, quote=True)
moto_strip = moto_strip.replace('{{RIDE_IT_URL}}', asset_base + 'ride-it/')
moto_assets = (f'<link rel="stylesheet" href="{asset_base}assets/sx-margin.css?v=6"/>'
               f'<script src="{asset_base}assets/sx-calendar.js?v=1" defer></script>'
               f'<script src="{asset_base}assets/moto-countdown.js?v=3" defer></script>'
               f'<script src="{asset_base}assets/moto-race.js?v=7" defer></script>')
for src in source.iterdir():
    if not src.is_file(): continue
    dest=output/src.name.replace('__','/')
    dest.parent.mkdir(parents=True,exist_ok=True)
    if src.suffix.lower() in ('.ico','.png','.jpg','.jpeg','.webp','.gif'):
        dest.write_bytes(src.read_bytes())
        continue
    text=src.read_text(encoding='utf-8')
    if src.name=='404.html':
        text=text.replace('https://braaapaganda.github.io/braaapaganda-site/',base).replace('https://braaapaganda.com/',base)
    if src.suffix.lower() == '.html':
        header_open = '<header class="site-header">'
        nav_open = '<nav aria-label="Main navigation"'
        head, sep, tail = text.partition(header_open)
        masthead, end, rest = tail.partition('</header>')
        if not sep or not end or '</head>' not in head or masthead.count(nav_open) != 1:
            raise ValueError(f'{src.name}: missing shared page header or main navigation')
        head = head.replace('</head>', moto_assets + '</head>', 1)
        masthead = masthead.replace(nav_open, '\n' + moto_strip + nav_open, 1)
        text = head + '<header class="site-header moto-masthead">' + masthead + end + rest
    dest.write_text(text,encoding='utf-8')
# Keep Google's public ownership proof out of article processing and the sitemap.
if base == 'https://braaapaganda.com/':
    for verification_file in Path('verification').glob('google*.html'):
        (output/verification_file.name).write_bytes(verification_file.read_bytes())
print('Built',sum(p.is_file() for p in output.rglob('*')),'public files')

print('Sitemap:', write_sitemap(source, output/'sitemap.xml'), 'canonical public URLs')
