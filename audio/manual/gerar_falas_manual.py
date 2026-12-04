# Truco Acker - gera a narração do manual com a voz pt-BR-FranciscaNeural (edge-tts).
# Uso (na pasta do projeto):  python audio/manual/gerar_falas_manual.py
# Lê o roteiro em manual-falas.js e grava audio/manual/<chave>.mp3.
# Só gera o que falta ou o que teve o texto alterado (controle em textos.json).
import asyncio, json, re, sys, hashlib
from pathlib import Path

try:
    import edge_tts
except ImportError:
    sys.exit('Falta a biblioteca: python -m pip install --user edge-tts')

VOZ = 'pt-BR-FranciscaNeural'
AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
ROTEIRO = RAIZ / 'manual-falas.js'
CONTROLE = AQUI / 'textos.json'

def ler_roteiro():
    txt = ROTEIRO.read_text(encoding='utf-8')
    return {k: v.replace("\\'", "'") for k, v in re.findall(r"^\s*([a-z0-9_]+):\s*'((?:[^'\\]|\\.)*)',\s*$", txt, re.M)}

async def gerar(chave, texto):
    destino = AQUI / f'{chave}.mp3'
    for tentativa in range(3):
        try:
            await edge_tts.Communicate(texto, VOZ, rate='-4%').save(str(destino))
            if destino.stat().st_size > 1000:
                return True
        except Exception as e:
            print('  erro', chave, e)
            await asyncio.sleep(2)
    return False

async def main():
    falas = ler_roteiro()
    feito = json.loads(CONTROLE.read_text(encoding='utf-8')) if CONTROLE.exists() else {}
    falhas = []
    for i, (chave, texto) in enumerate(falas.items(), 1):
        h = hashlib.sha1(texto.encode('utf-8')).hexdigest()[:12]
        if feito.get(chave) == h and (AQUI / f'{chave}.mp3').exists():
            continue
        print(f'[{i}/{len(falas)}] {chave}')
        if await gerar(chave, texto):
            feito[chave] = h
            CONTROLE.write_text(json.dumps(feito, ensure_ascii=False, indent=1), encoding='utf-8')
        else:
            falhas.append(chave)
    total = sum(1 for k in falas if (AQUI / f'{k}.mp3').exists())
    print(f'Pronto: {total} de {len(falas)} MP3.' + (f' Falharam: {", ".join(falhas)}' if falhas else ''))

asyncio.run(main())
