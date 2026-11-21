/** Vocabulário do kit 3D (ações e câmeras) para a direção do Radar — missão Estúdio C (Bigorna 21/11).
 * Fonte: ferramentas/kit-familia-3d/projeto/vocabulario.json; esta cópia é conferida por teste (tests/kit-vocabulary.test.ts).
 * A conferência é mecânica (sem IA): verbo fora da lista ou célula "trabalho novo:" = trabalho novo para o Estúdio. */
import vocab from "./kit-vocabulario.json";

type Entry = { uso: string; o_que: string };
export const KIT_VERSAO: string = vocab.versao;
export const KIT_ACOES = vocab.acoes as Record<string, Entry>;
export const KIT_CAMERAS = vocab.cameras as Record<string, Entry>;

/** Hoje só o Por Que É Assim? tem kit (CLAUDE.md do vault, Estúdio). Canal novo com kit entra aqui. */
const CANAIS_COM_KIT = [/por\s*qu[eê]\s*[eé]\s*assim/i, /\bpqea\b/i];
export const hasKit = (channelName?: string | null) => Boolean(channelName && CANAIS_COM_KIT.some(r => r.test(channelName)));

const lista = (o: Record<string, Entry>) => Object.values(o).map(v => `${v.uso}: ${v.o_que}`).join("\n");
/** Instrução extra das etapas de cena (ações) e fotografia (câmera), só para canal com kit. */
export function kitInstruction(stage: "scene" | "photography") {
  const campo = stage === "scene" ? "acoesKit" : "cameraKit";
  const quais = stage === "scene" ? "ações" : "câmeras";
  return `\nKIT 3D DO CANAL (vocabulário ${KIT_VERSAO}): em cada cena preencha ${campo} com as ${quais} do kit, no formato verbo(quem, objeto/alvo); várias separadas por " + ". Use só os verbos de vocabularioKit.${quais === "ações" ? "acoes" : "cameras"}. O que não couber em nenhum verbo: "trabalho novo: <descrição curta>" (vira pendência para o Estúdio; não force um verbo errado).`;
}
export function kitPayload(stage: "scene" | "photography") {
  return { vocabularioKit: stage === "scene" ? { acoes: lista(KIT_ACOES) } : { cameras: lista(KIT_CAMERAS) } };
}

/** Itens fora do kit numa célula ("pega(Pai, lata) + quica(Menino, bola)"). Vazio = tudo no kit. */
export function kitOutside(cell: string | undefined | null, kind: "acoes" | "cameras"): string[] {
  const v = (cell ?? "").trim();
  if (!v) return ["sem " + (kind === "acoes" ? "ação" : "câmera") + " do kit"];
  const known = kind === "acoes" ? KIT_ACOES : KIT_CAMERAS;
  return v.split(/\s+\+\s+/).map(s => s.trim()).filter(Boolean).flatMap(part => {
    if (/^trabalho novo\s*:/i.test(part)) return [part];
    const verbo = part.match(/^([A-Za-zÀ-ÿ0-9_]+)\s*\(/)?.[1];
    return verbo && Object.hasOwn(known, verbo) ? [] : ["trabalho novo: " + part];
  });
}

type KitScene = { id: string; falaInicial: number; falaFinal: number; acoesKit?: string; fotografia?: { cameraKit?: string } };
const falas = (s: KitScene) => s.falaInicial === s.falaFinal ? String(s.falaInicial) : `${s.falaInicial}–${s.falaFinal}`;
const cel = (s?: string) => (s ?? "").replace(/\|/g, "/").replace(/\s*\n\s*/g, " ").trim();

/** Pendências da crítica mecânica: o que está fora do kit em cada cena. */
export function kitPendencias(cenas: KitScene[]): string[] {
  return cenas.flatMap(s => [...kitOutside(s.acoesKit, "acoes"), ...kitOutside(s.fotografia?.cameraKit, "cameras")]
    .map(x => `Cena ${s.id} (falas ${falas(s)}): ${x}`));
}

/** Tabela "fala → ação(ões) do kit → câmera" do .md (lida pelo filtro-roteiro.mjs e pela prancheta). */
export function kitTable(cenas: KitScene[]): string {
  if (!cenas.some(s => s.acoesKit || s.fotografia?.cameraKit)) return "";
  const marca = (c: string | undefined, kind: "acoes" | "cameras") => {
    const v = cel(c); if (!v) return "trabalho novo: não definido";
    return v.split(/\s+\+\s+/).map(p => kitOutside(p, kind).length && !/^trabalho novo\s*:/i.test(p) ? "trabalho novo: " + p : p).join(" + ");
  };
  return ["## Ações e câmeras (vocabulário do kit)", `Vocabulário ${KIT_VERSAO}. Célula "trabalho novo:" está fora do kit e precisa ser construída no Estúdio.`, "",
    "| Falas | Ação(ões) do kit | Câmera |", "|---|---|---|",
    ...cenas.map(s => `| ${falas(s)} | ${marca(s.acoesKit, "acoes")} | ${marca(s.fotografia?.cameraKit, "cameras")} |`)].join("\n");
}
