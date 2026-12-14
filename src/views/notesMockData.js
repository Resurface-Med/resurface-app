import { RENAL_NOTES } from "./notesMockRenal";
import { RENAL_NOTES_2 } from "./notesMockRenal2";
import { RENAL_NOTES_3 } from "./notesMockRenal3";
import { RENAL_NOTES_4 } from "./notesMockRenal4";
import { PHYS_NOTES } from "./notesMockPhys";
import { PHYS_NOTES_2 } from "./notesMockPhys2";
import { OTHER_NOTES } from "./notesMockOther";
import { SYSTEM_NOTES } from "./notesMockSystems";
import { SYSTEM_NOTES_2 } from "./notesMockSystems2";

const S = (id, title, blocks) => ({ id, title, blocks });

const AKI = {
  block: "Renal",
  group: "Medicine",
  sources: "NICE NG148 and KDIGO 2012",
  key: [
    "Acute kidney injury is a fall in kidney function over hours to days. It shows up as a rise in creatinine, a fall in urine output, or both.",
    "Most cases start before the kidney: the kidney tissue is still able to work, but too little blood is reaching it. The most common setting is a person who is unwell, dry, or both.",
    "The immediate danger is usually [[Hyperkalaemia]], fluid in the lungs, or severe acidosis, rather than the creatinine number itself.",
    "Creatinine lags behind the injury. A normal creatinine on admission does not mean the kidneys are fine if the person has only just become unwell.",
  ],
  sections: [
    S("what", "What it is", [
      { p: "The kidneys filter blood, keep the water and salt the body needs, and pass the rest out as urine. They also clear potassium, acid, and waste such as urea and creatinine. When filtering falls quickly, creatinine rises because less of it is being cleared, potassium can rise, acid can build up, and urine volume often falls." },
      { p: "Creatinine is made by muscle at a fairly steady rate and cleared mostly by filtration. If filtration halves, creatinine does not double at once. It climbs over hours as it accumulates. That is why a person can have a serious fall in kidney function while the first blood test still looks only mildly abnormal, and why the trend matters more than one result." },
      { p: "A baseline creatinine is the person's usual result when well. If none is recorded, look at older blood tests, including those from clinic or another hospital. Judging a rise against a guessed baseline is how a real injury gets missed, and how a long-standing high creatinine gets called acute." },
    ]),
    S("diagnosis", "Diagnosis", [
      { p: "In adults, any one of these is enough to diagnose acute kidney injury:" },
      { ul: [
        "Creatinine up by **26 micromol/L or more within 48 hours**. This catches a fast rise even when the percentage rise is still small.",
        { miss: "q2", text: "Creatinine up by **50% or more within 7 days**. A rise from 80 to 120 micromol/L over five days meets this, because 120 is 50% above 80." },
        "Urine output **below 0.5 ml/kg/hour for more than 6 hours**. For a 70 kg adult that is less than 35 ml an hour, or less than about 210 ml over 6 hours.",
      ] },
      { p: "In children and young people, a fall in eGFR of 25% or more within the past 7 days also counts, and the urine-output rule uses more than 8 hours rather than more than 6. The creatinine rules are otherwise the same." },
      { p: "Urine output needs a reliable measure. A catheter gives an hourly volume. Without one, the history is still useful: not passing urine, passing much less than usual, or passing none overnight. A person can meet the creatinine rule while still passing urine, especially early on, so a normal-looking urine output does not rule it out." },
      { p: "Check the result against the person. A muscular young adult has a higher usual creatinine than a frail older adult, so the same number means different things. Trimethoprim can raise creatinine without a true fall in filtration, because it blocks creatinine secretion in the tubule. The rise is usually modest, and the person is otherwise well. Do not treat that as acute kidney injury without looking at the rest of the picture, and do not ignore a large rise." },
    ]),
    S("staging", "Staging", [
      { p: "KDIGO stages the injury by whichever is worse, the creatinine change or the urine output. Staging describes severity. It does not say what caused it, and treatment still follows the cause and the complications." },
      { table: { head: ["Stage", "Creatinine", "Urine output"], rows: [
        ["1", "1.5 to 1.9 times baseline, or up by 26 micromol/L or more", "Below 0.5 ml/kg/hour for 6 to 12 hours"],
        ["2", "2.0 to 2.9 times baseline", "Below 0.5 ml/kg/hour for 12 hours or more"],
        ["3", "3 times baseline or more, or 354 micromol/L or more, or started on kidney replacement therapy", "Below 0.3 ml/kg/hour for 24 hours or more, or no urine for 12 hours or more"],
      ] } },
      { p: "A rise from 90 to 140 is stage 1, because 140 is about 1.6 times 90 and the rise is more than 26. A rise from 90 to 280 is stage 3, because 280 is more than three times 90. If creatinine suggests stage 1 but the person has passed almost no urine for a day, the stage is 3, because the worse of the two criteria is used." },
    ]),
    S("causes", "Causes", [
      { p: "Causes are grouped by where the problem starts. The group matters because the first treatment is different: restore blood flow, treat damage inside the kidney, or relieve a blockage." },
      { h3: "Before the kidney" },
      { p: "This is the most common group. The kidney is under-perfused, so filtration falls. If blood flow is restored soon enough, function often returns and the kidney tissue itself has not been destroyed." },
      { ul: [
        "**Too little circulating volume.** Vomiting, diarrhoea, bleeding, burns, and poor intake in someone who cannot drink. The person may have a dry mouth, low jugular venous pressure, and a postural fall in blood pressure. Skin turgor is a weak sign in older people.",
        "**Not enough blood leaving the heart.** Heart failure, a large heart attack, or a sudden arrhythmia. The kidneys see a low effective flow even though the body is not short of fluid, and the person may already be overloaded.",
        "**Blood pressure too low for the kidney to filter.** Sepsis widens blood vessels and leaks fluid out of them. Blood pressure can look only slightly low while kidney perfusion is poor.",
        "**Drugs that drop filtration pressure.** An NSAID constricts the vessel that brings blood into the glomerulus. An ACE inhibitor or an ARB relaxes the vessel that takes blood out. Each is often harmless alone. Together, especially with a diuretic and dehydration, they can stop the glomerulus holding its filtration pressure. This is sometimes called the triple whammy: ACE inhibitor or ARB, diuretic, and NSAID.",
      ] },
      { p: "In early under-perfusion the tubules still work. They hold on to sodium and water, so the urine is concentrated and urine sodium is often below 20 mmol/L. This is a clue, not a rule. A diuretic makes the kidney put sodium into the urine, so the number misleads." },
      { h3: "In the kidney" },
      { p: "Here the kidney tissue is damaged. Recovery is slower, and some people do not return to their previous function." },
      { ul: [
        "**Acute tubular necrosis** is the most common injury inside the kidney. Tubule cells are damaged by prolonged low blood flow, or by toxins such as gentamicin, contrast, and myoglobin. Dead cells and debris block tubules. Muddy brown granular casts in the urine support this.",
        "**Acute interstitial nephritis** is inflammation between the tubules, often a drug reaction. Common triggers are penicillins, NSAIDs, and proton pump inhibitors. Fever, rash, and eosinophils in blood or urine may be present, but any one of them can be missing. The drug may have been started days to weeks earlier.",
        "**[[Glomerulonephritis]]** injures the filter itself. Blood and protein in the urine, red cell casts, and often a rash, joint pain, or lung bleeding point this way. It is uncommon compared with under-perfusion, and it is easy to miss if the urine is not looked at.",
        "**[[Rhabdomyolysis]]** releases myoglobin from broken muscle. Myoglobin is toxic to tubules and can block them. The urine may look dark, and creatine kinase is high.",
        "**Blocked small vessels**, as in [[Haemolytic uraemic syndrome]], damage the kidney by cutting its blood supply from the inside and by destroying red cells and platelets.",
      ] },
      { h3: "After the kidney" },
      { p: "Urine is made but cannot drain. Pressure backs up into the kidney and filtration falls. Both kidneys must be blocked, or the only working kidney must be blocked, before creatinine rises from obstruction alone. One blocked kidney with the other working usually does not raise creatinine much, but it still needs treating if it is infected or painful." },
      { ul: [
        "An enlarged prostate, or a blocked urinary catheter, stops urine leaving the bladder. A palpable bladder, dribbling, or a recent history of poor flow is a clue. A catheter that is not draining is checked before more complex causes are chased.",
        "Stones, a pelvic tumour, or enlarged lymph nodes can block one or both ureters.",
        "Retroperitoneal fibrosis can trap the ureters from outside. It is uncommon, and the kidney outline on ultrasound can look less obviously swollen than in a stone.",
      ] },
    ]),
    S("picture", "How it presents", [
      { p: "Many people have no symptom from the kidney injury itself. It is found on blood tests taken because they are unwell for another reason: infection, surgery, heart failure, or a fall with a long lie." },
      { p: "When symptoms do appear, they usually come from the cause or from a complication. Ask about vomiting, diarrhoea, bleeding, fever, breathlessness, chest pain, loin pain, visible blood in the urine, difficulty passing urine, a long period on the floor, and every recent drug, including painkillers bought without a prescription and herbal remedies." },
      { ul: [
        "Confusion, itch, nausea, or a flap of the outstretched hands can come from uraemia, the build-up of waste when the kidneys have almost stopped clearing it.",
        "Breathlessness lying flat, crackles at the lung bases, and swelling suggest fluid overload.",
        "Palpitations, weakness, or ECG changes suggest a high potassium.",
        "A purpuric rash with kidney injury suggests a small-vessel vasculitis or another systemic disease, and needs urgent specialist review.",
      ] },
    ]),
    S("investigations", "Investigations", [
      { ul: [
        { miss: "q5", text: "Urine dip before treatment changes the picture. Blood and protein together, without a urine infection, point towards disease of the glomerulus. Blood alone is common and often means something else: a stone, infection, a catheter, or menstruation. In a catheterised person, blood on the dip tells you very little, because the catheter itself irritates the bladder." },
        "Repeat creatinine, urea, and electrolytes, including potassium and bicarbonate. A venous blood gas gives potassium and acid-base quickly in an unwell person. Confirm an unexpectedly high potassium with a second sample if the first may have been haemolysed, unless the ECG is already abnormal.",
        "Look at previous results. The pattern over days separates an acute rise from [[Chronic kidney disease]].",
        "Full blood count. Anaemia can fit chronic disease, or bleeding. A low platelet count with fragments of red cells suggests a thrombotic microangiopathy such as haemolytic uraemic syndrome.",
        "Creatine kinase if muscle injury is possible: a fall, prolonged immobility, seizures, or severe exertion.",
        "Calcium and phosphate. A very high calcium can itself cause kidney injury. In rhabdomyolysis, calcium is often low early, because it is taken up by damaged muscle.",
        "Urine culture if infection is likely. Infection can cause acute kidney injury through sepsis, and obstruction with infection is an emergency.",
        "Ultrasound of the kidneys and bladder within 24 hours if obstruction is possible: no urine, a pelvic mass, a history of stones, prostate symptoms, or no other clear cause. Hydronephrosis is the swelling of the collecting system behind a blockage. A normal scan does not fully exclude obstruction in the first hours, or when the ureters are trapped rather than blocked inside.",
        "ECG if potassium is high, the person has palpitations, or kidney injury is severe.",
      ] },
      { p: "Specialist tests come after the common causes have been looked for. These include complement, ANCA, anti-GBM antibody, ANA, immunoglobulins, and serum free light chains, chosen from the history. They are not a routine panel for every dehydrated person with a chest infection." },
    ]),
    S("management", "Management", [
      { p: "Treatment follows the cause, the fluid state, and the complications. The same creatinine can need fluids in one person and fluid removal in another." },
      { h3: "Fluids and perfusion" },
      { ul: [
        "If the person is dry, give fluid and reassess. Check pulse, blood pressure, jugular venous pressure, lung bases, urine output, and the fluid balance chart. The first prescription is not the whole treatment. Too little fluid leaves the kidneys under-perfused. Too much, given to someone whose heart or kidneys cannot clear it, causes pulmonary oedema.",
        "If the person is septic, treat the infection and support blood pressure. Kidney perfusion will not recover while shock continues.",
        "If the person is overloaded, do not give a fluid challenge to see what happens. Treat the overload, and treat the heart if that is the cause.",
        "Record intake and output. Weigh the person daily when fluid balance is the main problem and they can be weighed.",
      ] },
      { h3: "Drugs" },
      { p: "Stop or hold drugs that worsen kidney injury or that accumulate when clearance falls. Restart them only when function is recovering and the reason for the drug is still there. See [[Drugs to stop in AKI]] and [[Dosing in renal impairment]]." },
      { ul: [
        "NSAIDs, including ibuprofen bought over the counter.",
        "ACE inhibitors and ARBs, while the person is dry or the creatinine is still rising. They are useful long-term drugs in heart failure and proteinuric kidney disease, which is why they are sometimes wrongly continued through an acute illness.",
        "Diuretics while the person is dry. A diuretic is still used if the problem is fluid overload, so the decision depends on the fluid state, not on the drug name alone.",
        "Metformin, because it accumulates when the kidneys fail and can contribute to lactic acidosis. It is restarted later if kidney function allows.",
        "Gentamicin and other nephrotoxic antibiotics. If an aminoglycoside is still needed, levels and the dose interval are reviewed rather than continued unchanged.",
        "Potassium supplements and potassium-sparing diuretics if potassium is high.",
      ] },
      { h3: "Obstruction" },
      { p: "Relieve a blocked bladder with a catheter, and check that the catheter drains. After a long obstruction, urine output can be very high for a day or more. That is a post-obstructive diuresis. Replace the fluid and salt that is lost, or the person becomes dry and the creatinine rises again for a second reason." },
      { p: "Refer upper-tract obstruction to urology. Do this immediately if there is infection behind the blockage, a blocked single kidney, blockage of both ureters, or complications of the kidney injury caused by the obstruction." },
      { h3: "Complications" },
      { ul: [
        "Treat [[Hyperkalaemia]] as its own emergency if the potassium is high, and especially if the ECG has changed. Calcium protects the heart. Insulin with glucose moves potassium into cells. Neither removes potassium from the body.",
        "Treat pulmonary oedema with oxygen, sitting the person up, and usually a loop diuretic if they still pass urine. If the lungs fill despite this, kidney replacement is needed.",
        "Severe acidosis that is not responding to treatment of the cause is another reason to involve nephrology early.",
      ] },
      { h3: "When to ask for specialist help" },
      { p: "Discuss with nephrology within 24 hours if the cause is unclear, the injury is not responding, there are complications, the stage is 3, the person has a kidney transplant, or they already have chronic kidney disease stage 4 or 5." },
      { p: "Refer immediately for kidney replacement therapy if any of these is not responding to medical treatment: hyperkalaemia, metabolic acidosis, fluid overload, pulmonary oedema, or symptoms of uraemia such as pericarditis or encephalopathy. The decision is based on the person as a whole, not on one urea, creatinine, or potassium value." },
    ]),
    S("marks", "Where marks are lost", [
      { ul: [
        "Calling the most common cause renal, meaning inside the kidney. Most cases are pre-renal: too little effective blood flow to a kidney that can still recover.",
        "Using a 25% rise, or a rise of 26 micromol/L over 7 days. The 26 micromol/L rule is for 48 hours. The 7-day rule is a rise of 50% or more.",
        "Forgetting that ACE inhibitors and ARBs are held in acute kidney injury, even when the person takes them for heart failure.",
        "Giving fluid to everyone. A person with heart failure and wet lungs needs the opposite.",
        "Reading blood on a dip as glomerulonephritis in someone with a catheter, a urine infection, or a stone.",
        "Missing obstruction because the person is also a bit dry. A man with prostate symptoms and a rising creatinine needs the bladder checked.",
        "Treating the creatinine and ignoring the potassium.",
      ] },
    ]),
    S("vs", "AKI or CKD?", [
      { p: "Both show a high creatinine, and a person with chronic kidney disease can also develop an acute injury on top. What separates a first acute illness from long-standing disease is the time course and the signs of a kidney that has been failing for months." },
      { table: { cmp: true, head: ["", "Acute kidney injury", "Chronic kidney disease"], rows: [
        ["Time", "Hours to days", "3 months or more"],
        ["Previous creatinine", "Was nearer the person's normal", "Already high on earlier tests"],
        ["Kidney size on ultrasound", "Usually normal", "Often small, with a thinner cortex"],
        ["Anaemia", "Uncommon unless there is bleeding or another cause", "Common, from low erythropoietin"],
        ["Calcium and phosphate", "Usually unchanged at first", "Phosphate often high, and bone disease may show"],
        ["Symptoms before this illness", "Often none from the kidneys", "May include itch, tiredness, or nocturia, but many people had none"],
      ] } },
      { p: "Small kidneys are strong evidence of chronic disease. Normal-sized kidneys do not prove the disease is acute: diabetic kidney disease and polycystic kidneys can be normal sized or large. Previous blood tests settle more cases than the ultrasound does." },
      { p: "In someone known to have chronic kidney disease and no obvious acute illness, a further rise in creatinine can still be acute kidney injury rather than a quiet worsening of the chronic disease. Look for a new drug, dehydration, infection, or obstruction." },
    ]),
  ],
  said: [
    "The most common cause is often named as disease inside the kidney. In most people it is low perfusion.",
    "ACE inhibitors are often continued in a person who is dry, because they were started for heart failure.",
  ],
  misses: {
    q2: { q: "Which rise in creatinine counts as AKI?", you: "25% within 7 days", right: "50% or more within 7 days" },
    q5: { q: "A catheterised man has blood on his urine dip. What does it tell you?", you: "Glomerulonephritis", right: "Very little: catheters cause it" },
  },
};

