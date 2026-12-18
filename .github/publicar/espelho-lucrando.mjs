// Espelho do novo LCY no endereço antigo (17/12/2026, pedido do Matheus).
// Desde 17/12 o LCY só anuncia a página nova (efeito-bumerangue). Pra não trocar link de campanha nenhuma, o endereço
// antigo /lucrando/ passa a servir a MESMA página, com os mesmos fluxos (vídeo, pop-up, checkout, rastreio), na
// própria URL e SEM redirect (redirect pode ser mal lido pela Meta).
// lucrando/index.html é GERADO a partir de efeito-bumerangue/index.html: NÃO editar à mão. Mudou o novo, rode
//   node .github/publicar/espelho-lucrando.mjs            (regrava lucrando/index.html)
//   node .github/publicar/espelho-lucrando.mjs --conferir (só confere; sai com erro se a cópia estiver velha)
// e commite os dois. O publicar-seguro.mjs também regera dentro do pacote antes de publicar, então o site nunca fica
// com a cópia velha, mesmo se alguém esquecer de rodar.
// Muda SÓ a identidade do endereço (o que o /lucrando/ já tinha antes): og:url e canonical apontando pro /lucrando/
// e robots index,follow. Fotos, fontes e ícones continuam vindo de /efeito-bumerangue/a/ (mesmos arquivos).
// Backup da página antiga: commit 4fc17b7 (git show 4fc17b7:lucrando/index.html) e, no cérebro,
// contexto/JA_EDUCACAO/lp_lcy_lucrando_antigo_backup_2026-12-17/.
// As páginas de dentro (lucrando/acesso, lucrando/obrigado, lucrando/obrigado-completo) NÃO são tocadas.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ORIGEM = 'efeito-bumerangue/index.html'
const DESTINO = 'lucrando/index.html'
const MARCA = '<!-- GERADO da pagina nova (pasta efeito-bumerangue) por .github/publicar/espelho-lucrando.mjs: nao editar a mao -->'

const TROCAS = [
  ['<!doctype html>', `<!doctype html>\n${MARCA}`], // sem depender da quebra de linha (checkout com CRLF no Windows)
  ['<meta name="robots" content="noindex,follow">', '<meta name="robots" content="index,follow">'],
  ['<meta property="og:url" content="https://aula.joaoadolfooficial.com/efeito-bumerangue/">',
    '<meta property="og:url" content="https://aula.joaoadolfooficial.com/lucrando/">\n<link rel="canonical" href="https://aula.joaoadolfooficial.com/lucrando/">'],
]

export function gerarEspelho(raiz) {
  const src = join(raiz, ORIGEM)
  if (!existsSync(src)) throw new Error(`espelho-lucrando: não achei ${ORIGEM}`)
  let html = readFileSync(src, 'utf8')
  if (html.includes(MARCA)) throw new Error(`espelho-lucrando: ${ORIGEM} já tem a marca de cópia gerada (origem trocada?)`)
  if (/rel="canonical"/.test(html)) throw new Error(`espelho-lucrando: ${ORIGEM} ganhou canonical próprio; revise as trocas antes de gerar`)
  for (const [de, para] of TROCAS) {
    const n = html.split(de).length - 1
    if (n !== 1) throw new Error(`espelho-lucrando: esperava achar 1 vez e achei ${n}: ${de.slice(0, 90)}`)
    html = html.replace(de, () => para)
  }
  if (/efeito-bumerangue\/(?!a\/)/.test(html)) throw new Error('espelho-lucrando: sobrou endereço da página nova fora da pasta de arquivos (a/)')
  return html
}

export function aplicarEspelho(raiz) {
  const html = gerarEspelho(raiz)
  const dst = join(raiz, DESTINO)
  const antes = existsSync(dst) ? readFileSync(dst, 'utf8') : null
  if (antes !== html) writeFileSync(dst, html)
  return { mudou: antes !== html, bytes: Buffer.byteLength(html) }
}

const aqui = dirname(fileURLToPath(import.meta.url))
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = resolve(aqui, '..', '..')
  if (process.argv.includes('--conferir')) {
    const dst = join(raiz, DESTINO)
    const ok = existsSync(dst) && readFileSync(dst, 'utf8') === gerarEspelho(raiz)
    console.log(ok ? `OK: ${DESTINO} está igual ao novo LCY` : `DESATUALIZADO: rode node .github/publicar/espelho-lucrando.mjs e commite ${DESTINO}`)
    process.exit(ok ? 0 : 1)
  }
  const r = aplicarEspelho(raiz)
  console.log(`${r.mudou ? 'Gerado' : 'Já estava igual'}: ${DESTINO} (${r.bytes} bytes) a partir de ${ORIGEM}`)
}
