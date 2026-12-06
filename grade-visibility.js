/* Single policy for all student-facing grade snapshots. */
(function(scope){
  "use strict";
  const bands = [{name:"White",key:"white",min:96,range:"96–100"},{name:"Green",key:"green",min:91,range:"91–95"},{name:"Yellow",key:"yellow",min:86,range:"86–90"},{name:"Gray",key:"gray",min:81,range:"81–85"},{name:"Orange",key:"orange",min:75,range:"75–80"},{name:"Red",key:"red",min:0,range:"74 and below"}];
  function normalize(raw={}) {
    return {gradeMode:raw.gradeMode === "numeric" ? "numeric" : "color",scores:{ww:raw.scores?.ww===true,pt:raw.scores?.pt===true,ta:raw.scores?.ta===true}};
  }
  function number(v){return v===null||v===undefined||String(v).trim()===""||typeof v==="boolean"||!Number.isFinite(Number(v))?null:Number(v);}
  function gradeBand(v){const n=number(v);return n===null||n<0||n>100?null:bands.find(b=>n>=b.min)?.key||null;}
  function taskBand(v){return v<=30?"red":v<=69?"orange":v<=84?"yellow":v<=90?"lime":"green";}
  function task(t,config){
    const policy=normalize(config); const id=String(t.taskId||"");
    const cat=String(t.category||"").toLowerCase(); const category=["ww","pt","ta"].includes(cat)?cat:(id.toLowerCase().match(/^(ww|pt|ta)\d+$/)?.[1]||"unknown");
    const missing=t.missing===true||t.completed===false||String(t.status||"").toLowerCase()==="missing";
    const score=number(t.score), max=number(t.maxScore), percent=number(t.scorePercent);
    const sourceBand=String(t.percentageBand||"").toLowerCase();
    const band=missing?"black":score!==null&&max>0?taskBand(Math.round(score/max*100)):percent!==null?taskBand(percent):["red","orange","yellow","lime","green"].includes(sourceBand)?sourceBand:"neutral";
    const out={schemaVersion:6,taskId:id,displayName:String(t.displayName||t.taskName||"Requirement"),category,categoryLabel:String(t.categoryLabel||({ww:"Written Work",pt:"Performance Task",ta:"Term Assessment"}[category]||"Activity")),taskNumber:Number(t.taskNumber)||0,status:missing?"Missing":"Completed",missing,completed:!missing,percentageBand:band};
    if(policy.scores[category]===true&&max>0){out.maxScore=max;out.score=missing?null:score;out.showScore=true;}
    return out;
  }
  function snapshot(source,config,movement){
    const policy=normalize(config); const n=number(source.termGrade);
    const incomplete=String(source.gradeType||"").toLowerCase()==="incomplete"||String(source.gradeStatus||"").toUpperCase()==="INC";
    const band=incomplete?null:gradeBand(n)|| (bands.some(b=>b.key===source.gradeBand)?source.gradeBand:null);
    const out={};
    for(const k of ["studentId","studentIdOriginal","studentAuthEmail","studentUid","fullName","term","section","gradeStatus","gradeType","gradeSource","lastUpdated","colorScale","publishedAt","publishedBy"]) if(source[k]!==undefined)out[k]=source[k];
    out.gradeMode=policy.gradeMode; out.gradeBand=band;
    if(policy.gradeMode==="numeric"&&!incomplete&&n!==null&&n>=0&&n<=100)out.termGrade=n;
    const validMovement=movement && ["improved","declined","unchanged","unavailable"].includes(movement.trend) && [1,2].includes(Number(movement.previousTerm));
    out.gradeMovement=validMovement?{previousTerm:Number(movement.previousTerm),trend:movement.trend}:null;
    out.tasks=(Array.isArray(source.tasks)?source.tasks:[]).map(t=>task(t,policy));
    const missing=out.tasks.filter(t=>t.missing).length;out.summary={total:out.tasks.length,missing,complete:out.tasks.length-missing};
    out.source="e-class-record";out.complianceSchemaVersion=8;
    return out;
  }
  scope.G10GradeVisibility=Object.freeze({normalize,gradeBand,bands,task,snapshot,number});
})(typeof window==="undefined"?globalThis:window);
