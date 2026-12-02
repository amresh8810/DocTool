from main import app
routes = [r.path for r in app.routes]
expected = ['/', '/health', '/api/pdf/merge']
print('Routes:', routes)
assert all(route in routes for route in expected), f'Missing routes: {expected}'
print('All expected routes present')