"""Tele con código corto: la tele abre #/tv sin escribir nombre, enseña 4 letras y el admin las escribe en la sala.

Uso:  npm run build && npx vite preview --port 4175
      python tests/partida_tele.py http://localhost:4175/ [carpeta_capturas]
"""
import sys, os
from playwright.sync_api import sync_playwright, expect

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4175/') + '?demo'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else 'tests/capturas'
os.makedirs(SHOTS, exist_ok=True)
errors = []

with sync_playwright() as pw:
    br = pw.chromium.launch()
    ctx = br.new_context(viewport={'width': 390, 'height': 844})
    admin = ctx.new_page(); admin.on('pageerror', lambda e: errors.append(f'admin: {e}'))
    admin.goto(BASE); admin.evaluate("localStorage.clear()"); admin.reload()
    admin.fill('input[name=name]', 'Org'); admin.click('button:has-text("Entrar")')
    admin.click('text=Acceso admin'); admin.fill('input[name=user]', 'org'); admin.fill('input[name=pass]', 'demo')
    admin.click('text=Entrar como admin'); expect(admin.locator('.badge-admin')).to_be_visible()
    admin.click('.game-open[data-juego="triangulacion"]'); admin.click('[data-open="triangulacion"]')
    code = admin.locator('.room .code').inner_text().strip()

    # La tele: otra pestaña sin nombre guardado (en demo el localStorage es compartido, así que lo quitamos)
    tv = ctx.new_page(); tv.set_viewport_size({'width': 1280, 'height': 720})
    tv.on('pageerror', lambda e: errors.append(f'tv: {e}'))
    tv.goto(BASE); tv.evaluate("localStorage.removeItem('biblioteca-nombre')")
    tv.goto(BASE + '#/tv'); tv.reload()
    pin_el = tv.locator('.tele .board-code')
    expect(pin_el).to_have_text(__import__('re').compile(r'^[A-HJKMNP-Z2-9]{4}$'))
    assert tv.locator('input[name=name]').count() == 0, 'la tele no debe pedir nombre'
    pin = pin_el.inner_text().strip()
    tv.screenshot(path=f'{SHOTS}/tele-1-codigo.png')

    # Código equivocado → aviso
    bad = 'ZZZZ' if pin != 'ZZZZ' else 'YYYY'
    admin.fill('.room .pair-tv input', bad); admin.click('.room [data-act=pair-tv]')
    expect(admin.get_by_text(f'No hay ninguna tele con el código {bad}')).to_be_visible()
    # Código bueno (en minúsculas) → la tele pasa a la sala
    admin.fill('.room .pair-tv input', pin.lower()); admin.click('.room [data-act=pair-tv]')
    expect(tv.locator('.board-code')).to_have_text(code)
    expect(admin.locator('.room .screen-row')).to_contain_text('activa')
    admin.screenshot(path=f'{SHOTS}/tele-2-admin.png')
    tv.screenshot(path=f'{SHOTS}/tele-3-sala.png')
    br.close()
print('ERRORES:', errors or 'ninguno'); print('OK tele')