export const NOTES = {
  "Acute kidney injury": AKI,
  ...RENAL_NOTES,
  ...RENAL_NOTES_2,
  ...RENAL_NOTES_3,
  ...RENAL_NOTES_4,
  ...PHYS_NOTES,
  ...PHYS_NOTES_2,
  ...OTHER_NOTES,
  ...SYSTEM_NOTES,
  ...SYSTEM_NOTES_2,
};

export function plainNote(text) {
  return String(text || "").replace(/\*\*/g, "").replace(/\[\[|\]\]/g, "");
}

export function searchNotes(query) {
  const q = query.trim().toLowerCase();
  const skip = new Set(["the", "and", "for", "with", "from", "that", "this", "more", "than", "are", "was"]);
  const ws = q.split(/\s+/).filter(w => w.length > 2 && !skip.has(w));
  if (!q) return { lines: [], topics: [] };
  const hit = text => {
    const t = text.toLowerCase();
    if (t.includes(q)) return true;
    return ws.length > 0 && ws.every(w => t.includes(w));
  };
  const lines = [];
  const topics = [];
  for (const [title, note] of Object.entries(NOTES)) {
    if (hit(title)) topics.push([title, note.block, note.group]);
    const add = (sec, text) => {
      const line = plainNote(text);
      if (hit(line) && lines.length < 24) lines.push([title, sec, line]);
    };
    note.key.forEach(t => add("Key points", t));
    for (const s of note.sections) {
      for (const b of s.blocks) {
        if (b.p) add(s.title, b.p);
        if (b.h3) add(s.title, b.h3);
        for (const item of b.ul || []) add(s.title, typeof item === "string" ? item : item.text);
        for (const [a, c] of b.dl || []) add(s.title, `${a}: ${c}`);
        if (b.table) for (const row of b.table.rows) add(s.title, row.join(". "));
      }
    }
  }
  return { lines: lines.slice(0, 16), topics: topics.slice(0, 8) };
}

