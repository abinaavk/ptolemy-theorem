import unittest
from app import app, PROOF


class SiteTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_story_and_supporting_pages(self):
        expected = {'/': b'Four points.', '/story': b'hero-diagram', '/playground': b'sandbox',
                    '/proof': b'A proof you can', '/quiz': b'id="questions"',
                    '/cheatsheet': b'AC times BD equals AB times CD plus AD times BC'}
        for path, content in expected.items():
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertIn(content, response.data)
                self.assertIn(b'lang="en"', response.data)

    def test_service_worker_scope_and_cache_policy(self):
        response = self.client.get('/sw.js')
        self.assertEqual(response.status_code, 200)
        self.assertIn('javascript', response.content_type)
        self.assertEqual(response.headers['Cache-Control'], 'no-cache')
        self.addCleanup(response.close)
        for path in ['/playground', '/proof', '/quiz', '/cheatsheet']:
            self.assertIn(path.encode(), response.data)

    def test_printable_proof_remains_readable_without_javascript(self):
        response = self.client.get('/proof')
        self.assertEqual(len(PROOF), 7)
        for step in PROOF:
            self.assertIn(step['title'].encode(), response.data)
            self.assertIn(step['equation'].encode(), response.data)
        self.assertIn(b'class="proof-step"', response.data)
        self.assertNotIn(b'class="proof-step" hidden', response.data)
        self.assertIn(b'Subtract', response.data)

    def test_unknown_page_is_not_silently_home(self):
        self.assertEqual(self.client.get('/not-a-route').status_code, 404)


if __name__ == '__main__':
    unittest.main()
