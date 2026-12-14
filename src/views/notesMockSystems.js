const S = (id, title, blocks) => ({ id, title, blocks });

export const SYSTEM_NOTES = {
  "Heart failure": {
    block: "Cardiology", group: "Medicine", sources: "NICE NG106",
    key: [
      "Heart failure means the heart cannot pump enough blood for the body's needs, or can only do so with filling pressures that are too high.",
      "Breathlessness, tiredness, and ankle swelling are the usual symptoms. They are not specific, so the diagnosis needs a natriuretic peptide and an echocardiogram.",
      "NT-proBNP below 400 ng/L makes heart failure less likely in an untreated person. Between 400 and 2000 ng/L, specialist assessment and echocardiography are arranged within 6 weeks. Above 2000 ng/L, they are arranged within 2 weeks.",
      "Heart failure with reduced ejection fraction is treated with drugs that improve survival, not only with a diuretic that eases fluid.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Each beat, the left ventricle fills and then ejects blood into the aorta. Ejection fraction is the share of the blood in the ventricle that is ejected. A reduced ejection fraction means the ventricle is not emptying well. A preserved ejection fraction means the ventricle still empties a fair share, but it is stiff and fills at a high pressure. Both can cause congestion, because pressure backs up into the lungs or the veins." },
        { p: "When output falls, the body responds as it does to low volume. Sympathetic activity rises, the heart beats faster, and vessels constrict. The kidney releases renin, angiotensin II constricts vessels and releases aldosterone, and salt and water are kept. These responses support pressure at first. Over time they increase the load on the heart, stiffen the ventricle, and cause the fluid retention that produces oedema and pulmonary congestion. The drug treatment of heart failure with reduced ejection fraction blocks these responses." },
        { p: "Natriuretic peptides are released when the heart wall is stretched. BNP and NT-proBNP rise in heart failure. NT-proBNP is the measure used in the NICE pathway. The level does not tell reduced ejection fraction apart from preserved ejection fraction." },
      ]),
      S("causes", "Causes", [
        { ul: [
          "**Coronary artery disease** and previous myocardial infarction, which leave muscle that contracts poorly.",
          "**High blood pressure**, which thickens and stiffens the ventricle over years.",
          "**Valve disease**, including aortic stenosis, aortic regurgitation, and mitral regurgitation. The extra pressure or volume load eventually fails the ventricle.",
          "**Cardiomyopathy**, including dilated cardiomyopathy, which can follow alcohol, genetic disease, or viral illness, and hypertrophic cardiomyopathy.",
          "**Arrhythmia**, especially atrial fibrillation with a fast rate that is left uncontrolled.",
          "**Toxins and drugs**, including alcohol, and some chemotherapy such as anthracyclines.",
          "Less often, thyroid disease, severe anaemia, and myocarditis. These matter because some are treatable causes.",
        ] },
        { p: "A stable person can decompensate because of a new arrhythmia, infection, anaemia, kidney injury, missed tablets, too much salt, an NSAID, or a drug that holds fluid or weakens the heart. Finding the trigger is part of treating an acute episode." },
      ]),
      S("picture", "How it presents", [
        { ul: [
          "Breathlessness on exertion, then at rest as the failure worsens.",
          "Orthopnoea, which is breathlessness lying flat, eased by sitting up. The person may sleep on several pillows.",
          "Paroxysmal nocturnal dyspnoea, which is waking at night breathless, often relieved by sitting on the edge of the bed.",
          "Tiredness, from low output and poor sleep.",
          "Ankle swelling, which pits on pressure, worse later in the day.",
          "Weight gain from fluid, or weight loss and muscle wasting in advanced disease.",
          "Cough, sometimes with frothy sputum if fluid is in the lungs.",
        ] },
        { p: "On examination, look for a raised jugular venous pressure, a displaced apex beat, a third heart sound, crackles at the lung bases, pleural effusions, a murmur of valve disease, an irregular pulse if atrial fibrillation is present, and pitting oedema. Cold hands and a low blood pressure suggest poor output. No single sign is present in every person, and obesity and lung disease can hide the signs." },
        { p: "Acute heart failure can present as sudden severe breathlessness, sitting upright, with widespread crackles and low oxygen. This is acute pulmonary oedema and needs emergency treatment." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "NT-proBNP in suspected chronic heart failure. Below 400 ng/L in an untreated person makes heart failure less likely. Review other causes of the symptoms. If concern remains, discuss with a heart failure specialist.",
          "Between 400 and 2000 ng/L, refer for specialist assessment and transthoracic echocardiography within 6 weeks.",
          "Above 2000 ng/L, refer urgently for the same assessment and echocardiography within 2 weeks, because a very high level carries a worse outlook.",
          "NT-proBNP can be lower than expected in obesity, and in people already taking a diuretic, ACE inhibitor, ARB, beta blocker, or mineralocorticoid antagonist. It can be higher for reasons other than heart failure, including kidney failure, sepsis, atrial fibrillation, and pulmonary embolism.",
          "An ECG, looking for previous infarction, atrial fibrillation, left ventricular hypertrophy, and bundle branch block.",
          "Echocardiography, which confirms the diagnosis, measures ejection fraction, and shows valve disease and wall motion.",
          "Blood tests for causes and complications: full blood count, kidney function, thyroid function, liver function, lipids, HbA1c, and urinalysis. Chest X-ray may show an enlarged heart, upper lobe blood diversion, interstitial oedema, or pleural effusions.",
          "Peak flow or spirometry if lung disease may explain the breathlessness.",
        ] },
      ]),
      S("management", "Management", [
        { h3: "Fluid and symptoms" },
        { p: "A loop diuretic reduces breathlessness and swelling by removing salt and water. It improves symptoms. It has not been shown to prolong life in the way the disease-modifying drugs do, so it is added for fluid, not used alone as the whole treatment. Daily weight helps judge the dose. Too much diuretic causes low blood pressure, low sodium, low potassium, and a rise in creatinine." },
        { h3: "Heart failure with reduced ejection fraction" },
        { p: "The drugs below reduce death and hospital admission. They are started carefully, and the combination is built up as blood pressure, kidney function, and potassium allow. Specialist advice guides the order in current practice, and the examinable point is what each drug is for and what to watch." },
        { ul: [
          "**An ACE inhibitor**, such as ramipril, blocks the angiotensin response. If it causes a cough that cannot be tolerated, an ARB is used instead. Check creatinine and potassium before starting, 1 to 2 weeks after starting, and after each dose increase. A creatinine rise up to about 30% that then settles can be accepted. Stop or seek advice if potassium rises above the safe range, or if creatinine rises more than expected.",
          "**A beta blocker licensed for heart failure**, such as bisoprolol, carvedilol, or nebivolol. Start only when the person is stable, not during acute decompensation, and increase slowly. It reduces the harmful sympathetic drive. Heart rate and blood pressure are watched. It is not stopped suddenly.",
          "**A mineralocorticoid receptor antagonist**, spironolactone or eplerenone, blocks aldosterone. Potassium and creatinine are checked, because potassium can rise.",
          "**An SGLT2 inhibitor**, dapagliflozin or empagliflozin, reduces hospital admission and death in heart failure with reduced ejection fraction, including in people without diabetes. Genital thrush is the common adverse effect. It is stopped during acute illness if there is a risk of dehydration or ketoacidosis, following the sick-day advice for that drug.",
          "**Sacubitril with valsartan**, an angiotensin receptor–neprilysin inhibitor, is used in place of an ACE inhibitor or ARB in selected people who remain symptomatic. It is not combined with an ACE inhibitor, and a gap is left when switching from an ACE inhibitor, because both raise bradykinin and the combination risks angioedema.",
        ] },
        { h3: "Other treatment" },
        { ul: [
          "Treat the cause where it can be treated: valve disease, ischaemia, a fast arrhythmia, alcohol, and thyroid disease.",
          "Treat high blood pressure, stop smoking, and review salt and alcohol.",
          "Avoid NSAIDs, which hold salt and water and can worsen kidney function. Avoid non-dihydropyridine calcium channel blockers such as verapamil and diltiazem in reduced ejection fraction, because they weaken contraction.",
          "Offer cardiac rehabilitation, and advice on daily weight, what to do if weight rises, and when to seek help.",
          "Consider an implantable defibrillator if ejection fraction stays low and the person is otherwise expected to benefit, because sudden arrhythmic death is a risk. Consider cardiac resynchronisation if the electrical activation of the ventricles is delayed and symptoms continue.",
          "In acute pulmonary oedema, sit the person up, give oxygen if they are hypoxic, give intravenous furosemide, and treat the trigger. Continuous positive airway pressure helps if they remain breathless and hypoxic. This is emergency care.",
        ] },
        { h3: "Preserved ejection fraction" },
        { p: "Treatment controls blood pressure, fluid, and the cause, including atrial fibrillation. Diuretics ease congestion. SGLT2 inhibitors are used in heart failure with preserved ejection fraction as well, following current guidance. The survival benefit of the full reduced-ejection-fraction combination is not the same, which is why the ejection fraction is measured before the regimen is chosen." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Diagnosing heart failure from ankle swelling alone, without a natriuretic peptide and an echo.",
          "Using the wrong NT-proBNP threshold, or sending a level above 2000 ng/L on the 6-week path.",
          "Treating reduced ejection fraction with a diuretic only.",
          "Starting a beta blocker during acute decompensation, or choosing a beta blocker that is not one of those used for heart failure.",
          "Combining an ACE inhibitor with an ARB as routine treatment.",
          "Forgetting to check potassium and creatinine after starting an ACE inhibitor or spironolactone.",
          "Missing a trigger when a stable person suddenly worsens.",
        ] },
      ]),
      S("vs", "Left-sided and right-sided signs", [
        { p: "Left-sided failure backs fluid into the lungs, so breathlessness, orthopnoea, and crackles dominate. Right-sided failure backs fluid into the veins, so a raised jugular venous pressure, liver congestion, and ankle swelling dominate. Left-sided failure is the most common cause of right-sided failure, so both sets of signs often appear together. Primary lung disease can cause right heart strain, called cor pulmonale, without the left ventricle being the starting problem." },
        { table: { cmp: true, head: ["", "More left-sided", "More right-sided"], rows: [
          ["Breathlessness, orthopnoea", "Prominent", "May be present"],
          ["Lung crackles", "Common", "Less from the right side itself"],
          ["Raised JVP", "May be present", "Prominent"],
          ["Ankle and sacral oedema", "Can occur", "Prominent"],
          ["Congested liver", "Can occur", "Prominent"],
        ] } },
      ]),
    ],
    said: [
      "Ankle swelling is often treated as enough to diagnose heart failure.",
      "A diuretic is often written as the whole treatment of reduced ejection fraction.",
    ],
  },

  "Asthma": {
    block: "Respiratory", group: "Airways", sources: "BTS, NICE and SIGN NG245, 2024",
    key: [
      "Asthma is a chronic inflammatory disease of the airways. The airways narrow, and the narrowing varies over time and often improves with treatment.",
      "The usual symptoms are wheeze, breathlessness, chest tightness, and cough, worse at night or in the early morning, and triggered by infection, allergy, exercise, cold air, or irritants.",
      "Diagnosis needs a suggestive history and an objective test. Symptoms alone are not enough, and a normal test between attacks does not fully exclude it.",
      "In adults, a blood eosinophil count above the laboratory range, or FeNO of 50 ppb or more, with a suggestive history, supports the diagnosis.",
      "Treatment is stepwise. An inhaled corticosteroid treats the inflammation. A short-acting beta agonist relieves narrowing, and needing it often means control is poor.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "In asthma, the airway lining is inflamed, often with eosinophils. The muscle in the airway wall contracts, the lining swells, and mucus increases. The airway lumen narrows, so air leaves more slowly. Because the muscle can relax, the narrowing varies: it may be present at night or after a trigger, and absent in clinic." },
        { p: "The narrowing is largely reversible, which separates asthma from the fixed narrowing of typical COPD, though the two can overlap. Over years, repeated inflammation can leave the airway wall thicker and less reversible." },
        { p: "Atopy means a tendency to make IgE against common allergens, such as house dust mite, pollen, and animal dander. Many people with asthma are atopic, and eczema and allergic rhinitis often occur in the same person. Asthma can also start in adulthood without atopy." },
      ]),
      S("picture", "How it presents", [
        { ul: [
          "Wheeze, a musical sound on breathing out, from narrowed airways.",
          "Breathlessness, often in episodes.",
          "Chest tightness.",
          "Cough, which may be the main symptom, especially at night. A cough alone can be asthma, but other causes of cough are common, so the rest of the history matters.",
          "Symptoms that vary, and that are worse at night, early in the morning, or after exercise, cold air, allergens, smoke, or a viral infection.",
          "A personal or family history of asthma, eczema, or hay fever.",
        ] },
        { p: "Findings that point away from asthma include a long smoking history with symptoms that started late, constant breathlessness without variation, finger clubbing, and weight loss. Those suggest looking for COPD, bronchiectasis, heart failure, or cancer, depending on the picture." },
        { p: "Between attacks, the chest may be normal. During an attack, there may be a widespread wheeze, a long breath out, and a fast respiratory rate. A silent chest, where wheeze disappears because too little air is moving, is a sign of a life-threatening attack, not of improvement." },
      ]),
      S("diagnosis", "Diagnosis", [
        { p: "Take the history first. If it suggests asthma, confirm with an objective test before starting long-term treatment, unless the person is acutely unwell and needs treatment now." },
        { h3: "Adults and young people over 16" },
        { ul: [
          "Measure the blood eosinophil count or the fractional exhaled nitric oxide, FeNO. Diagnose asthma if the history suggests it and the eosinophil count is above the laboratory reference range, or FeNO is **50 ppb or more**.",
          "If that does not confirm it, measure bronchodilator reversibility with spirometry. Diagnose asthma if FEV1 rises by **12% or more and by 200 ml or more** from the value before the bronchodilator, or if FEV1 rises by 10% or more of the predicted value.",
          "If spirometry is not available or is delayed, measure peak expiratory flow twice a day for 2 weeks. Diagnose asthma if variability is **20% or more**.",
          "If asthma is still suspected but not confirmed, refer for a bronchial challenge test. Diagnose asthma if the airways are hyper-responsive.",
        ] },
        { h3: "Children aged 5 to 16" },
        { ul: [
          "Measure FeNO. Diagnose asthma if it is **35 ppb or more**.",
          "If FeNO is not raised, or not available, measure bronchodilator reversibility. Diagnose asthma if FEV1 rises by 12% or more from baseline, or by 10% or more of the predicted value.",
          "If spirometry is delayed, measure peak flow twice a day for 2 weeks. Variability of 20% or more supports asthma.",
          "If doubt remains, skin prick testing to house dust mite, or total IgE with the eosinophil count, can help. Refer to a specialist if the diagnosis is still unclear.",
        ] },
        { p: "FEV1 is the volume blown out in the first second of a forced breath. FVC is the total volume blown out. In obstruction, FEV1 falls more than FVC, so the ratio falls. A ratio below 70%, or below the lower limit of normal, supports obstruction. Reversibility shows that the obstruction can ease." },
        { p: "Peak flow varies through the day in asthma, often lower in the morning. Variability is calculated from the daily readings. A single peak flow in clinic is not enough to diagnose asthma, though it is useful for monitoring and for judging an attack." },
        { p: "Smoking lowers FeNO, so a normal FeNO in a person who smokes does not rule asthma out. A high FeNO still supports the diagnosis." },
      ]),
      S("management", "Management", [
        { p: "The aim is no daytime symptoms, no night waking, no attacks, no limitation of activity, and little need for a reliever. Check inhaler technique and adherence before stepping treatment up, because a good drug used badly fails." },
        { ul: [
          "A short-acting beta-2 agonist, usually salbutamol, relaxes airway muscle and relieves symptoms within minutes. It does not treat the inflammation. Using it three times a week or more suggests control is not good enough.",
          "An inhaled corticosteroid, such as beclometasone, budesonide, or fluticasone, reduces airway inflammation. It is the preventer. It is taken regularly, and the effect builds over days. Rinse the mouth or use a spacer to reduce oral thrush and hoarseness.",
          "If a low-dose inhaled corticosteroid is not enough, current adult treatment often adds formoterol, a long-acting beta agonist, in a combination inhaler. Some regimens use that combination as the reliever as well as the preventer. The exact step depends on age and the current guideline, and the principle is to treat inflammation rather than to rely on salbutamol alone.",
          "A leukotriene receptor antagonist, montelukast, can be added. It is taken as a tablet. Nightmares and mood change are recognised adverse effects, and the person is told to report them.",
          "A long-acting beta agonist is not used without an inhaled corticosteroid in asthma, because it can hide worsening inflammation.",
          "Oral corticosteroids are used for a short course during an exacerbation, not as long-term treatment unless a specialist has judged that no other option controls the disease.",
        ] },
        { p: "Give a written action plan: what to take every day, what to do if symptoms increase, and when to seek urgent help. Review after any change, and at least yearly when stable. Ask about night symptoms, activity, reliever use, and attacks." },
        { p: "Advise stopping smoking, and ask about NSAIDs and beta blockers if symptoms started with them. A non-selective beta blocker can narrow the airways. Occupational triggers, such as flour, isocyanates, or animals, matter because removing the exposure can stop the asthma." },
      ]),
      S("attack", "An acute attack", [
        { p: "Severity is judged from the ability to speak, respiratory rate, pulse, oxygen saturation, and peak flow compared with the person's best or predicted value. In adults, acute severe asthma includes any one of: peak flow 33 to 50% of best or predicted, respiratory rate 25 or more, heart rate 110 or more, or inability to complete sentences in one breath." },
        { p: "Life-threatening features include peak flow below 33%, oxygen saturation below 92%, a silent chest, cyanosis, poor respiratory effort, low blood pressure, exhaustion, confusion, or a reduced conscious level. A normal carbon dioxide during a severe attack is a warning, because tiredness is allowing carbon dioxide to rise. It should have been low." },
        { ul: [
          "Give oxygen to keep saturation in the target range, often 94 to 98% in acute asthma.",
          "Give salbutamol, by oxygen-driven nebuliser if the attack is severe, or by spacer if that is appropriate for a milder attack.",
          "Give ipratropium by nebuliser in severe or life-threatening asthma, or if the first response is poor.",
          "Give corticosteroids, oral prednisolone if the person can swallow, or intravenous hydrocortisone if they cannot. Steroids take hours to act, so they are given early, and the bronchodilator is what helps in the first minutes.",
          "Arrange urgent transfer to hospital for severe or life-threatening features, or if the response is poor. Intensive care is needed if the person is tiring, oxygen is falling, or carbon dioxide is rising.",
          "Intravenous magnesium sulfate is a hospital treatment for severe asthma that is not responding.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Diagnosing asthma from symptoms alone, without an objective test, when the person is well enough for testing.",
          "Using the wrong FeNO threshold. It is 50 ppb or more in adults, and 35 ppb or more in children aged 5 to 16.",
          "Calling bronchodilator reversibility positive for a rise of 12% that is less than 200 ml in an adult.",
          "Treating with salbutamol alone and leaving inflammation untreated.",
          "Using a long-acting beta agonist without an inhaled corticosteroid.",
          "Taking a silent chest as improvement.",
          "Taking a normal carbon dioxide in a severe attack as reassuring.",
          "Waiting for steroids to work before giving salbutamol, or omitting steroids because salbutamol has helped for a short time.",
        ] },
      ]),
      S("vs", "Asthma or COPD?", [
        { table: { cmp: true, head: ["", "Asthma", "COPD"], rows: [
          ["Age at onset", "Often childhood, can be any age", "Usually after 35, with a smoking history"],
          ["Variation", "Symptoms vary, often by the day", "Symptoms are more constant, and slowly progressive"],
          ["Night symptoms", "Common", "Less typical, though night cough can occur"],
          ["Reversibility", "Largely reversible", "Not fully reversible"],
          ["Smoking", "Not required", "The usual cause in the UK"],
          ["Atopy", "Common", "Not a feature of the disease itself"],
        ] } },
        { p: "The two can occur together, especially in an older person who smokes and has a history of asthma. Variable symptoms, a large bronchodilator response, and eosinophilic inflammation point toward an asthma component." },
      ]),
    ],
    said: [
      "A silent chest is often taken as a sign that the attack is easing.",
      "Salbutamol alone is often written as enough long-term treatment.",
    ],
  },
};
