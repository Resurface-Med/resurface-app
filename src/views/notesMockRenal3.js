const S = (id, title, blocks) => ({ id, title, blocks });

export const RENAL_NOTES_3 = {
  "Dialysis": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching, with AKI referral points from NICE NG148",
    key: [
      "Dialysis clears waste, potassium, acid, and extra water when the kidneys cannot do it well enough to keep the person safe.",
      "It does not replace every job of the kidney. It does not make erythropoietin or activate vitamin D, so those still need treatment.",
      "Haemodialysis passes blood past a membrane. Peritoneal dialysis uses the lining of the abdomen as the membrane.",
      "In acute kidney injury, dialysis is started for complications that medical treatment has not controlled, not because the creatinine has crossed one number.",
    ],
    sections: [
      S("what", "What it does", [
        { p: "A dialysis membrane has blood, or body fluid, on one side and dialysis fluid on the other. Small molecules move down their concentration gradient. Urea, creatinine, and potassium move out of the blood because the dialysis fluid contains little or none of them. Bicarbonate moves into the blood, which corrects acidosis. Larger proteins and blood cells stay behind, because they cannot cross the membrane." },
        { p: "Water is removed by a pressure difference, called ultrafiltration. In haemodialysis the machine sets that pressure. In peritoneal dialysis the glucose in the fluid draws water across the peritoneum by osmosis. Removing fluid treats overload. Removing too much, or too fast, drops blood pressure and can leave the person cramped and dizzy." },
      ]),
      S("when", "When it is used", [
        { p: "In acute kidney injury, refer immediately for kidney replacement therapy if any of these is not responding to medical treatment: hyperkalaemia, metabolic acidosis, fluid overload, pulmonary oedema, or symptoms of uraemia such as pericarditis or encephalopathy. The decision follows the person, not an isolated urea, creatinine, or potassium." },
        { p: "Some poisons are cleared by dialysis, including severe lithium, salicylate, and ethylene glycol poisoning, when the level and the person's condition meet the criteria. That decision is made with a poisons service and nephrology." },
        { p: "In chronic kidney disease, dialysis is planned when kidney failure causes symptoms, fluid that cannot be controlled, potassium or acid that cannot be controlled, or a decline that has reached the point agreed with the person. Planning starts earlier, so that access is ready and the person has chosen the method if they can." },
      ]),
      S("haemo", "Haemodialysis", [
        { p: "Blood is taken from the circulation, pumped through a dialyser, and returned. Flow has to be high, so a vein alone is not enough for regular treatment. Access is one of three kinds:" },
        { ul: [
          "**An arteriovenous fistula** joins an artery to a vein, usually in the forearm or upper arm. Over weeks the vein thickens and enlarges, so needles can be placed for each session. A working fistula has a thrill, a buzzing felt over it, and a bruit, a sound heard with a stethoscope. Loss of the thrill suggests the fistula has clotted. Blood pressure cuffs and blood samples are avoided on that arm, because pressure and puncture damage the vessel.",
          "**An arteriovenous graft** uses a synthetic tube between artery and vein when a fistula cannot be made. It can be used sooner, and it blocks and infects more often than a fistula.",
          "**A central venous catheter**, often in the internal jugular vein, is used when dialysis is needed before a fistula is ready, or in acute illness. It infects and blocks more readily, and it is not the preferred long-term access.",
        ] },
        { p: "A session usually lasts about 4 hours, three times a week, for long-term treatment. Acute treatment may be daily or continuous, depending on how unstable the person is. Continuous treatment removes fluid more slowly and suits someone whose blood pressure will not tolerate a fast session." },
        { p: "Problems during a session include low blood pressure, cramps, bleeding from the access, and reactions to the circuit. Problems over time include infection of a line, clotting of a fistula, and a high potassium again before the next session, which is why diet, fluid, and the gap between sessions matter. Fluid, salt, and potassium are limited between sessions, because nothing is being cleared until the next one." },
      ]),
      S("peritoneal", "Peritoneal dialysis", [
        { p: "A catheter is placed into the peritoneal cavity. Dialysis fluid is run in, left for a dwell time, and drained. Waste moves from blood in the peritoneal capillaries into the fluid. The person can do this at home." },
        { ul: [
          "Continuous ambulatory peritoneal dialysis uses several exchanges during the day, done by hand.",
          "Automated peritoneal dialysis uses a machine overnight, while the person sleeps.",
        ] },
        { p: "The main serious complication is peritonitis. The fluid drained from the abdomen becomes cloudy, and the person may have abdominal pain and fever. The fluid is sent for a white cell count and culture, and antibiotics are started, often given into the peritoneal fluid. Repeated infection can scar the membrane and end this method of dialysis." },
        { p: "Other problems are infection at the catheter exit site, hernia from the pressure of the fluid, poor drainage, and high glucose absorption from the fluid, which can raise weight and blood glucose. Peritoneal dialysis is less suitable after major abdominal surgery with adhesions, because fluid cannot spread over the membrane." },
      ]),
      S("choice", "Choosing and living with it", [
        { p: "The choice depends on the person's health, home, eyesight and hand function, support, and preference. Haemodialysis needs travel to a unit unless home haemodialysis is set up. Peritoneal dialysis keeps more independence and needs space, cleanliness, and the ability to do the exchanges or to have help." },
        { p: "Neither method cures the kidney disease. Transplant, when it is possible, replaces more of the kidney's work. See [[Kidney transplant]]. Some people choose conservative care without dialysis, especially when dialysis would add burden without a meaningful gain. That is a planned medical decision, with symptom control, not the same as stopping all treatment." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Starting dialysis in acute kidney injury because creatinine is high, rather than because a complication is not responding.",
          "Saying dialysis replaces hormone functions of the kidney. Anaemia and bone disease still need treatment.",
          "Taking blood pressure or blood from the fistula arm.",
          "Ignoring a lost thrill over a fistula.",
          "Calling cloudy drained fluid a minor problem. It is peritonitis until shown otherwise.",
          "Forgetting that potassium and fluid rise between haemodialysis sessions.",
        ] },
      ]),
      S("vs", "Haemodialysis or peritoneal dialysis", [
        { table: { cmp: true, head: ["", "Haemodialysis", "Peritoneal dialysis"], rows: [
          ["Membrane", "Artificial membrane in the dialyser", "The peritoneum"],
          ["Where", "Usually a hospital or satellite unit", "Usually at home"],
          ["Access", "Fistula, graft, or central line", "Catheter into the abdomen"],
          ["Fluid removal", "Pressure set by the machine", "Glucose in the fluid draws water across"],
          ["Main infection risk", "Line infection, and access infection", "Peritonitis, and exit-site infection"],
          ["Timing", "Usually three sessions a week", "Daily exchanges, or overnight on a machine"],
        ] } },
      ]),
    ],
    said: [
      "Dialysis is often started, in answers, at a set creatinine rather than for an uncontrolled complication.",
      "Hormone functions are often assumed to be replaced by the machine.",
    ],
  },

  "Kidney transplant": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching",
    key: [
      "A kidney transplant is the treatment that most fully replaces kidney function, when the person is fit enough for surgery and for the drugs that prevent rejection.",
      "The donor kidney is usually placed in the iliac fossa, not in the loin, and joined to the iliac vessels and the bladder. The person's own kidneys are usually left in place.",
      "Rejection is the immune system attacking the graft. Drugs that suppress that response are needed for as long as the kidney is meant to work.",
      "A rising creatinine after transplant can be rejection, infection, a blocked ureter, a leak of urine, drug toxicity, or a problem with the blood supply. It is investigated, not assumed to be rejection.",
    ],
    sections: [
      S("what", "What is done", [
        { p: "A kidney from a living donor or a deceased donor is transplanted into a person whose own kidneys have failed, or are close to failing. A living donor kidney usually works at once. A deceased donor kidney may take days to start, and dialysis may be needed in that time. This delay is called delayed graft function, and it is more common after a longer period without blood supply before the transplant." },
        { p: "The graft sits in the iliac fossa, in front of the pelvic brim, so it can be felt and scanned easily and the vessels are close. The renal artery is joined to an iliac artery, the renal vein to an iliac vein, and the ureter to the bladder. Because the new ureter is short, urine can sometimes reflux toward the graft. The native kidneys stay unless there is a reason to remove them, such as infection, stones with infection, or very large polycystic kidneys that leave no room." },
        { p: "Blood group compatibility is required. HLA matching is checked, and a crossmatch looks for antibodies in the recipient that would attack the donor kidney immediately. A positive crossmatch means those antibodies are already present, and the transplant is not done with that kidney." },
      ]),
      S("rejection", "Rejection", [
        { p: "Rejection is named by timing and by the part of the immune system involved." },
        { ul: [
          "**Hyperacute rejection** happens within minutes to hours. Pre-formed antibodies attack the graft vessels, the kidney clots, and it fails on the table or soon after. Crossmatching is what prevents this. The kidney is lost.",
          "**Acute T-cell rejection** is a cellular attack, most often in the first weeks to months, though it can occur later if immunosuppression falls. Lymphocytes enter the graft and inflame tubules. Creatinine rises. The graft may be tender, and the person may have a fever, but modern immunosuppression often hides these signs, so the creatinine is the clue.",
          "**Acute antibody-mediated rejection** is caused by antibodies against the graft, often against HLA antigens. It damages the small vessels. Donor-specific antibodies in the blood, and C4d staining on biopsy, support it.",
          "**Chronic rejection** develops over months to years. Vessels narrow, the graft scars, and function declines slowly. It is a major cause of late graft loss.",
        ] },
        { p: "Acute rejection is confirmed by biopsy when it is safe, because infection and drug toxicity can look similar on blood tests. Acute T-cell rejection is treated by increasing immunosuppression, often with high-dose corticosteroids. Antibody-mediated rejection is treated by removing or blocking antibodies, which may include plasma exchange, and by further immunosuppression." },
      ]),
      S("drugs", "Immunosuppression", [
        { p: "Most regimens combine drugs, so that each can be used at a lower dose. The exact combination varies. The classes and their main harms are the examinable part." },
        { ul: [
          "**A calcineurin inhibitor**, tacrolimus more often than ciclosporin, blocks the signal that activates T cells. Both can damage the kidney, which is called calcineurin-inhibitor nephrotoxicity, and both have a narrow range between too little and too much. Levels are measured in the blood. Tacrolimus can cause tremor, high glucose, and high potassium. Ciclosporin can cause gum overgrowth, extra hair, high blood pressure, and high lipids. Both interact with many drugs, including some antibiotics and antifungals, which can push the level into the toxic range or drop it and allow rejection.",
          "**An antiproliferative drug**, mycophenolate or azathioprine, slows the making of new lymphocytes. Mycophenolate commonly causes diarrhoea. Azathioprine can suppress the bone marrow. Azathioprine is broken down by an enzyme called TPMT, and a low TPMT level raises the risk of severe marrow suppression, so the level is checked before starting.",
          "**Corticosteroids** reduce inflammation and the immune response. Early high doses cause the usual steroid harms: high glucose, thin skin, mood change, and infection risk. The dose is reduced after the early period if the graft is stable.",
        ] },
        { p: "Induction treatment, given around the operation, may use a stronger antibody drug to reduce early rejection in people at higher risk. The daily drugs then continue long term. Missing doses is a common cause of late rejection." },
      ]),
      S("complications", "Other complications", [
        { ul: [
          "**Infection**, because the immune response is suppressed. Early infections include wound, urine, and chest infection. CMV can reactivate or arrive with the donor kidney, often in the first months, and can cause fever, low white cells, hepatitis, pneumonitis, or colitis. Opportunist infection, including Pneumocystis pneumonia, is prevented with prophylaxis in the early months.",
          "**Surgical problems.** Bleeding, thrombosis of the artery or vein, narrowing of the artery later, urine leak from the join to the bladder, and narrowing of the ureter. A urine leak or a blocked ureter can raise creatinine and needs imaging, often with ultrasound first.",
          "**Drug toxicity.** A high tacrolimus level can raise creatinine by narrowing the vessels that supply the graft. The level distinguishes this from rejection when the picture is otherwise similar, and biopsy settles doubt.",
          "**Recurrence** of the original kidney disease in the graft. Focal segmental glomerulosclerosis can recur, sometimes quickly.",
          "**Cancer** over years, because immune surveillance is reduced. Skin cancer is more common, so sun protection matters. Post-transplant lymphoproliferative disease is linked to Epstein–Barr virus.",
          "**Cardiovascular disease**, high blood pressure, diabetes after transplant, and bone disease, from the drugs and from the years of kidney failure before.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Placing the graft in the loin as a routine. It is placed in the iliac fossa.",
          "Assuming the native kidneys are removed.",
          "Calling every creatinine rise rejection. Obstruction, leak, infection, dehydration, and drug toxicity also raise it.",
          "Forgetting that hyperacute rejection is antibody-mediated and happens within hours.",
          "Missing a drug interaction that changes the calcineurin-inhibitor level.",
          "Giving azathioprine without knowing the TPMT status when the question is about marrow suppression.",
        ] },
      ]),
      S("vs", "Rejection or toxicity?", [
        { table: { cmp: true, head: ["", "Acute rejection", "Calcineurin-inhibitor toxicity"], rows: [
          ["Cause", "Immune attack on the graft", "A drug level that is too high for that person"],
          ["Drug level", "May be low, if doses were missed", "Often high"],
          ["Timing", "Often weeks to months, or after doses are missed", "Any time the level rises, including after an interacting drug"],
          ["Biopsy", "Lymphocytes in tubules, or vessel injury if antibody-mediated", "Changes of toxicity, without the pattern of rejection"],
          ["Treatment", "Increase immunosuppression", "Reduce the dose, and review interacting drugs"],
        ] } },
      ]),
    ],
    said: [
      "A rising creatinine after transplant is often answered as rejection without the other causes.",
      "The graft is often placed in the loin in descriptions.",
    ],
  },

  "Renal tubular acidosis": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching",
    key: [
      "Renal tubular acidosis is a normal anion gap acidosis caused by the kidney failing to handle acid or bicarbonate, while filtration is often nearly normal.",
      "The anion gap is normal because the lost bicarbonate is balanced by a rise in chloride. This is a hyperchloraemic acidosis.",
      "Type 1 cannot acidify the urine in the distal tubule. Urine pH stays above about 5.5, and potassium is low.",
      "Type 2 cannot reclaim bicarbonate in the proximal tubule. Once plasma bicarbonate has fallen, the distal tubule can still acidify the urine. Potassium is low.",
      "Type 4 is low aldosterone, or a tubule that does not respond to it. Potassium is high, which separates it from types 1 and 2.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "The body makes acid every day from food and metabolism. The kidney clears that acid and keeps the blood bicarbonate steady. Two jobs do most of this. The proximal tubule reabsorbs almost all the filtered bicarbonate. The distal tubule and collecting duct then secrete the remaining acid load, mainly as hydrogen ions bound to ammonia and phosphate, and make a small amount of new bicarbonate." },
        { p: "If either job fails, bicarbonate falls and the blood becomes acid. Filtration of creatinine can be normal, which separates this from the acidosis of kidney failure, where many functions are lost together and phosphate, sulphate, and other anions also build up. In kidney failure the anion gap is therefore often high. In renal tubular acidosis the gap stays normal." },
        { p: "The anion gap is sodium minus chloride minus bicarbonate, sometimes including potassium. A normal gap is roughly 8 to 12 mmol/L, depending on whether potassium is included and on the laboratory. In renal tubular acidosis, bicarbonate is replaced by chloride, so the gap does not widen." },
      ]),
      S("types", "The types", [
        { h3: "Type 1, distal" },
        { p: "The distal tubule cannot secrete hydrogen ions into the urine. The urine cannot be made acidic, so urine pH stays above about 5.5 even when the blood is acid. Acid builds up, bicarbonate falls, and potassium is lost, so potassium is low." },
        { p: "Because the urine stays less acidic, calcium phosphate stones form, and calcium can deposit in the kidney, which is nephrocalcinosis. Bone releases calcium buffer, so osteomalacia or rickets can develop. Growth can slow in a child." },
        { p: "Causes include autoimmune disease, especially Sjögren's syndrome and rheumatoid arthritis, drugs such as amphotericin, and inherited forms. Treatment replaces bicarbonate, or citrate which the liver turns into bicarbonate, and replaces potassium. Correcting the acidosis reduces stone formation and protects bone." },
        { h3: "Type 2, proximal" },
        { p: "The proximal tubule fails to reabsorb bicarbonate. Bicarbonate is lost in the urine, and plasma bicarbonate falls. Once it has fallen to a lower level, the amount filtered is small enough for the proximal tubule to reclaim most of it, and the distal tubule can still acidify the urine. Urine pH can therefore fall below 5.5 once the plasma bicarbonate is low." },
        { p: "Potassium is low. Stones are less typical than in type 1, because the urine can still be acidified for part of the time. Bone disease can still occur, because chronic acidosis dissolves bone." },
        { p: "Type 2 may be part of a wider proximal tubule failure called Fanconi syndrome. In that case the proximal tubule also loses glucose, phosphate, amino acids, and urate. Urine glucose is present while blood glucose is normal. Low phosphate causes bone disease. Causes of Fanconi syndrome include inherited disease, myeloma light chains, and drugs such as tenofovir and ifosfamide. Treatment replaces bicarbonate, and replaces phosphate and potassium when they are low. More bicarbonate is needed than in type 1, because some of the replacement is lost in the urine." },
        { h3: "Type 4, hyperkalaemic" },
        { p: "Aldosterone makes the collecting duct reabsorb sodium and secrete potassium and hydrogen ions. If aldosterone is low, or the tubule does not respond, potassium is retained and acid secretion falls. Potassium is high, which is the opposite of types 1 and 2. The acidosis is usually milder." },
        { p: "The usual setting is low renin and low aldosterone, often in an older person with diabetes and mild chronic kidney disease. ACE inhibitors, ARBs, spironolactone, NSAIDs, and trimethoprim can produce or worsen the same picture, because they reduce aldosterone, block it, or block sodium channels in the collecting duct. Treatment is to stop the drug if it is the cause, control potassium, and give fludrocortisone, a mineralocorticoid, when aldosterone itself is lacking and blood pressure allows. A loop or thiazide diuretic can help potassium excretion." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "Venous bicarbonate or a blood gas, to confirm acidosis and see how low the bicarbonate is.",
          "Sodium, chloride, and potassium, to calculate the anion gap and to see whether potassium is low or high.",
          "Creatinine, to separate tubular acidosis from the acidosis of kidney failure.",
          "Urine pH during the acidosis. A urine that cannot fall below about 5.5 supports type 1. A urine that is acidic fits type 2 once plasma bicarbonate is low.",
          "Urine dip and, if Fanconi syndrome is possible, urine glucose with a normal blood glucose, plus phosphate and urate.",
          "Calcium, phosphate, and imaging if stones or nephrocalcinosis are suspected.",
          "Glucose, drugs, and autoimmune features, because the cause decides the treatment beyond replacing bicarbonate.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Calling this a high anion gap acidosis. The gap is normal, and chloride is high.",
          "Giving type 1 a urine pH below 5.5. In type 1 the urine stays above about 5.5.",
          "Giving type 4 a low potassium. Type 4 has a high potassium.",
          "Forgetting stones and nephrocalcinosis in distal disease.",
          "Missing Fanconi syndrome when glucose is in the urine and blood glucose is normal.",
          "Treating the acidosis of diarrhoea as renal tubular acidosis. Diarrhoea loses bicarbonate from the gut, the anion gap is also normal, and the kidney is responding by making urine more acidic, not failing to.",
        ] },
      ]),
      S("vs", "Types side by side", [
        { table: { cmp: true, head: ["", "Type 1 distal", "Type 2 proximal", "Type 4"], rows: [
          ["Fault", "Cannot secrete hydrogen ions", "Cannot reclaim bicarbonate", "Low aldosterone, or resistance to it"],
          ["Urine pH when acid", "Stays above about 5.5", "Can fall below 5.5 once bicarbonate is low", "Often mildly acidic"],
          ["Potassium", "Low", "Low", "High"],
          ["Stones", "Common", "Less common", "Not a typical feature"],
          ["Clue", "Nephrocalcinosis, Sjögren's", "Fanconi syndrome", "Diabetes, ACE inhibitor or spironolactone"],
        ] } },
      ]),
    ],
    said: [
      "The anion gap is often described as high.",
      "Type 4 is often given a low potassium, like the other types.",
    ],
  },
};
