const S = (id, title, blocks) => ({ id, title, blocks });

export const OTHER_NOTES = {
  "Loop and thiazide diuretics": {
    block: "Renal", group: "Pharmacology", sources: "standard undergraduate pharmacology, BNF adverse effects",
    key: [
      "Diuretics increase urine volume by reducing sodium reabsorption. Water follows the sodium that stays in the tubule.",
      "Loop diuretics block the sodium-potassium-chloride cotransporter in the thick ascending limb. They are the strongest of these drugs, and they are used when fluid needs to be removed quickly, as in pulmonary oedema.",
      "Thiazide diuretics block the sodium-chloride cotransporter in the distal convoluted tubule. They are weaker, and they are used for high blood pressure and for milder fluid retention.",
      "Both cause loss of potassium, and both can lower sodium. Loops can lower calcium. Thiazides reduce calcium loss in the urine, so serum calcium can rise.",
    ],
    sections: [
      S("where", "Where they act", [
        { p: "Sodium is reabsorbed along the nephron by different transporters. A diuretic blocks one of them. The later segments can reabsorb only part of the extra sodium that arrives, so more sodium and water reach the urine. The size of the effect depends on how much sodium that segment normally reabsorbs." },
        { table: { wide: true, head: ["Drug", "Site", "Transporter blocked", "Share of filtered sodium affected"], rows: [
          ["Loop diuretic, such as furosemide or bumetanide", "Thick ascending limb", "Sodium-potassium-chloride cotransporter, NKCC2", "About a quarter, which is why the effect is large"],
          ["Thiazide, such as bendroflumethiazide or indapamide", "Distal convoluted tubule", "Sodium-chloride cotransporter, NCC", "A smaller share, which is why the effect is milder"],
          ["Amiloride", "Collecting duct", "Epithelial sodium channel", "Small, and potassium is spared"],
          ["Spironolactone", "Collecting duct", "Aldosterone receptor", "Small, and potassium is spared"],
        ] } },
        { p: "The names of the transporters are less important than the site and the consequence. Blocking the ascending limb removes the salt pump that also helps concentrate urine, and it wastes potassium and calcium. Blocking the distal tubule wastes potassium and keeps calcium." },
      ]),
      S("loop", "Loop diuretics", [
        { p: "Furosemide, bumetanide, and torasemide reach the tubule fluid and block NKCC2 from the lumen side. Sodium, potassium, and chloride stay in the tubule. The medulla becomes less salty, so the kidney cannot concentrate urine well, and a large volume of urine is passed. The effect starts within minutes when given intravenously, which is why intravenous furosemide is used in acute pulmonary oedema." },
        { p: "They still work when the filtration rate is low, which thiazides do less well. A higher dose may be needed in kidney impairment, because less drug reaches the tubule." },
        { h3: "Uses" },
        { ul: [
          "Acute pulmonary oedema, where removing fluid and dilating veins reduces the fluid in the lungs. Intravenous furosemide also dilates veins before the diuresis starts.",
          "Fluid overload in heart failure, kidney disease, and some liver disease with ascites, often with spironolactone in liver disease and in heart failure.",
          "Severe high blood pressure with fluid retention, and oedema that a thiazide has not controlled.",
          "Hypercalcaemia, after fluid has been replaced. The loop diuretic increases calcium loss. It is not given first, because a dry person should not be diuresed further.",
        ] },
        { h3: "Adverse effects" },
        { ul: [
          "**Low potassium**, because more sodium reaches the collecting duct and potassium secretion rises. Low potassium causes weakness and arrhythmias.",
          "**Low sodium**, especially if the person drinks a lot of water while taking the drug.",
          "**Low magnesium**, with long use.",
          "**Low calcium**, because calcium reabsorption in the thick ascending limb depends on the electrical gradient that the blocked transporter helps create.",
          "**Low blood pressure** and a fall in kidney perfusion if too much fluid is removed.",
          "**High urate**, because volume depletion increases urate reabsorption. Gout can be triggered.",
          "**High glucose** and worse glucose tolerance, less often than with thiazides.",
          "**Hearing loss**, usually temporary, with high intravenous doses given quickly, or with other ototoxic drugs such as gentamicin.",
          "**Metabolic alkalosis**, because fluid and potassium loss increase hydrogen ion secretion.",
        ] },
      ]),
      S("thiazide", "Thiazide diuretics", [
        { p: "Bendroflumethiazide, hydrochlorothiazide, and the related drug indapamide block sodium and chloride reabsorption in the distal convoluted tubule. More sodium reaches the collecting duct, so urine volume rises and potassium is lost. The effect on blood pressure continues after the first diuresis, because vessels become less responsive and peripheral resistance falls. That lasting effect is why a low dose is used for hypertension." },
        { p: "Thiazides are less effective when eGFR is below about 30 ml/min/1.73 m², because less drug reaches the tubule and less sodium is filtered. A loop diuretic is then preferred if the aim is to remove fluid. Metolazone is a thiazide-like drug that still works at lower filtration rates and is sometimes added to a loop diuretic for resistant oedema, with close checks of sodium and potassium." },
        { h3: "Uses" },
        { ul: [
          "High blood pressure, often at a low dose.",
          "Mild heart failure oedema, though a loop diuretic is preferred when congestion is marked.",
          "Prevention of calcium stones in a person who loses too much calcium in the urine, because thiazides reduce urinary calcium.",
          "Nephrogenic diabetes insipidus, where a thiazide can reduce urine volume. The mechanism is that mild volume depletion increases sodium and water reabsorption in the proximal tubule, so less fluid reaches the collecting duct.",
        ] },
        { h3: "Adverse effects" },
        { ul: [
          "**Low potassium**, by the same distal mechanism as loops.",
          "**Low sodium**, which can be marked, especially in older people, and can cause confusion.",
          "**High calcium**, because distal calcium reabsorption increases. This can reveal primary hyperparathyroidism.",
          "**High urate** and gout.",
          "**High glucose**, and a rise in lipids with higher doses.",
          "**Metabolic alkalosis**.",
          "**Erectile dysfunction**, which is asked about because it affects adherence.",
          "Photosensitivity, and rarely pancreatitis or blood count changes.",
        ] },
      ]),
      S("checks", "What to check", [
        { ul: [
          "Sodium, potassium, and creatinine before starting, and after starting or changing the dose. Potassium and sodium are the early problems. Creatinine rises if the person becomes dry.",
          "Blood pressure and weight, if the aim is fluid loss. Daily weight is a better guide to fluid than one day's urine volume.",
          "Urate if gout develops, and glucose if diabetes is present or likely.",
          "Calcium if a thiazide is continued long term, or if symptoms of high calcium appear.",
        ] },
        { p: "A potassium-sparing diuretic, or an ACE inhibitor, may be used with a loop or thiazide when potassium is falling. The combination can also cause a high potassium, so the checks continue. Potassium supplements are an alternative when a potassium-sparing drug is not suitable." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Swapping the sites. Loops act in the thick ascending limb. Thiazides act in the distal convoluted tubule.",
          "Saying thiazides lower calcium. They raise it. Loops lower it.",
          "Using a thiazide as the first choice to clear pulmonary oedema. A loop diuretic is the drug for rapid fluid removal.",
          "Forgetting that both lower potassium, and that spironolactone and amiloride spare it.",
          "Giving a loop diuretic for hypercalcaemia before the person has been rehydrated.",
          "Expecting a thiazide to work well when filtration is severely reduced.",
          "Missing gout as a consequence of the rise in urate.",
        ] },
      ]),
      S("vs", "Loop or thiazide?", [
        { table: { cmp: true, head: ["", "Loop diuretic", "Thiazide"], rows: [
          ["Site", "Thick ascending limb", "Distal convoluted tubule"],
          ["Strength", "Strong", "Milder"],
          ["Typical use", "Pulmonary oedema, marked fluid overload", "Hypertension, milder oedema"],
          ["Calcium", "Urine loss rises, serum calcium can fall", "Urine loss falls, serum calcium can rise"],
          ["Low filtration", "Still works, dose may need to rise", "Works poorly below about 30 ml/min/1.73 m²"],
          ["Potassium", "Falls", "Falls"],
          ["Hearing", "Can be affected at high intravenous dose", "Not a typical effect"],
        ] } },
      ]),
    ],
    said: [
      "The sites of loop and thiazide diuretics are often swapped.",
      "Thiazides are often said to lower calcium, which is the loop effect.",
    ],
  },

  "Drugs to stop in AKI": {
    block: "Renal", group: "Pharmacology", sources: "NICE NG148 and standard medicines teaching",
    key: [
      "In acute kidney injury, stop or hold drugs that reduce kidney blood flow, drugs that damage the kidney, and drugs that build up when clearance falls.",
      "The common holds are NSAIDs, ACE inhibitors, ARBs, diuretics when the person is dry, metformin, and nephrotoxic antibiotics such as gentamicin.",
      "A drug is not stopped only because the creatinine is high. The fluid state and the reason for the drug decide some of them, especially diuretics.",
      "Restart a held drug when kidney function is recovering and the person is no longer dry or unstable, and only if it is still needed.",
    ],
    sections: [
      S("why", "Why drugs matter here", [
        { p: "A kidney that is short of blood flow, blocked, or already injured has less reserve. A drug that is safe on a well day can then tip filtration down, or can accumulate and cause harm elsewhere. Reviewing the drug chart is part of treating [[Acute kidney injury]], not an optional extra after the fluids." },
        { p: "The person may also be taking painkillers bought without a prescription. Ibuprofen and naproxen are NSAIDs, and they count even if they are not on the hospital chart." },
      ]),
      S("flow", "Drugs that drop kidney blood flow", [
        { h3: "NSAIDs" },
        { p: "Prostaglandins dilate the afferent arteriole. That dilation helps keep blood entering the glomerulus when perfusion is already low, as in dehydration, heart failure, or sepsis. An NSAID blocks prostaglandin production, the afferent arteriole constricts, and filtration falls. Stop NSAIDs in acute kidney injury. Paracetamol is the usual painkiller instead, at a dose adjusted for the person." },
        { h3: "ACE inhibitors and ARBs" },
        { p: "Angiotensin II constricts the efferent arteriole and holds filtration pressure up when kidney blood flow is low. An ACE inhibitor or an ARB removes that constriction, filtration pressure falls, and creatinine rises. Hold these drugs while the person is dry, septic, or still losing kidney function. They are useful long-term drugs in heart failure and proteinuric kidney disease, which is why they are sometimes continued when they should be held. Restart them once the person is stable and the creatinine is recovering, with creatinine and potassium checked after the restart." },
        { h3: "The combination" },
        { p: "An ACE inhibitor or ARB, a diuretic, and an NSAID together are especially likely to cause acute kidney injury during an illness. The diuretic reduces volume, and the other two drugs remove the two compensations that protect filtration. If all three are present, each is reviewed, and the NSAID is stopped." },
        { h3: "Diuretics" },
        { p: "A diuretic is held when the person is dry, because it removes more fluid and worsens perfusion. A diuretic is not held just because the creatinine is high. If the problem is fluid overload, a loop diuretic may be the treatment. The decision follows the fluid state." },
      ]),
      S("toxic", "Drugs that injure the kidney", [
        { ul: [
          "**Gentamicin and other aminoglycosides** are taken up by proximal tubule cells and cause acute tubular necrosis. If an aminoglycoside is still required, the dose and the interval are set by levels and kidney function, and the course is kept as short as possible. It is not continued at the usual interval while creatinine is rising.",
          "**Vancomycin** can injure the kidney, and the risk rises when the level is high or when it is combined with another nephrotoxic drug. Levels guide dosing.",
          "**Amphotericin** causes kidney injury and potassium and magnesium loss.",
          "**Contrast** used in imaging can worsen kidney injury, especially if the person is dry. The scan is not withheld when it is needed for the diagnosis, but the person is hydrated when that is safe, and the need for contrast is weighed against the risk.",
          "**Ciclosporin and tacrolimus** constrict kidney vessels and can cause acute injury when the level is high. Levels are checked rather than the drug being stopped without a plan, because stopping immunosuppression risks rejection in a transplant.",
          "**Aciclovir**, given intravenously, can form crystals in the tubules, especially if the person is dry or the infusion is fast. Hydration and a dose matched to kidney function reduce this.",
        ] },
      ]),
      S("build", "Drugs that build up when clearance falls", [
        { ul: [
          "**Metformin** is cleared by the kidney. If it accumulates, it can contribute to lactic acidosis, especially with tissue hypoxia. Hold it in acute kidney injury, and restart when kidney function has recovered enough for it.",
          "**Opioids** such as morphine have active metabolites that the kidney clears. They can accumulate and cause prolonged drowsiness and slow breathing. The dose or the drug is reviewed.",
          "**Gabapentin and pregabalin** are cleared by the kidney and cause confusion and drowsiness if they accumulate.",
          "**Lithium** is cleared by the kidney. A falling filtration rate raises the level, and a high level is toxic. NSAIDs, ACE inhibitors, and dehydration also raise lithium. The level is checked, and the dose is held or reduced.",
          "**Digoxin** clearance falls, and a high level causes nausea, confusion, and arrhythmias. Low potassium, which can occur with diuretics, increases digoxin toxicity.",
          "**Potassium supplements, spironolactone, amiloride, and trimethoprim** are stopped or held when potassium is high. See [[Hyperkalaemia]].",
          "**Sulfonylureas** can cause prolonged hypoglycaemia when clearance falls.",
          "**Direct oral anticoagulants** are cleared partly by the kidney, and the dose or the choice of drug depends on kidney function. They are reviewed rather than left unchanged.",
        ] },
      ]),
      S("keep", "What not to stop without thinking", [
        { ul: [
          "Insulin is adjusted, not simply stopped, because illness and falling intake change the dose, and stopping it in a person who needs it causes hyperglycaemia.",
          "Antiepileptic drugs are continued, with the dose reviewed if the drug is renally cleared.",
          "Steroids and other drugs that cause harm if stopped suddenly are continued unless there is a separate reason to stop.",
          "Antibiotics needed for sepsis are continued, because untreated infection keeps the kidney injury going. The choice and the dose are matched to kidney function.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Continuing an ACE inhibitor because it was prescribed for heart failure, while the person is dry and the creatinine is rising.",
          "Forgetting over-the-counter ibuprofen.",
          "Stopping a diuretic in fluid overload, or continuing it in dehydration.",
          "Continuing metformin through acute kidney injury.",
          "Continuing gentamicin at the usual interval while kidney function is falling.",
          "Stopping every regular drug, including ones whose sudden withdrawal causes harm.",
          "Restarting held drugs before the person is eating, drinking, and recovering.",
        ] },
      ]),
      S("vs", "Hold, or keep with a changed dose?", [
        { table: { cmp: true, head: ["Drug", "Usual action in AKI", "Why"], rows: [
          ["NSAID", "Stop", "Constricts the afferent arteriole"],
          ["ACE inhibitor or ARB", "Hold while unstable", "Removes efferent constriction"],
          ["Diuretic", "Hold if dry; keep if overloaded", "The fluid state decides"],
          ["Metformin", "Hold", "Accumulates, lactic acidosis risk"],
          ["Gentamicin", "Avoid, or dose by levels", "Toxic to tubules"],
          ["Antibiotic for sepsis", "Continue, adjust the dose", "The infection is driving the injury"],
        ] } },
      ]),
    ],
    said: [
      "ACE inhibitors are often continued through acute kidney injury because of the original heart failure indication.",
      "Diuretics are often stopped or continued without looking at whether the person is dry or overloaded.",
    ],
  },

  "Dosing in renal impairment": {
    block: "Renal", group: "Pharmacology", sources: "standard undergraduate pharmacology and BNF principles",
    key: [
      "If a drug, or its active metabolite, is cleared by the kidney, a low filtration rate lets it accumulate unless the dose is reduced.",
      "Reduce the dose, lengthen the interval, or both. The choice depends on whether the peak level or the total exposure matters most.",
      "Creatinine clearance, calculated from age, weight, sex, and creatinine, is the measure usually used for drug dosing. eGFR is used for staging kidney disease and is not always the same number.",
      "Loading doses are often unchanged, because they fill the volume of distribution. Maintenance doses are the ones that change.",
      "A drug that is cleared by the liver may still need care if kidney failure changes protein binding, fluid balance, or the effect of the drug.",
    ],
    sections: [
      S("why", "Why the dose changes", [
        { p: "Clearance is the volume of plasma cleared of a drug in a unit of time. If kidney clearance falls and the dose stays the same, the drug leaves more slowly, the half-life lengthens, and the steady level rises. For a drug with a narrow gap between a useful level and a toxic level, that rise causes harm." },
        { p: "Half-life is the time for the plasma level to fall by half. It lengthens when clearance falls, unless the volume of distribution also changes. Steady state takes about five half-lives. If the half-life has doubled, the new steady state takes twice as long to arrive, so a level checked too early can look acceptable and then rise further." },
        { p: "Not every drug needs a change. If the liver clears it, and the inactive products are passed in the urine, a lower filtration rate may not raise the active drug. The metabolites can still accumulate, and some metabolites are active or toxic. Morphine is the usual example: it is processed in the liver, and its active metabolites are cleared by the kidney and accumulate in kidney failure." },
      ]),
      S("measure", "Which kidney measure to use", [
        { p: "Most dosing tables use creatinine clearance estimated with the Cockcroft–Gault equation. It uses age, weight, sex, and serum creatinine, and it gives a result in ml/min. It is not adjusted to body surface area." },
        { p: "eGFR is reported in ml/min/1.73 m². It is the right measure for staging [[Chronic kidney disease]]. For a very large or very small person, it can differ from the clearance the drug will actually see, because the drug is handled by the person's kidneys, not by kidneys scaled to a standard body size. Follow the dosing guidance for that drug. Some newer guidance uses eGFR, so the named measure in the reference matters." },
        { p: "Both measures are unreliable when creatinine is changing quickly, as in [[Acute kidney injury]]. A dose calculated from a creatinine that is still rising will be wrong a few hours later. In acute illness the dose is reviewed as the creatinine moves, and drugs with levels, such as gentamicin and vancomycin, are dosed by the measured level." },
        { p: "Creatinine depends on muscle. A frail person with little muscle can have a creatinine that looks acceptable while clearance is low. Dosing from the number alone, without age, weight, and the person's build, overestimates clearance in that person." },
      ]),
      S("how", "How the dose is changed", [
        { ul: [
          "**Reduce each dose** and keep the interval. The peaks are lower. This suits a drug whose effect follows the average level more than a high peak.",
          "**Lengthen the interval** and keep the dose. The peak stays similar, and the drug has longer to leave before the next dose. This suits some antibiotics whose effect depends on reaching a peak, and it is used for gentamicin when the level or the kidney function requires it.",
          "**Do both**, when the guidance for that drug says so.",
          "**Avoid the drug** when a safer alternative exists, especially if the drug is nephrotoxic or the accumulation is dangerous. Nitrofurantoin is avoided when eGFR is low, because it does not reach the urine in useful amounts and adverse effects are more likely.",
        ] },
        { p: "A loading dose depends mainly on the volume of distribution, not on clearance. It is often given unchanged, so that the useful level is reached at once. The maintenance dose is then reduced. If the volume of distribution is also changed, as in severe fluid overload or low albumin, the loading dose may need thought as well, but the usual teaching point is that maintenance changes first." },
      ]),
      S("examples", "Drugs where this matters", [
        { table: { wide: true, head: ["Drug", "What happens if the dose is not changed", "What is usually done"], rows: [
          ["Gentamicin", "Levels rise, and the kidney and hearing are injured further", "Interval lengthened, and levels measured"],
          ["Vancomycin", "Levels rise, with kidney injury and hearing risk", "Dose by levels and kidney function"],
          ["Digoxin", "Level rises, with nausea, confusion, and arrhythmias", "Lower maintenance dose, and check the level"],
          ["Lithium", "Level rises, with tremor, confusion, and kidney effects", "Lower dose, and check the level"],
          ["Metformin", "Accumulates, with a risk of lactic acidosis", "Reduce the dose as filtration falls, and stop if filtration is severely reduced or unstable"],
          ["Morphine", "Active metabolites accumulate, with prolonged sedation", "Reduce the dose, or choose an alternative"],
          ["Gabapentin", "Accumulates, with drowsiness and confusion", "Reduce the dose"],
          ["Enoxaparin", "Anticoagulant effect accumulates, with bleeding", "Reduce the treatment dose when clearance is low"],
          ["Allopurinol", "Adverse effects more likely", "Start at a lower dose"],
          ["Nitrofurantoin", "Does not work well, and is more toxic", "Avoid when eGFR is low"],
        ] } },
        { p: "The table is for the principle, not a dosing chart. The actual dose comes from the current reference for that drug and that degree of impairment." },
      ]),
      S("dialysis", "Dialysis and other changes", [
        { p: "Dialysis removes some drugs and not others. A drug that is small, not tightly bound to protein, and spread through body water is more likely to be removed. A drug that is removed may need a dose after the session, so that the level does not fall too low. A drug that is not removed still needs the reduced kidney dose. The timing is part of the prescription for that drug." },
        { p: "Kidney impairment changes more than clearance. Fluid overload changes distribution. Low albumin leaves more of a highly bound drug free to act. Uraemia can make the brain more sensitive to sedatives and opioids. Potassium-raising drugs are more likely to cause hyperkalaemia. These effects are why the dose review looks at the person, not only at the clearance." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Reducing the loading dose automatically, and leaving the maintenance dose unchanged.",
          "Using eGFR and creatinine clearance as if they were always the same number.",
          "Calculating a stable dose from a creatinine that is still rising.",
          "Assuming a liver-metabolised drug is always safe. Morphine metabolites accumulate.",
          "Forgetting that a low creatinine in a person with little muscle can hide poor clearance.",
          "Giving the next dose of a renally cleared drug at the usual interval when levels are needed.",
          "Missing bleeding risk when a renally cleared anticoagulant is continued at the full dose.",
        ] },
      ]),
      S("vs", "Loading and maintenance", [
        { table: { cmp: true, head: ["", "Loading dose", "Maintenance dose"], rows: [
          ["What it depends on", "Volume of distribution", "Clearance"],
          ["In kidney impairment", "Often unchanged", "Often reduced, or the interval lengthened"],
          ["Purpose", "Reach a useful level promptly", "Keep the level in range as the drug is cleared"],
        ] } },
      ]),
    ],
    said: [
      "The loading dose is often reduced, and the maintenance dose left as it was.",
      "Morphine is often treated as safe because the liver metabolises it.",
    ],
  },
};
