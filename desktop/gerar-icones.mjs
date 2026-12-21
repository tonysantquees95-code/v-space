// Gera os ícones do Tauri a partir de app/assets/icon-only.png (1024×1024).
// Os binários não são versionados (o push da integração só aceita texto),
// então o CI roda isto antes dos testes/build. Zero dependências: PNG é
// decodificado/codificado com o zlib nativo do Node.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";

const aqui = dirname(fileURLToPath(import.meta.url));
const origem = join(aqui, "..", "app", "assets", "icon-only.png");
const destino = join(aqui, "src-tauri", "icons");

// --- CRC32 (tabela padrão do PNG) ---
const tabelaCrc = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = tabelaCrc[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloco(tipo, dados) {
  const saida = Buffer.alloc(12 + dados.length);
  saida.writeUInt32BE(dados.length, 0);
  saida.write(tipo, 4, "ascii");
  dados.copy(saida, 8);
  saida.writeUInt32BE(crc32(saida.subarray(4, 8 + dados.length)), 8 + dados.length);
  return saida;
}

// --- Decodifica PNG 8 bits RGB/RGBA sem entrelaçamento ---
function decodificarPng(buf) {
  let largura = 0, altura = 0, canais = 0;
  const idat = [];
  for (let i = 8; i < buf.length;) {
    const tamanho = buf.readUInt32BE(i);
    const tipo = buf.toString("ascii", i + 4, i + 8);
    const dados = buf.subarray(i + 8, i + 8 + tamanho);
    if (tipo === "IHDR") {
      largura = dados.readUInt32BE(0);
      altura = dados.readUInt32BE(4);
      if (dados[8] !== 8 || dados[12] !== 0) throw new Error("PNG de origem fora do esperado (8 bits, sem entrelaçamento)");
      canais = dados[9] === 6 ? 4 : dados[9] === 2 ? 3 : 0;
      if (!canais) throw new Error(`Tipo de cor PNG não suportado: ${dados[9]}`);
    } else if (tipo === "IDAT") idat.push(dados);
    i += 12 + tamanho;
  }
  const bruto = inflateSync(Buffer.concat(idat));
  const passo = largura * canais;
  const pixels = Buffer.alloc(altura * passo);
  for (let y = 0; y < altura; y++) {
    const filtro = bruto[y * (passo + 1)];
    const linha = bruto.subarray(y * (passo + 1) + 1, (y + 1) * (passo + 1));
    const atual = pixels.subarray(y * passo, (y + 1) * passo);
    const anterior = y ? pixels.subarray((y - 1) * passo, y * passo) : null;
    for (let x = 0; x < passo; x++) {
      const a = x >= canais ? atual[x - canais] : 0;
      const b = anterior ? anterior[x] : 0;
      const c = anterior && x >= canais ? anterior[x - canais] : 0;
      let valor = linha[x];
      if (filtro === 1) valor += a;
      else if (filtro === 2) valor += b;
      else if (filtro === 3) valor += (a + b) >> 1;
      else if (filtro === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        valor += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filtro !== 0) throw new Error(`Filtro PNG desconhecido: ${filtro}`);
      atual[x] = valor & 0xff;
    }
  }
  return { largura, altura, canais, pixels };
}

// --- Reduz (média de área) e codifica PNG RGBA ---
function reduzirPng(imagem, tamanho) {
  const { largura, altura, canais, pixels } = imagem;
  const bruto = Buffer.alloc(tamanho * (tamanho * 4 + 1));
  for (let y = 0; y < tamanho; y++) {
    const y0 = Math.floor((y * altura) / tamanho);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * altura) / tamanho));
    for (let x = 0; x < tamanho; x++) {
      const x0 = Math.floor((x * largura) / tamanho);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * largura) / tamanho));
      const soma = [0, 0, 0, 0];
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          const i = (yy * largura + xx) * canais;
          soma[0] += pixels[i];
          soma[1] += pixels[i + 1];
          soma[2] += pixels[i + 2];
          soma[3] += canais === 4 ? pixels[i + 3] : 255;
        }
      const n = (x1 - x0) * (y1 - y0);
      const o = y * (tamanho * 4 + 1) + 1 + x * 4;
      for (let k = 0; k < 4; k++) bruto[o + k] = Math.round(soma[k] / n);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tamanho, 0);
  ihdr.writeUInt32BE(tamanho, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco("IHDR", ihdr),
    bloco("IDAT", deflateSync(bruto, { level: 9 })),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}

const imagem = decodificarPng(await readFile(origem));
await mkdir(destino, { recursive: true });
await writeFile(join(destino, "32x32.png"), reduzirPng(imagem, 32));
await writeFile(join(destino, "128x128.png"), reduzirPng(imagem, 128));
await writeFile(join(destino, "128x128@2x.png"), reduzirPng(imagem, 256));
await writeFile(join(destino, "icon.png"), reduzirPng(imagem, 512));

// .ico com entradas PNG embutidas (Windows Vista+), nos tamanhos que o NSIS usa.
const tamanhos = [16, 24, 32, 48, 64, 128, 256];
const imagens = tamanhos.map((t) => reduzirPng(imagem, t));
const cabecalho = Buffer.alloc(6 + 16 * tamanhos.length);
cabecalho.writeUInt16LE(1, 2); // tipo: ícone
cabecalho.writeUInt16LE(tamanhos.length, 4);
let deslocamento = cabecalho.length;
tamanhos.forEach((tamanho, i) => {
  const base = 6 + 16 * i;
  cabecalho.writeUInt8(tamanho >= 256 ? 0 : tamanho, base);
  cabecalho.writeUInt8(tamanho >= 256 ? 0 : tamanho, base + 1);
  cabecalho.writeUInt16LE(1, base + 4); // planos
  cabecalho.writeUInt16LE(32, base + 6); // bits por pixel
  cabecalho.writeUInt32LE(imagens[i].length, base + 8);
  cabecalho.writeUInt32LE(deslocamento, base + 12);
  deslocamento += imagens[i].length;
});
await writeFile(join(destino, "icon.ico"), Buffer.concat([cabecalho, ...imagens]));

console.log("Ícones do desktop gerados em", destino);
