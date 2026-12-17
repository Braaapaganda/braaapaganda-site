import os
from pathlib import Path
from shutil import copytree, copy2
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]


class MotoStripTests(unittest.TestCase):
    def test_build_includes_strip_on_every_html_route(self):
        base = 'https://braaapaganda.github.io/braaapaganda-site/'
        with TemporaryDirectory() as directory:
            work = Path(directory)
            for name in ('content', 'partials'):
                copytree(ROOT / name, work / name)
            for name in ('build_site.py', 'sitemap.py'):
                copy2(ROOT / name, work / name)
            subprocess.run([sys.executable, 'build_site.py'], cwd=work,
                           env={**os.environ, 'SITE_BASE': base},
                           check=True, capture_output=True)
            self.assertTrue((work / '_site' / 'ride-it' / 'index.html').is_file())
            pages = list((work / '_site').rglob('*.html'))
            self.assertGreater(len(pages), 10)
            for page in pages:
                with self.subTest(page=page.relative_to(work)):
                    html = page.read_text(encoding='utf-8')
                    self.assertEqual(html.count('class="moto-strip"'), 1)
                    self.assertEqual(html.count('data-a1-start'), 1)
                    header = html.split('<header class="site-header moto-masthead">', 1)[1].split('</header>', 1)[0]
                    self.assertLess(header.index('class="brand"'),
                                    header.index('class="moto-strip"'))
                    self.assertLess(header.index('class="moto-strip"'),
                                    header.index('aria-label="Main navigation"'))
                    self.assertIn('moto-countdown.js?v=3', html)
                    self.assertIn('moto-race.js?v=6', html)
                    self.assertIn('data-sx-terrain', html)
                    self.assertIn('data-sx-markers', html)
                    self.assertIn('data-sx-round-label', html)
                    self.assertIn(base + 'ride-it/', html)
                    self.assertIn('data-sx-tower', html)
                    self.assertIn('sx-calendar.js?v=1', html)
                    self.assertIn('data-sx-toggle', html)
                    self.assertIn(base + 'assets/sx-margin.css', html)
                    self.assertIn(base + 'assets/moto-countdown.js', html)
                    self.assertIn('https://www.youtube.com/@ParadamaMedia?', html)
