import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hasKit, kitOutside, kitPendencias, kitTable, kitInstruction, KIT_ACOES, KIT_CAMERAS } from "../src/lib/kit-vocabulary";
import { directionRequest, integrate, SceneSchema, PhotoSchema } from "../src/lib/directors";

const KIT = join(process.cwd(), "..", "ferramentas", "kit-familia-3d", "projeto", "vocabulario.json");
test("cópia do vocabulário é igual à do kit", { skip: !existsSync(KIT) && "kit fora desta máquina" }, () => {
  assert.deepEqual(JSON.parse(readFileSync("src/lib/kit-vocabulario.json", "utf8")), JSON.parse(readFileSync(KIT, "utf8")),
    "vocabulario.json do kit mudou: copie para src/lib/kit-vocabulario.json");
});

test("verbos do kit passam; fora do kit e 'trabalho novo' viram trabalho novo", () => {
  assert.ok(KIT_ACOES.pega && KIT_CAMERAS.costas);
  assert.deepEqual(kitOutside("pega(Pai, lata, Menino)", "acoes"), []);
  assert.deepEqual(kitOutside("rola(Menino, bola) + quica(Menino, bola) + abre(Menino, lata)", "acoes"), []);
  assert.deepEqual(kitOutside("pega(Pai, lata) + rodopia(Pai)", "acoes"), ["trabalho novo: rodopia(Pai)"]);
  assert.deepEqual(kitOutside("trabalho novo: Thor enfia o focinho na lata", "acoes"), ["trabalho novo: Thor enfia o focinho na lata"]);
  assert.deepEqual(kitOutside("costas(Pai, lata)", "cameras"), []);
  assert.deepEqual(kitOutside("costas(Pai, lata)", "acoes"), ["trabalho novo: costas(Pai, lata)"]);
  assert.deepEqual(kitOutside("", "cameras"), ["sem câmera do kit"]);
});

test("só o canal com kit recebe o vocabulário", () => {
  assert.equal(hasKit("Por Que É Assim?"), true);
  assert.equal(hasKit("Vice no Corte"), false);
  const content = JSON.stringify({ falado: [{ personagem: "Pai", fala: "Aqui tem adversário!" }], cenas: [], duracaoSeg: 3 });
  const study = JSON.stringify({ version: 1, directionGeneral: "g", directionScene: "s", directionPhotography: "f", directionSound: "m" });
  const run = (name: string) => ({ study, reference: JSON.stringify({ name }), scene: null, photography: null });
  const pq = directionRequest("scene", content, run("Por Que É Assim?"));
  assert.ok(pq.system.includes(kitInstruction("scene")) && JSON.parse(pq.user).vocabularioKit.acoes.includes("pega("));
  const ph = directionRequest("photography", content, { ...run("Por Que É Assim?"), scene: JSON.stringify({ cenas: [], pendencias: [] }) });
  assert.ok(JSON.parse(ph.user).vocabularioKit.cameras.includes("costas("));
  const outro = directionRequest("scene", content, run("Vice no Corte"));
  assert.ok(!outro.system.includes("KIT 3D") && !("vocabularioKit" in JSON.parse(outro.user)));
});

test("integração: tabela do kit e pendência de trabalho novo", () => {
  const content = JSON.stringify({ falado: [1, 2, 3].map(i => ({ personagem: "Menino", fala: "fala " + i })), cenas: [], duracaoSeg: 9 });
  const base = { intencao: "x", atuacao: "x", posicoes: "x", movimento: "x", continuidade: "x", ritmo: "x" };
  const foto = { plano: "x", camera: "x", luz: "x", cor: "x", composicao: "x", transicao: "x" };
  const scenes = SceneSchema.parse({ cenas: [{ ...base, id: "C01", falaInicial: 1, falaFinal: 2, acoesKit: "pega(Pai, lata, Menino)" }, { ...base, id: "C02", falaInicial: 3, falaFinal: 3, acoesKit: "trabalho novo: Thor enfia o focinho na lata" }], pendencias: [] });
  const photos = PhotoSchema.parse({ cenas: [{ ...foto, cenaId: "C01", cameraKit: "costas(Pai, lata)" }, { ...foto, cenaId: "C02", cameraKit: "zoomMaluco(lata)" }], pendencias: [] });
  const sounds = { falas: [1, 2, 3].map(falaId => ({ falaId, intencao: "x", entrega: "x", pausas: "x" })), cenas: ["C01", "C02"].map(cenaId => ({ cenaId, ambiencia: "x", foley: "x", efeitos: "x", musica: "x", mixagem: "x" })), pendencias: [] };
  const r = integrate(content, scenes, photos, sounds);
  assert.deepEqual(r.pendencias, ["Cena C02 (falas 3): trabalho novo: Thor enfia o focinho na lata", "Cena C02 (falas 3): trabalho novo: zoomMaluco(lata)"]);
  const t = kitTable(r.cenas);
  assert.match(t, /^## Ações e câmeras \(vocabulário do kit\)/);
  assert.ok(t.includes("| 1–2 | pega(Pai, lata, Menino) | costas(Pai, lata) |"));
  assert.ok(t.includes("| 3 | trabalho novo: Thor enfia o focinho na lata | trabalho novo: zoomMaluco(lata) |"));
});

test("direção antiga (sem campos do kit) não ganha tabela nem pendência", () => {
  assert.equal(kitTable([{ id: "C01", falaInicial: 1, falaFinal: 1 }]), "");
  assert.deepEqual(kitPendencias([]), []);
});
