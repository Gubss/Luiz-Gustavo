/** Duração do canal é REFERÊNCIA, não regra (Gubs 21/11: "priorizar 60 a 80 segundos, mas como referência, não regra obrigatória;
 * roteiros de 90, 100 segundos ou mais continuam permitidos quando a história justificar"). */
export const DURATION_WARN_SEC = 90;
/** A partir de quantos segundos a crítica avisa: 90 s ou o máximo de referência do canal, o que for maior. */
export const durationWarnAt = (limits?: { min: number; max: number }) => Math.max(DURATION_WARN_SEC, limits?.max ?? 0);
/** Linha do perfil e do pedido ao roteirista. */
export const durationReference = (min: number, max: number) =>
 `Duração de referência: mire ${min} a ${max}s (orienta, não reprova). Passar de ${durationWarnAt({ min, max })}s vale quando a história justifica: diga o motivo em pendencias.`;

/** Só avisa acima do limite de aviso, pedindo o motivo; nunca reprova pela duração e não avisa abaixo da faixa. */
export function directionWarnings(lines:{text:string}[],durationSec:number,limits?:{min:number;max:number}):string[]{
 void lines;
 if(!limits||!durationSec)return [];
 const at=durationWarnAt(limits);
 if(durationSec>at)return [`Duração estimada de ${Math.round(durationSec)}s, acima de ${at}s (referência do canal: ${limits.min}–${limits.max}s). Não reprova: diga em pendências por que a história precisa desse tempo; se não precisar, corte personagem, digressão ou tentativa repetida, nunca a lógica nem a melhor piada.`];
 return [];
}
