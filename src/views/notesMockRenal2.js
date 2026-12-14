const S = (id, title, blocks) => ({ id, title, blocks });

export const RENAL_NOTES_2 = {
  "Glomerulonephritis": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching",
    key: [
      "Glomerulonephritis is inflammation of the glomeruli. The filter leaks red cells, and often protein, and filtration can fall.",
      "The nephritic picture is blood in the urine, red cell casts, reduced urine, rising creatinine, high blood pressure, and mild to moderate protein loss.",
      "Red cell casts mean the blood came from the kidney itself. Dysmorphic red cells point the same way.",
      "Some types progress over days to weeks with crescents in the glomeruli. That is rapidly progressive glomerulonephritis and needs urgent treatment.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Each glomerulus is a tuft of capillaries inside Bowman's capsule. Blood is filtered across the capillary wall into the capsule, and the filtrate becomes urine. In glomerulonephritis the immune system injures that wall. Gaps let red cells and protein through. Swelling and inflammation reduce the surface that can filter, so creatinine rises and less urine is made. Salt and water are held, which raises blood pressure and causes some oedema." },
        { p: "The injury may be from antibodies stuck to the basement membrane, from immune complexes deposited in the glomerulus, or from inflammation with few immune deposits, as in many ANCA-associated diseases. Complement is used up in some of these processes, so a low C3 or C4 is a useful clue to the type." },
      ]),
      S("picture", "How it presents", [
        { ul: [
          "Urine that looks cola-coloured, smoky, or frankly bloody. The blood has been in the urine long enough, and has passed through tubules, so it is darker than the fresh red blood of a bladder bleed. Painless visible blood is still possible.",
          "Less urine than usual.",
          "Swelling, often around the eyes or in the ankles, usually milder than in [[Nephrotic syndrome]].",
          "High blood pressure, sometimes with headache.",
          "Tiredness, or symptoms of the disease behind the kidney injury: a recent sore throat, a rash, joint pain, coughing blood, sinus disease, or deafness.",
        ] },
        { p: "Red cell casts form when red cells leak into the tubule and are packed in the protein that sets there. They are seen on urine microscopy, not on a dipstick. A dipstick shows blood and often protein, and it cannot tell a cast from free red cells." },
      ]),
      S("types", "The main types", [
        { h3: "IgA nephropathy" },
        { p: "This is the most common glomerulonephritis. IgA deposits in the mesangium, the supporting tissue of the glomerulus. The typical story is visible blood in the urine during, or within a day or two of, an upper respiratory infection. That timing is called synpharyngitic. It is different from post-streptococcal disease, which follows the infection by one to three weeks." },
        { p: "Between infections the person may have unseen blood in the urine, or protein, found on a routine test. Blood pressure and kidney function may be normal at first. Some people later develop high blood pressure, heavier protein loss, and a slow fall in kidney function. Complement is normal. Diagnosis is by biopsy if the picture is not already clear and treatment or prognosis depends on it. Henoch–Schönlein purpura, now often called IgA vasculitis, is a related disease with a purpuric rash on the legs and buttocks, joint pain, abdominal pain, and the same kidney findings, more often in children." },
        { h3: "Post-streptococcal glomerulonephritis" },
        { p: "This follows a throat infection by about 1 to 3 weeks, or a skin infection by about 3 to 6 weeks. It is most often seen in children. Immune complexes deposit in the glomeruli and complement is used up, so C3 is low and returns to normal over about 6 to 8 weeks. Antistreptolysin O may be raised after a throat infection. It is less reliable after a skin infection." },
        { p: "The child may have cola-coloured urine, puffiness, high blood pressure, and a rising creatinine. Most recover with supportive care: fluid and salt control, blood pressure treatment, and treatment of any remaining infection. A low complement that stays low beyond about 8 weeks suggests another diagnosis, such as membranoproliferative disease or lupus." },
        { h3: "Anti-GBM disease" },
        { p: "Antibodies attack the basement membrane of the glomerulus, and often of the lung. Immunofluorescence shows IgG in a smooth line along the membrane. The kidney injury can be rapid. Lung bleeding causes cough, breathlessness, and sometimes haemoptysis, and the combination of lung and kidney disease is called Goodpasture's syndrome. Treatment is urgent plasma exchange to remove the antibody, with immunosuppression to stop more being made. It is one of the few kidney diseases where plasma exchange is a central treatment." },
        { h3: "ANCA-associated vasculitis" },
        { p: "These diseases inflame small vessels and often cause a rapidly progressive kidney injury with few immune deposits on the biopsy, which is called pauci-immune." },
        { ul: [
          "**Granulomatosis with polyangiitis** is linked to PR3 antibodies, which usually give a cANCA pattern. It affects the upper airways, with sinusitis, crusting, nosebleeds, or a saddle nose, and can affect the lungs and the kidneys. Hearing can be affected.",
          "**Microscopic polyangiitis** is linked to MPO antibodies, which usually give a pANCA pattern. It affects the kidneys and can affect the lungs, without the destructive sinus disease of granulomatosis with polyangiitis.",
          "**Eosinophilic granulomatosis with polyangiitis** causes asthma, a high eosinophil count, and often MPO antibodies. Nerves, skin, and the heart can be involved. Kidney disease is less constant than in the other two.",
        ] },
        { p: "The antibody supports the diagnosis. It does not replace the clinical picture, and a biopsy is often still needed. Treatment is immunosuppression, urgent when the kidney or the lung is threatened." },
        { h3: "Lupus nephritis" },
        { p: "SLE can injure the kidney in several patterns, from a mild mesangial change to a diffuse proliferative disease, and to a membranous pattern that looks nephrotic. Clues are a young woman, rash, joint pain, mouth ulcers, low blood counts, and kidney findings. ANA is usually positive. Anti-dsDNA is more specific and often tracks activity. Both C3 and C4 are often low, because classical complement is consumed. Biopsy class decides treatment." },
        { h3: "Membranoproliferative glomerulonephritis" },
        { p: "The capillary wall thickens and the mesangium expands, which can give a double contour, described as tram tracks. It can present as nephritic syndrome, nephrotic syndrome, or both. Complement is often low. Causes include hepatitis C, other chronic infections, and complement disorders. Cryoglobulins may be present, especially with hepatitis C." },
      ]),
      S("rapid", "Rapidly progressive disease", [
        { p: "Rapidly progressive glomerulonephritis means kidney function falling over days to weeks, with crescents in many glomeruli on biopsy. A crescent is a mass of cells and fibrin in Bowman's space, formed after the capillary wall has been broken and inflammatory cells and fibrin enter the capsule. Crescents squash the tuft and destroy the glomerulus if treatment is late." },
        { p: "The causes to separate are anti-GBM disease, ANCA vasculitis, and immune-complex diseases such as lupus or severe IgA disease. This is an emergency referral. Waiting for the creatinine to drift is how recoverable kidney function is lost." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "Urine dip, then microscopy for red cells, dysmorphic red cells, and red cell casts. Quantify protein with ACR or PCR.",
          "Creatinine, electrolytes, and a trend over days, because the speed of the fall changes the urgency.",
          "Blood pressure, and a check for fluid overload.",
          "C3 and C4. Low C3 fits post-streptococcal disease, membranoproliferative disease, and often lupus. Low C3 and C4 together fit lupus and cryoglobulinaemia. Normal complement fits IgA nephropathy, minimal change disease, and usually ANCA vasculitis and anti-GBM disease.",
          "ASO titre if a streptococcal illness is possible.",
          "ANA, anti-dsDNA, ANCA with PR3 and MPO, anti-GBM antibody, immunoglobulins, and hepatitis B, hepatitis C, and HIV as the picture suggests.",
          "Chest X-ray if lung bleeding or vasculitis is possible. Falling haemoglobin with lung shadows can be pulmonary haemorrhage.",
          "Kidney biopsy when the cause will change treatment, when function is falling, or when protein loss is heavy. It is examined by light microscopy, immunofluorescence, and often electron microscopy.",
        ] },
      ]),
      S("management", "Management", [
        { ul: [
          "Control blood pressure, and control fluid and salt. A loop diuretic is used if the person is overloaded.",
          "An ACE inhibitor or an ARB reduces protein leak when blood pressure and potassium allow, and is part of longer-term care in proteinuric disease.",
          "Treat the cause. Supportive care is enough for many children with post-streptococcal disease. IgA nephropathy is often managed with blood pressure control and an ACE inhibitor or ARB, with immunosuppression reserved for selected progressive disease. Vasculitis, anti-GBM disease, and lupus nephritis need immunosuppression, and anti-GBM disease also needs plasma exchange.",
          "Refer urgently if creatinine is rising quickly, urine output is falling, the person is overloaded, or lung bleeding is possible.",
          "Avoid nephrotoxic drugs while function is unstable.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Placing IgA nephropathy one to three weeks after the infection. The blood appears during the infection or within a day or two.",
          "Placing post-streptococcal disease during the sore throat. It follows by one to three weeks, and C3 is low.",
          "Calling a low complement normal in post-streptococcal disease, or expecting a low complement in IgA nephropathy.",
          "Missing red cell casts as the sign that blood in the urine came from the glomerulus.",
          "Treating rapidly progressive disease as routine haematuria.",
          "Forgetting lung bleeding in anti-GBM disease and in vasculitis.",
          "Using the ANCA pattern without the target antibody. PR3 goes with granulomatosis with polyangiitis. MPO goes with microscopic polyangiitis and often with eosinophilic granulomatosis with polyangiitis.",
        ] },
      ]),
      S("vs", "IgA or after streptococcus?", [
        { table: { cmp: true, head: ["", "IgA nephropathy", "Post-streptococcal"], rows: [
          ["Timing", "During the infection, or within 1 to 2 days", "1 to 3 weeks after a throat infection"],
          ["Age", "Children and young adults, any age possible", "Mostly children"],
          ["Complement", "Normal", "C3 low, then recovers"],
          ["Deposit", "Mesangial IgA", "Immune complexes, often subepithelial humps"],
          ["Course", "Can recur with infections", "Usually recovers"],
        ] } },
      ]),
    ],
    said: [
      "The timing of IgA nephropathy and post-streptococcal disease is often reversed.",
      "Complement is often marked as low in IgA nephropathy.",
    ],
  },

  "Hyperkalaemia": {
    block: "Renal", group: "Medicine", sources: "UK Kidney Association hyperkalaemia guideline, 2023",
    key: [
      "Hyperkalaemia is a serum potassium above 5.5 mmol/L. It becomes dangerous because a high potassium outside the cell changes the heart's electrical activity.",
      "Mild is 5.5 to 5.9 mmol/L. Moderate is 6.0 to 6.4 mmol/L. Severe is 6.5 mmol/L or above.",
      "An ECG is taken whenever potassium is high enough to threaten the heart, and urgently if the person is unwell. A normal ECG does not make a very high potassium safe, but ECG changes mean the heart is already affected.",
      "Calcium protects the heart and does not lower potassium. Insulin with glucose moves potassium into cells and does not remove it from the body. The potassium has to be cleared by the kidney, the gut, or dialysis.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Most of the body's potassium is inside cells. The small amount outside cells sets the resting electrical charge of heart muscle and nerve. If extracellular potassium rises, the resting charge moves closer to the threshold for firing, and the heart can develop dangerous rhythms, including ventricular fibrillation and asystole." },
        { p: "The normal range is about 3.5 to 5.3 mmol/L, with small differences between laboratories. A result just above the range is checked against the person, the kidney function, the drugs, and whether the sample was damaged." },
        { p: "Pseudohyperkalaemia is a falsely high result. Potassium leaks out of cells after the blood is taken if the sample haemolyses, if it is left too long, or if it is shaken. A very high platelet count or white cell count can also release potassium as the sample clots. If the person is well, the ECG is normal, and the result does not fit, repeat it on a careful sample before treating a number that was never in the blood." },
      ]),
      S("causes", "Causes", [
        { ul: [
          "**Reduced excretion.** [[Acute kidney injury]], advanced [[Chronic kidney disease]], and a blocked urinary tract all reduce the kidney's ability to pass potassium into the urine. This is the most common serious setting.",
          "**Drugs that hold potassium back.** ACE inhibitors, ARBs, spironolactone, eplerenone, amiloride, trimethoprim, NSAIDs, and ciclosporin or tacrolimus. The risk rises when two of these are combined, or when kidney function falls.",
          "**Shift out of cells.** Acidosis moves hydrogen ions into cells and potassium out. Insulin deficiency, as in diabetic ketoacidosis, leaves potassium outside cells even when the body is short of potassium overall. Beta blockers reduce the shift of potassium into cells. Suxamethonium, tissue breakdown, and [[Rhabdomyolysis]] release potassium from cells.",
          "**Extra potassium.** Supplements, salt substitutes that contain potassium chloride, and stored blood transfusion. A normal kidney clears a moderate extra load, so diet alone rarely causes severe hyperkalaemia unless excretion is already impaired.",
          "**Low aldosterone.** Addison's disease, and drugs that block aldosterone, reduce potassium excretion in the distal nephron. Sodium is lost and potassium is kept, so sodium may be low.",
        ] },
      ]),
      S("picture", "How it presents", [
        { p: "There may be no symptom until the heart rhythm changes. Weakness, tingling, or palpitations can occur. Many cases are found on blood tests taken for kidney injury, heart failure, or a drug review." },
        { p: "ECG changes tend to appear in a sequence, though not every person shows every step, and a dangerous rhythm can appear without a tidy sequence:" },
        { ul: [
          "Tall, narrow, peaked T waves, often the first change.",
          "A flattened P wave, and a PR interval that lengthens.",
          "A QRS complex that widens.",
          "A sine-wave pattern, where the QRS and T merge, which is a sign of imminent arrest.",
          "Ventricular fibrillation, or asystole.",
        ] },
      ]),
      S("management", "Management", [
        { p: "Severity, the ECG, the speed of the rise, and the cause decide how fast to act. A potassium of 6.8 mmol/L with a wide QRS is an emergency. A potassium of 5.6 mmol/L in a stable person is a reason to find the cause and repeat the test, not to give insulin." },
        { h3: "Protect the heart" },
        { p: "If the ECG shows changes of hyperkalaemia, give intravenous calcium. The dose is 30 ml of 10% calcium gluconate over 10 minutes, or 10 ml of 10% calcium chloride over 5 minutes. Calcium chloride is preferred in cardiac arrest or peri-arrest. Calcium gluconate is used in other patients with ECG changes. Calcium stabilises the heart membrane. It starts within minutes and lasts only about 30 to 60 minutes, so the ECG is watched and the dose can be repeated if changes persist. It does not change the potassium level." },
        { h3: "Move potassium into cells" },
        { p: "For severe hyperkalaemia, potassium 6.5 mmol/L or above, give 10 units of soluble insulin with 25 g of glucose intravenously. The same treatment is suggested for moderate hyperkalaemia, 6.0 to 6.4 mmol/L. Insulin drives potassium into cells with glucose. The effect starts within about 15 minutes and lasts a few hours, so potassium can rise again when the effect wears off." },
        { p: "Hypoglycaemia is the harm to prevent. If blood glucose before treatment is below 7.0 mmol/L, start 10% glucose at 50 ml an hour for 5 hours afterwards, which gives 25 g. Check glucose at least at 30 minutes, and then regularly, including for several hours, because the insulin can outlast the glucose." },
        { p: "Nebulised salbutamol, 10 to 20 mg, is an extra treatment for severe hyperkalaemia, and may be used for moderate hyperkalaemia. It also moves potassium into cells. It is not used on its own for severe hyperkalaemia. It can cause tremor and a fast heart rate." },
        { p: "Sodium bicarbonate is not a routine treatment. It may be considered when there is a severe metabolic acidosis, and it works slowly if it works at all for the potassium." },
        { h3: "Remove potassium from the body" },
        { ul: [
          "Stop potassium supplements, salt substitutes, and drugs that raise potassium.",
          "Treat the cause: restore kidney perfusion, relieve obstruction, treat acidosis, and review the drug chart.",
          "A loop diuretic increases potassium loss in the urine if the kidney is still making urine and the person is not dry.",
          "Potassium binders, such as sodium zirconium cyclosilicate or patiromer, take potassium out through the gut. They are not the first step when the ECG is changing, because they do not act within minutes. Calcium resonium is slower and is not an emergency treatment.",
          "Dialysis removes potassium when the kidney cannot, when treatment has failed, or when the kidney injury itself needs dialysis. See [[Dialysis]].",
        ] },
        { h3: "After the first treatment" },
        { p: "Repeat potassium within about an hour of insulin and glucose, and again later, because the shift is temporary. Monitor the ECG while the potassium is high or the rhythm is unstable. Look for the cause so the same rise does not return the next day." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Giving calcium to lower the potassium. Calcium protects the heart. The number stays the same.",
          "Giving insulin and glucose and then not checking for hypoglycaemia, or not rechecking potassium after the effect wears off.",
          "Using salbutamol alone for severe hyperkalaemia.",
          "Treating a haemolysed sample as a true emergency without looking at the person and the ECG, or ignoring a high result because it might be haemolysed when the ECG is already abnormal.",
          "Forgetting that insulin, given for diabetic ketoacidosis, will also drive potassium into cells. A normal potassium at the start of treatment can fall to a dangerous low once insulin starts, so potassium is checked and replaced as treatment proceeds.",
          "Leaving the ACE inhibitor, the potassium supplement, or the potassium-sparing diuretic in place.",
        ] },
      ]),
      S("vs", "What each treatment does", [
        { table: { cmp: true, head: ["Treatment", "What it does", "What it does not do"], rows: [
          ["Calcium gluconate", "Protects the heart when the ECG has changed", "Does not lower potassium"],
          ["Insulin with glucose", "Moves potassium into cells", "Does not remove potassium from the body"],
          ["Salbutamol", "Moves potassium into cells, as an extra treatment", "Is not enough on its own in severe hyperkalaemia"],
          ["Binder, diuretic, or dialysis", "Removes potassium from the body", "Does not protect the heart in the first minutes"],
        ] } },
      ]),
    ],
    said: [
      "Calcium is often described as a treatment that lowers potassium.",
      "Insulin and glucose are often described as removing potassium from the body.",
    ],
  },
};
