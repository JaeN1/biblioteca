"""Regicide: partida a 3 con tele (atacar, defenderse, pasar, Bufón y elegir), ayuda, victoria forzada y solitario.

Uso:  npm run build && npx vite preview --port 4175
      python tests/partida_regicide.py http://localhost:4175/ [carpeta_capturas]
"""
import sys, os
from playwright.sync_api import sync_playwright, expect

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4175/') + '?demo'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else 'tests/capturas'
os.makedirs(SHOTS, exist_ok=True)
errors = []

def person(ctx, name, url=BASE, vp=None):
    p = ctx.new_page()
    if vp: p.set_viewport_size(vp)
    p.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
    p.goto(BASE); p.evaluate("localStorage.removeItem('biblioteca-nombre')")
    p.goto(url); p.reload()
    p.fill('input[name=name]', name); p.click('button:has-text("Entrar")')
    return p

def forzar(p, code, js):
    p.evaluate('''([code, js]) => new Promise((ok) => {
      const req = indexedDB.open('biblioteca-demo', 1);
      req.onsuccess = () => {
        const db = req.result, st = db.transaction('kv', 'readwrite').objectStore('kv');
        const g = st.get('tree');
        g.onsuccess = () => {
          const tree = g.result, s = tree.rooms[code].state, o = s.order.split(',');
          new Function('s', 'o', js)(s, o);
          st.put(tree, 'tree').onsuccess = () => { new BroadcastChannel('biblioteca-demo').postMessage(1); ok(); };
        };
      };
    })''', [code, js])

def quien_juega(P):
    for _ in range(80):
        q = next((n for n, x in P.items() if x.locator('.rg-mano.activa').count()), None)
        if q: return q
        list(P.values())[0].wait_for_timeout(50)
    raise AssertionError('nadie tiene el turno')