export function looksLikeQuestion(query) {
  const q = query.trim();
  return /\?$/.test(q) || /^(why|what|how|when|which|who|where|does|do|is|are|can)\b/i.test(q);
}

export function answerFromNotes(query) {
  const skip = new Set(["the", "and", "for", "with", "from", "that", "this", "more", "than", "are", "was", "why", "what", "how", "when", "which", "who", "where", "does", "the", "into", "about"]);
  const ws = query.toLowerCase().replace(/[^a-z0-9%µ ]+/g, " ").split(/\s+/).filter(w => w.length > 2 && !skip.has(w));
  if (!ws.length) return { answer: "", lines: [] };
  const scored = [];
  for (const [title, note] of Object.entries(NOTES)) {
    const add = (sec, text) => {
      const line = plainNote(text);
      const low = line.toLowerCase();
      const score = ws.reduce((n, w) => n + (low.includes(w) ? 1 : 0), 0);
      if (score) scored.push({ score, title, sec, line });
    };
    note.key.forEach(t => add("Key points", t));
    for (const s of note.sections) {
      for (const b of s.blocks) {
        if (b.p) add(s.title, b.p);
        for (const item of b.ul || []) add(s.title, typeof item === "string" ? item : item.text);
        if (b.table) for (const row of b.table.rows) add(s.title, row.join(". "));
      }
    }
  }
  scored.sort((a, b) => b.score - a.score || a.line.length - b.line.length);
  const top = scored[0]?.score || 0;
  const need = Math.max(1, Math.ceil(ws.length / 2));
  const best = scored.filter(x => x.score >= need && x.score >= top - 1).slice(0, 4);
  if (!best.length) return { answer: "", lines: [] };
  const answer = best.filter(x => x.score === top).slice(0, 2).map(x => x.line).join(" ");
  return { answer, lines: best.map(x => [x.title, x.sec, x.line]) };
}
