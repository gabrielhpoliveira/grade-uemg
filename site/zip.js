// Cria e le arquivos ZIP sem dependencia. Nao mexe na pagina, para os testes usarem as mesmas funcoes.
const TABELA = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABELA[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const UTF8 = 0x0800, DATA = 0x21; // 01/01/1980: a data de verdade vai na lista
const MAX_TOTAL = 2e9, MAX_ITEM = 100e6;
function cabecalho(tamanho, campos) {
  const v = new DataView(new ArrayBuffer(tamanho));
  for (const [onde, bytes, valor] of campos) {
    if (bytes === 2) v.setUint16(onde, valor, true); else v.setUint32(onde, valor, true);
  }
  return new Uint8Array(v.buffer);
}

// entradas: [[nome, Blob | Uint8Array | texto]]. Guarda sem comprimir: PDF e foto ja sao comprimidos
export async function criarZip(entradas) {
  const partes = [], indice = [], cod = new TextEncoder();
  let onde = 0, tamIndice = 0;
  for (const [nome, conteudo] of entradas) {
    const n = cod.encode(nome), blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo]);
    const crc = crc32(new Uint8Array(await blob.arrayBuffer()));
    const comum = i => [[i, 2, 20], [i + 2, 2, UTF8], [i + 8, 2, DATA], [i + 10, 4, crc], [i + 14, 4, blob.size],
      [i + 18, 4, blob.size], [i + 22, 2, n.length]];
    partes.push(cabecalho(30, [[0, 4, 0x04034b50], ...comum(4)]), n, blob);
    indice.push(cabecalho(46, [[0, 4, 0x02014b50], [4, 2, 20], ...comum(6), [42, 4, onde]]), n);
    onde += 30 + n.length + blob.size;
    tamIndice += 46 + n.length;
    if (onde > MAX_TOTAL) throw new Error('ZIP grande demais');
  }
  const total = entradas.length;
  const fim = cabecalho(22, [[0, 4, 0x06054b50], [8, 2, total], [10, 2, total], [12, 4, tamIndice], [16, 4, onde]]);
  return new Blob([...partes, ...indice, fim], { type: 'application/zip' });
}

async function descomprimir(blob, limite) {
  const leitor = blob.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), partes = [];
  let total = 0;
  for (let p = await leitor.read(); !p.done; p = await leitor.read()) {
    total += p.value.length;
    if (total > limite) { await leitor.cancel(); throw new Error('Tamanho errado no ZIP'); }
    partes.push(p.value);
  }
  return new Uint8Array(await new Blob(partes).arrayBuffer());
}
// Devolve Map de nome para uma funcao que le os bytes daquele item. Da erro se nao for um ZIP inteiro
export async function lerZip(blob) {
  const ver = async (de, ate) => new DataView(await blob.slice(de, ate).arrayBuffer());
  const inicio = Math.max(0, blob.size - 65557), cauda = await ver(inicio, blob.size);
  let f = cauda.byteLength - 22;
  while (f >= 0 && cauda.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) throw new Error('Nao e um ZIP');
  const total = cauda.getUint16(f + 10, true), de = cauda.getUint32(f + 16, true);
  const v = await ver(de, de + cauda.getUint32(f + 12, true)), itens = new Map(), dec = new TextDecoder();
  for (let i = 0, p = 0; i < total; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Indice do ZIP estragado');
    const [metodo, tn, te, tc] = [10, 28, 30, 32].map(x => v.getUint16(p + x, true));
    const [crc, comp, tam, local] = [16, 20, 24, 42].map(x => v.getUint32(p + x, true));
    const nome = dec.decode(new Uint8Array(v.buffer, p + 46, tn));
    itens.set(nome, async () => {
      if (tam > MAX_ITEM || ![0, 8].includes(metodo)) throw new Error('Item que nao da para ler');
      const c = await ver(local, local + 30), ini = local + 30 + c.getUint16(26, true) + c.getUint16(28, true);
      const cru = blob.slice(ini, ini + comp);
      const bytes = metodo ? await descomprimir(cru, tam) : new Uint8Array(await cru.arrayBuffer());
      if (bytes.length !== tam || crc32(bytes) !== crc) throw new Error('Item estragado');
      return bytes;
    });
    p += 46 + tn + te + tc;
  }
  return itens;
}