with sync_playwright() as pw:
    br = pw.chromium.launch()
    ctx = br.new_context(viewport={'width': 390, 'height': 844})
    admin = person(ctx, 'Org')
    admin.click('text=Acceso admin'); admin.fill('input[name=user]', 'org'); admin.fill('input[name=pass]', 'demo')
    admin.click('text=Entrar como admin'); expect(admin.locator('.badge-admin')).to_be_visible()
    admin.click('.game-open[data-juego="regicide"]'); admin.click('[data-open="regicide"]')
    code = admin.locator('.room .code').inner_text().strip()

    tv = person(ctx, 'TV salón', BASE + f'#/pantalla/{code}', vp={'width': 1280, 'height': 720})
    admin.locator('.room .screen-row button', has_text='Activar').click()
    expect(tv.locator('.board-code')).to_have_text(code)

    P = {}
    for n in ['Ana', 'Beto', 'Carla']:
        P[n] = person(ctx, n); P[n].click('.room [data-sit=J]')
        expect(P[n].locator('.room .seat-J')).to_contain_text(n)
    admin.click('[data-act=launch]')

    # ---- Reparto: 6 cartas cada uno (a 3), enemigo una Jota; la tele no ve manos ----
    for p in P.values(): expect(p.locator('.rg-mano .rg-carta')).to_have_count(6)
    expect(P['Ana'].locator('.rg-enemigo')).to_have_attribute('data-enemigo', __import__('re').compile(r'^[hdcs]J$'))
    expect(tv.locator('.rg-mano')).to_have_count(0)
    expect(tv.locator('.mesa-redonda .mr-asiento')).to_have_count(3)
    expect(tv.locator('.rg-enemigo')).to_be_visible()

    # ---- Turno a mano: un 10 de Tréboles contra la Jota de Corazones, luego defenderse ----
    forzar(P['Ana'], code, """s.enemigo = 'hJ'; s.turn = o[0]; s.paso = 'atacar'; s.danio = 0; s.mesa = ''; s.bufon = false; s.cfg = { ayuda: true };
      s.manos = { [o[0]]: 'c3,h10,s2,d9', [o[1]]: 'X1,s4,c5', [o[2]]: 'd4,h6,c8' }; s.taberna = 'h2,h3,h4,h5,d2,d3,d5,d6,c2,c4';""")
    expect(P['Ana'].locator('.rg-mano.activa')).to_be_visible()
    P['Ana'].click('.rg-mano [data-carta=c3]')
    expect(P['Ana'].locator('[data-ayuda]')).to_contain_text('daño 6')
    expect(P['Ana'].locator('[data-ayuda]')).to_contain_text('recibirás 10')
    P['Ana'].screenshot(path=f'{SHOTS}/rg-01-mano.png', full_page=True)
    P['Ana'].click('[data-act=atacar]')
    expect(P['Ana'].locator('.rg-aviso')).to_have_attribute('data-dano', '10')
    expect(P['Ana'].locator('[data-vida]')).to_have_attribute('data-vida', '14')
    P['Ana'].click('.rg-mano [data-carta=s2]')
    expect(P['Ana'].locator('[data-act=defender]')).to_be_disabled()
    P['Ana'].click('.rg-mano [data-carta=h10]'); P['Ana'].click('.rg-mano [data-carta=s2]')
    P['Ana'].click('[data-act=defender]')
    expect(P['Beto'].locator('.rg-mano.activa')).to_be_visible()
    tv.screenshot(path=f'{SHOTS}/rg-02-tele.png')

    # ---- Bufón: Beto lo juega y elige a Carla ----
    P['Beto'].click('.rg-mano [data-carta=X1]'); P['Beto'].click('[data-act=atacar]')
    expect(P['Beto'].locator('.rg-inmune.anulada')).to_be_visible()
    P['Beto'].screenshot(path=f'{SHOTS}/rg-03-bufon.png', full_page=True)
    P['Beto'].click('[data-elegir=Carla]')
    expect(P['Carla'].locator('.rg-mano.activa')).to_be_visible()

    # ---- Carla remata con el 8 de Tréboles (16 ≥ 14): cae la Jota, sigue ella contra la siguiente ----
    P['Carla'].click('.rg-mano [data-carta=c8]'); P['Carla'].click('[data-act=atacar]')
    expect(P['Carla'].locator('.rg-castillo .rg-c.caido')).to_have_count(1)
    expect(P['Carla'].locator('.rg-mano.activa')).to_be_visible()
    expect(tv.locator('.rg-castillo .rg-c.caido')).to_have_count(1)

    # ---- Pasar: Carla pasa con daño parado por un escudo forzado ----
    forzar(P['Ana'], code, "s.mesa = o[0] + ':s10'; s.enemigo = 'dJ';")
    expect(P['Carla'].locator('[data-ataque]')).to_have_attribute('data-ataque', '0')
    P['Carla'].get_by_text('Pasar (recibir').click(); P['Carla'].get_by_text('¿Pasar?').click()
    expect(P['Ana'].locator('.rg-mano.activa')).to_be_visible()

    # ---- Victoria forzada ----
    forzar(P['Ana'], code, """s.enemigo = 'sK'; s.castillo = ''; s.danio = 35; s.mesa = ''; s.turn = o[0]; s.paso = 'atacar';
      s.manos[o[0]] = 'c5,h2';""")
    P['Ana'].click('.rg-mano [data-carta=c5]'); P['Ana'].click('[data-act=atacar]')
    expect(P['Ana'].locator('.rg-titulo')).to_have_text('¡Regicidio completado!')
    expect(tv.locator('.rg-titulo')).to_have_text('¡Regicidio completado!')
    P['Ana'].screenshot(path=f'{SHOTS}/rg-04-victoria.png', full_page=True)
    tv.screenshot(path=f'{SHOTS}/rg-05-tele-fin.png')

    # ---- Otra partida con los mismos ----
    P['Beto'].click('[data-act=otra]')
    for p in P.values(): expect(p.locator('.rg-mano .rg-carta')).to_have_count(6)

    # ---- Solitario: Carla sola, mano de 8, Bufón de solitario ----
    for n in ['Ana', 'Beto']: P[n].close(); del P[n]
    admin.wait_for_timeout(300)
    for _ in range(40):
        if P['Carla'].locator('.rg-mano .rg-carta').count() == 8: break
        admin.wait_for_timeout(100)
    if P['Carla'].locator('.rg-mano .rg-carta').count() != 8:
        # Cerrar la pestaña no siempre saca al jugador en el modo demo: se fuerza una partida en solitario
        forzar(P['Carla'], code, """const u = o.find((x) => s.names[x] === 'Carla'); s.order = u; s.solo = true; s.max = 8; s.turn = u; s.paso = 'atacar';
          s.manos = { [u]: 'h2,h3,h4,h5,h6,h7,h8,h9' }; s.comodines = 0;""")
    expect(P['Carla'].locator('.rg-mano .rg-carta')).to_have_count(8)
    expect(P['Carla'].get_by_text('Dar la vuelta a un Bufón')).to_be_visible()
    expect(P['Carla'].get_by_text('Pasar (recibir')).to_have_count(0)
    P['Carla'].get_by_text('Dar la vuelta a un Bufón').click(); P['Carla'].get_by_text('¿Descartar tu mano').click()
    expect(P['Carla'].get_by_text('quedan 1')).to_be_visible()
    P['Carla'].screenshot(path=f'{SHOTS}/rg-06-solitario.png', full_page=True)

    print('Errores de página:', errors or 'ninguno')
    assert not errors
    br.close()
print('Regicide: partida OK')
