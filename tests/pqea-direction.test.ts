import { test } from "node:test";
import assert from "node:assert/strict";
import { extractPqeaStudy, directionPrompt, ScenePlanSchema, validateScenePlan } from "../src/lib/direction-study";
import { directionWarnings, durationReference } from "../src/lib/script-direction-check";
test("import PQEA somente A/B/C e precedência das falas", () => {
 const source = "---\nfontes: não importar\n---\n# Título\n## A. Estrutura\n1. Gancho\n## B. Direção\n1. Câmera\n## C. Canal\n- Família\n## Mudanças\nNão importar";
 const study = extractPqeaStudy(source);
 assert.doesNotMatch(study, /fontes|Mudanças|Não importar/);
 assert.match(directionPrompt(study), /A seção A rege as FALAS/);
 assert.match(directionPrompt(study), /prevalecem sobre fechos/);
 assert.match(directionPrompt(study), /exatamente uma entrada por fala/);
 assert.throws(()=>extractPqeaStudy("## A. Estrutura\nGancho"), /Seção B/);
 assert.equal(directionPrompt(null),"");
});
test("plano requer seis componentes e uma entrada por fala", () => {
 const scene={falaInicial:1,falaFinal:1,tela:"Barbante",plano:"close",camera:"fixa",acao:"amarra",efeito:"fio",trilha:"continua",etiqueta:"nenhuma"};
 const plan=ScenePlanSchema.parse([scene,{...scene,falaInicial:2,falaFinal:2}]);
 validateScenePlan(plan,2);
 assert.throws(()=>validateScenePlan([{...scene,falaFinal:2}],2));
 assert.throws(()=>ScenePlanSchema.parse([{...scene,plano:undefined}]));
 assert.throws(()=>ScenePlanSchema.parse([{...scene,trilha:" "}]));
});
test("duração é referência (Gubs 21/11): avisa só acima de 90s pedindo o motivo, nunca abaixo da faixa",()=>{
 assert.deepEqual(directionWarnings([{text:"Tchau!"}],120),[]);
 for(const duration of [30,59,60,80,85,90])assert.deepEqual(directionWarnings([],duration,{min:60,max:80}),[]);
 for(const duration of [91,100,140]){const w=directionWarnings([],duration,{min:60,max:80});assert.equal(w.length,1);assert.match(w[0],/acima de 90s/);assert.match(w[0],/Não reprova/);assert.match(w[0],/por que/);}
 for(const duration of [60,120,180])assert.deepEqual(directionWarnings([],duration,{min:60,max:180}),[]);
 assert.equal(directionWarnings([],181,{min:60,max:180}).length,1);
 assert.match(durationReference(60,80),/mire 60 a 80s \(orienta, não reprova\)\. Passar de 90s vale/);
})
