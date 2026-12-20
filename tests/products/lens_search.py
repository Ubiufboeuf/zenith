"""Ejecutar con Playwright para Python y Zenith en desarrollo con PUBLIC_API_URL=/api."""
import os
from playwright.sync_api import sync_playwright, expect

base = os.getenv('ZENITH_URL', 'https://127.0.0.1:4343')
def gamepad(code, subtitle):
  return dict(title='8BitDo Ultimate 2C', id='04ec5bbf-545a-4eb0-ac18-aee9a0f'+code,
    codes=[dict(code=code, isMain=True)], brand='8BitDo', category='Mando',
    stock=6, costPrice=5000, salePrice=10000, saleCurrency='UYU', costCurrency='UYU',
    coverImageId=None, subtitle=subtitle, provider='')

products = [gamepad('90002', 'Control inalámbrico con gatillos magnéticos y receptor USB para PC'),
            gamepad('10001', 'Control inalámbrico')]
def api(route):
  if '/lens/search' in route.request.url:
    return route.fulfill(json=dict(vector=[0]*384, matches=[], text='8BitDo', failed=0))
  route.fulfill(json=dict(success=True, products=products))

with sync_playwright() as w:
  browser = w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
    args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
  for width in [390, 1366]:
    p = browser.new_page(viewport=dict(width=width, height=810), is_mobile=width < 500,
      has_touch=width < 500, ignore_https_errors=True)
    p.route('**/api/**', api)
    p.goto(base + '/products')
    p.get_by_text('8BitDo Ultimate 2C', exact=True).first.wait_for()
    catalog = p.locator('main a[href^="/products/"]').filter(has_text='8BitDo Ultimate 2C')
    orders = {}
    for query, size in [('90002', 1), ('8bitdo', 2)]:
      p.locator('#search-products').fill(query)
      expect(catalog).to_have_count(size)
      orders[query] = [node.get_attribute('href')[-5:] for node in catalog.all()]
    assert orders['8bitdo'] == ['10001','90002'], orders
    p.get_by_title('Escáner / Lens').first.click()
    p.get_by_role('button', name='Lens', exact=True).click()
    p.get_by_text('Tomar foto', exact=True).click()
    suggestions = p.locator('dialog a[href^="/products/"]')
    expect(suggestions).to_have_count(2)
    assert [node.get_attribute('href')[-5:] for node in suggestions.all()] == orders['8bitdo']
    p.get_by_text('Enseñar esta foto a Lens').click()
    rows = p.locator('dialog button').filter(has_text='Guardar')
    for query, order in orders.items():
      p.get_by_label('Buscar producto para Lens').fill(query)
      expect(rows).to_have_count(len(order))
      for row, code in zip(rows.all(), order):
        expect(row).to_contain_text(code)
    rows.last.click()
    expect(p.get_by_text('Aprendido ·', exact=False)).to_be_visible()
    saved = p.evaluate("JSON.parse(localStorage.getItem('zenith-lens-v1:/api'))")
    assert list(saved) == [products[0]['id']]
    print(width, orders, 'OK')
    p.close()
  browser.close()
