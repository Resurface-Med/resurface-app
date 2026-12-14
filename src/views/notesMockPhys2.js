const S = (id, title, blocks) => ({ id, title, blocks });

export const PHYS_NOTES_2 = {
  "Acid–base balance": {
    block: "Renal", group: "Physiology", sources: "standard undergraduate physiology",
    key: [
      "Blood pH is kept between about 7.35 and 7.45. Below 7.35 is acidaemia. Above 7.45 is alkalaemia. Acidosis and alkalosis are the processes that push the pH that way.",
      "Carbon dioxide is the respiratory acid. The lungs clear it in minutes. Bicarbonate is the metabolic base. The kidneys adjust it over hours to days.",
      "A low pH with a high carbon dioxide is a respiratory acidosis. A low pH with a low bicarbonate is a metabolic acidosis.",
      "Compensation moves the pH back toward normal. It does not fully correct it, and it does not remove the cause.",
      "The anion gap separates the two kinds of metabolic acidosis: acids added to the blood, and bicarbonate lost or chloride gained.",
    ],
    sections: [
      S("normal", "How the pH is held", [
        { p: "pH depends on the balance between carbon dioxide, which forms carbonic acid, and bicarbonate, which buffers acid. The relationship is why a change in either one changes pH, and why the other organ can compensate." },
        { p: "Buffers act at once. Bicarbonate in the blood is the main extracellular buffer. Haemoglobin buffers inside red cells. Proteins and phosphate buffer as well. Bone buffers a chronic acid load. Buffers limit the pH change. They do not remove the acid load." },
        { p: "The lungs remove carbon dioxide. If carbon dioxide rises, pH falls. Breathing more deeply or faster lowers carbon dioxide and raises pH. Breathing less raises carbon dioxide and lowers pH. This response is fast." },
        { p: "The kidneys control bicarbonate. They reabsorb filtered bicarbonate, mostly in the proximal tubule, and they make new bicarbonate when they secrete hydrogen ions into the urine. Acid is carried in the urine mainly on ammonia and phosphate, not as free hydrogen ions alone. This response is slower than breathing, and it is the long-term control." },
      ]),
      S("gases", "Reading a blood gas", [
        { p: "A typical arterial sample is read in this order: look at the pH, decide whether the main change is carbon dioxide or bicarbonate, then look at whether the other value has moved in the direction of compensation. Venous samples are often used in acute care. Venous pH and bicarbonate are close enough for many decisions, and the lactate and potassium are still useful. Venous carbon dioxide is higher than arterial, so it is not read as an arterial carbon dioxide." },
        { table: { wide: true, head: ["", "Normal arterial range", "What a change means"], rows: [
          ["pH", "7.35 to 7.45", "Below 7.35 is acidaemia. Above 7.45 is alkalaemia."],
          ["PaCO2", "About 4.7 to 6.0 kPa", "High means the lungs are holding carbon dioxide, or the body is compensating for a metabolic alkalosis. Low means over-breathing, or compensation for a metabolic acidosis."],
          ["Bicarbonate", "About 22 to 26 mmol/L", "Low means metabolic acidosis, or compensation for a respiratory alkalosis. High means metabolic alkalosis, or compensation for a chronic respiratory acidosis."],
          ["Base excess", "About −2 to +2 mmol/L", "Negative means a base deficit, as in metabolic acidosis. Positive means extra base, as in metabolic alkalosis."],
        ] } },
        { p: "If the pH is low and carbon dioxide is high, the primary problem is respiratory acidosis. If the pH is low and bicarbonate is low, the primary problem is metabolic acidosis. If the pH is high and carbon dioxide is low, the primary problem is respiratory alkalosis. If the pH is high and bicarbonate is high, the primary problem is metabolic alkalosis." },
        { p: "If the pH is normal but both carbon dioxide and bicarbonate are abnormal, either compensation has brought the pH back, or two processes are present together. The history decides which." },
      ]),
      S("resp-acid", "Respiratory acidosis", [
        { p: "Carbon dioxide is kept because ventilation is not clearing what the body makes. The pH falls and carbon dioxide is high." },
        { ul: [
          "Chronic obstructive pulmonary disease, where air trapping and poor gas exchange raise carbon dioxide over time.",
          "Severe asthma, when the person tires and can no longer over-breathe. A normal carbon dioxide in a severe asthma attack is a warning, because it should be low.",
          "Low respiratory drive from opioids, benzodiazepines, or a brain injury.",
          "Weak breathing muscles, as in Guillain–Barré syndrome, myasthenia, or severe muscle disease.",
          "Airway obstruction, and some chest wall problems such as severe kyphoscoliosis.",
        ] },
        { p: "In acute respiratory acidosis, bicarbonate rises only a little, because the kidney has not had time to act. In chronic respiratory acidosis, the kidney retains bicarbonate over days, so bicarbonate is clearly high and the pH is closer to normal. That high bicarbonate is compensation, not a separate metabolic alkalosis, if the history is chronic lung disease and carbon dioxide is high." },
        { p: "Treatment is to improve ventilation and treat the cause, including naloxone for opioid depression when that is the cause. Oxygen is given carefully in people who retain carbon dioxide, because their drive to breathe can depend partly on oxygen level. Oxygen is still given when they are hypoxic. The target saturation in a person at risk of retaining carbon dioxide is often 88 to 92%, rather than the usual 94 to 98%." },
      ]),
      S("resp-alk", "Respiratory alkalosis", [
        { p: "Carbon dioxide is blown off by over-breathing. The pH rises and carbon dioxide is low." },
        { ul: [
          "Anxiety or panic, with fast breathing.",
          "Pain, fever, and pregnancy, which raise ventilation.",
          "Hypoxia, including pneumonia, pulmonary embolism, and asthma early in an attack, when the person is still able to over-breathe.",
          "Salicylate poisoning, which stimulates breathing directly and also causes a metabolic acidosis. The mixed picture is a clue.",
          "Mechanical ventilation set too high.",
        ] },
        { p: "A low carbon dioxide makes the person feel tingling around the mouth and in the fingers, and can cause carpopedal spasm, because alkalosis increases calcium binding to albumin and lowers ionised calcium. The kidney compensates for a lasting respiratory alkalosis by excreting bicarbonate, so bicarbonate falls." },
      ]),
      S("met-acid", "Metabolic acidosis", [
        { p: "Bicarbonate is low, or acid has been added. The pH falls. Breathing increases to blow off carbon dioxide, which is compensation. The deep, sighing breathing of severe metabolic acidosis is called Kussmaul breathing." },
        { h3: "High anion gap" },
        { p: "An acid has been added, and its anion is not chloride. Bicarbonate is used up buffering that acid, and the unmeasured anion widens the gap. The anion gap is sodium minus chloride minus bicarbonate. A normal gap is roughly 8 to 12 mmol/L." },
        { ul: [
          "**Lactate**, from tissue hypoxia, sepsis, shock, or severe exercise. This is the common serious cause in hospital.",
          "**Ketones**, from diabetic ketoacidosis, starvation, or alcohol.",
          "**Kidney failure**, when acids such as sulphate and phosphate are not cleared. The gap is often high in advanced failure.",
          "**Poisons**: salicylate, methanol, and ethylene glycol. Methanol and ethylene glycol also raise the osmolar gap. Methanol injures the eyes. Ethylene glycol injures the kidneys and can form calcium oxalate crystals.",
        ] },
        { h3: "Normal anion gap" },
        { p: "Bicarbonate has been lost, or chloride has risen to replace it. The gap stays normal. This is also called a hyperchloraemic acidosis." },
        { ul: [
          "**Diarrhoea** loses bicarbonate from the gut. The kidney responds by making the urine more acidic.",
          "**[[Renal tubular acidosis]]**, where the kidney loses bicarbonate or cannot secrete acid.",
          "**Acetazolamide**, which blocks carbonic anhydrase and causes bicarbonate loss in the urine.",
          "**Large volumes of saline**, which add chloride.",
          "**Ureteric diversion** into bowel, where chloride is exchanged and bicarbonate is lost.",
        ] },
        { p: "Urine anion gap, or urine chloride, can help separate diarrhoea from renal tubular acidosis when the cause is unclear. In diarrhoea the kidney puts ammonium into the urine, and ammonium carries chloride, so urine chloride is high. In distal renal tubular acidosis the kidney cannot do this well, so urine chloride stays lower. The detail is less important at first than recognising the normal gap and looking for diarrhoea or a kidney cause." },
      ]),
      S("met-alk", "Metabolic alkalosis", [
        { p: "Bicarbonate is high and the pH rises. Breathing may slow a little, so carbon dioxide rises as compensation. Breathing cannot compensate fully, because slowing it too far lowers oxygen." },
        { ul: [
          "**Vomiting**, or nasogastric suction, loses stomach acid. The stomach makes new bicarbonate as it makes acid, and the lost acid leaves that bicarbonate behind in the blood. Volume is also lost, so the kidney holds sodium and keeps the alkalosis going.",
          "**Diuretics**, especially loop and thiazide diuretics, cause loss of fluid, sodium, and potassium. The kidney secretes more hydrogen ions as it reabsorbs sodium, and bicarbonate rises. Low potassium worsens this, because the kidney holds hydrogen ions back when it is short of potassium, and hydrogen ions move into cells.",
          "**Low potassium** itself helps maintain a metabolic alkalosis.",
          "**Too much alkali**, including large amounts of antacid, or bicarbonate given in treatment.",
          "**Primary hyperaldosteronism**, where aldosterone causes loss of hydrogen ions and potassium, and keeps sodium. Blood pressure is high.",
        ] },
        { p: "Vomiting alkalosis is usually chloride-responsive: replacing saline and potassium lets the kidney excrete the extra bicarbonate. Urine chloride is low, because the kidney is holding chloride. Alkalosis from hyperaldosteronism is not corrected by saline alone, and urine chloride is higher. Treatment of vomiting alkalosis is fluid with sodium chloride, and potassium if it is low, plus treatment of the vomiting. Stopping the diuretic, if it is safe to stop, allows correction of the diuretic form." },
      ]),
      S("mixed", "Compensation in one view", [
        { table: { wide: true, head: ["Primary problem", "pH", "Main change", "Compensation"], rows: [
          ["Respiratory acidosis", "Down, or toward normal if chronic", "Carbon dioxide high", "Kidneys keep bicarbonate, more so if chronic"],
          ["Respiratory alkalosis", "Up", "Carbon dioxide low", "Kidneys lose bicarbonate"],
          ["Metabolic acidosis", "Down", "Bicarbonate low", "Breathing lowers carbon dioxide"],
          ["Metabolic alkalosis", "Up", "Bicarbonate high", "Breathing raises carbon dioxide a little"],
        ] } },
        { p: "Compensation does not push the pH past normal. If the pH has crossed to the other side, a second primary process is present. A low bicarbonate with a carbon dioxide that has not fallen as expected means a respiratory acidosis is present as well as the metabolic acidosis." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Calling a high carbon dioxide a metabolic problem, or a low bicarbonate a respiratory problem, without looking at both.",
          "Calling the high bicarbonate of chronic carbon dioxide retention a primary metabolic alkalosis.",
          "Forgetting the anion gap, and treating diabetic ketoacidosis and diarrhoea as the same metabolic acidosis.",
          "Missing lactate, ketones, and poisons as the high-gap causes.",
          "Treating a normal carbon dioxide in acute severe asthma as reassuring.",
          "Saying compensation returns the pH fully to normal and removes the need to treat the cause.",
          "Missing salicylate when there is a respiratory alkalosis and a metabolic acidosis together.",
        ] },
      ]),
    ],
    said: [
      "Chronic carbon dioxide retention is often called a metabolic alkalosis because bicarbonate is high.",
      "Diarrhoea and ketoacidosis are often put in the same anion-gap group.",
    ],
  },

  "Concentrating the urine": {
    block: "Renal", group: "Physiology", sources: "standard undergraduate renal physiology",
    key: [
      "The kidney can pass urine more dilute than plasma, or more concentrated, so that water balance can change without a matching change in salt.",
      "Concentration needs two things: a salty medulla, and antidiuretic hormone so that water can leave the collecting duct into that medulla.",
      "The loop of Henle builds the salty medulla by pumping salt out of the thick ascending limb, which water cannot follow.",
      "Antidiuretic hormone inserts aquaporin-2 water channels into the collecting duct. Without it, the duct stays impermeable to water and dilute urine is passed.",
    ],
    sections: [
      S("why", "Why concentration matters", [
        { p: "Plasma osmolality is kept near 280 to 295 mOsm/kg. If the body takes in more water than it needs, the kidney passes dilute urine and keeps the salt. If the body is short of water, the kidney passes concentrated urine and keeps the water. A healthy kidney can dilute urine to about 50 mOsm/kg and concentrate it to about 1200 mOsm/kg." },
        { p: "Osmolality is the number of dissolved particles in a kilogram of water. Sodium, glucose, and urea are the main particles in plasma. Urine osmolality tells you more about concentration than volume alone, because a large volume of salty urine and a small volume of dilute urine are different problems." },
      ]),
      S("loop", "How the medulla becomes salty", [
        { p: "The loop of Henle acts as a countercurrent multiplier. Fluid goes down the descending limb and back up the ascending limb, in opposite directions, which multiplies a small salt difference into a large gradient from the cortex to the deep medulla." },
        { ul: [
          "The **thick ascending limb** pumps sodium, potassium, and chloride out into the medulla. It does not let water follow. The fluid inside becomes dilute, which is why this segment is called the diluting segment. The tissue outside becomes salty.",
          "The **descending limb** lets water leave into the salty medulla, and salt does not freely enter. The fluid inside becomes more concentrated as it goes deeper.",
          "Fluid then rounds the bend and is pumped out again on the way up, so salt is left in the medulla and dilute fluid leaves the loop toward the distal tubule.",
        ] },
        { p: "Urea adds to the medullary saltiness. In the presence of antidiuretic hormone, urea is reabsorbed from the inner medullary collecting duct and helps draw water out. A low protein diet reduces urea and can reduce the maximum concentrating ability." },
        { p: "The **vasa recta** are capillaries that loop beside the loops of Henle. They supply the medulla without washing the salt gradient away, because they take up salt on the way down and release it on the way up, while doing the reverse with water. Fast blood flow through the medulla washes the gradient out and reduces concentrating ability." },
        { p: "Loop diuretics block the pump in the thick ascending limb. Salt stays in the tubule, the medulla becomes less salty, and the kidney cannot concentrate urine properly. That is one reason they cause a large volume of urine. See [[Loop and thiazide diuretics]]." },
      ]),
      S("adh", "What antidiuretic hormone does", [
        { p: "Antidiuretic hormone, also called vasopressin, is made in the hypothalamus and released from the posterior pituitary. The main stimulus is a rise in plasma osmolality, sensed by osmoreceptors in the hypothalamus. A fall in blood volume or blood pressure also releases it, through stretch receptors, and this stimulus can override osmolality when volume is low. That is why a dry person can hold water even when sodium is already falling." },
        { p: "Antidiuretic hormone binds V2 receptors on principal cells of the collecting duct. Vesicles containing aquaporin-2 channels move to the membrane facing the urine. Water then leaves the duct, follows the osmotic pull of the salty medulla, and returns to the blood through aquaporins on the other side of the cell. The urine left behind is concentrated, and its volume falls." },
        { p: "When antidiuretic hormone is absent, aquaporin-2 channels are removed from the membrane. Water stays in the duct, and dilute urine is passed. Alcohol inhibits antidiuretic hormone release, which is why it increases urine volume. Caffeine and a large water load have a similar direction of effect, for different reasons." },
        { p: "Antidiuretic hormone also acts on V1 receptors on vessels and causes constriction, which supports blood pressure when volume is low. The water effect is the one that concentrates urine." },
      ]),
      S("dilute", "How dilute urine is made", [
        { p: "Dilute urine starts with the thick ascending limb, which removes salt and leaves fluid that is already more dilute than plasma. If antidiuretic hormone is low, the distal tubule and collecting duct do not reabsorb that water, and they continue to reabsorb some salt. The urine becomes more dilute still. Dilution therefore needs salt removal without water following, and a collecting duct that water cannot leave." },
      ]),
      S("failure", "When concentration fails", [
        { ul: [
          "**Not enough antidiuretic hormone**, called cranial diabetes insipidus. The pituitary does not release enough. Urine stays dilute and volume is high. Plasma becomes concentrated, and sodium rises if the person cannot drink enough. Water deprivation does not concentrate the urine. Giving desmopressin, a synthetic analogue, does concentrate it, because the kidney itself can respond.",
          "**The kidney does not respond to antidiuretic hormone**, called nephrogenic diabetes insipidus. Causes include lithium, hypercalcaemia, hypokalaemia, and inherited faults of the V2 receptor or aquaporin-2. Water deprivation does not concentrate the urine, and desmopressin does not either, because the fault is in the kidney.",
          "**A washed-out medulla**, from loop diuretics, or from loss of the gradient in some kidney diseases, limits how concentrated the urine can become.",
          "**Too much antidiuretic hormone**, the syndrome of inappropriate ADH secretion, concentrates urine when it should be dilute. Water is kept, plasma sodium falls, and the urine is inappropriately concentrated for the low plasma osmolality. Causes include small-cell lung cancer, pneumonia, brain injury, and drugs such as SSRIs and carbamazepine.",
        ] },
        { p: "In primary polydipsia the person drinks a large amount. Antidiuretic hormone is suppressed, urine is dilute, and plasma sodium tends to be low or low-normal, not high. In diabetes insipidus the person drinks because water is being lost, and plasma sodium tends to be high or high-normal. The direction of the sodium helps separate them." },
      ]),
      S("thirst", "Thirst and sodium", [
        { p: "Thirst is driven by a rise in plasma osmolality and by a fall in volume. It is the other half of water balance: the kidney can keep water, but only drinking replaces water that has been lost. A person who cannot drink, or cannot ask for a drink, becomes hypernatraemic if water loss continues." },
        { p: "Sodium concentration reflects water balance more than total body sodium. A high sodium usually means too little water for the sodium present. A low sodium usually means too much water for the sodium present, which can happen with water retention even when total body sodium is high, as in heart failure." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Saying the descending limb pumps salt out. The thick ascending limb pumps salt, and water cannot follow.",
          "Saying antidiuretic hormone pumps sodium. It allows water to leave the collecting duct.",
          "Forgetting that concentration needs both a salty medulla and a duct that water can cross.",
          "Giving lithium cranial diabetes insipidus. Lithium causes nephrogenic diabetes insipidus.",
          "Saying desmopressin concentrates the urine in nephrogenic diabetes insipidus. The kidney cannot respond.",
          "Placing the water channels on the wrong stimulus. They are inserted when antidiuretic hormone is present.",
          "Calling a low sodium a lack of salt in every case. It is often too much water for the sodium present.",
        ] },
      ]),
      S("vs", "Cranial or nephrogenic?", [
        { table: { cmp: true, head: ["", "Cranial diabetes insipidus", "Nephrogenic diabetes insipidus"], rows: [
          ["Fault", "Too little antidiuretic hormone", "Kidney does not respond"],
          ["Common cause", "Pituitary or hypothalamic disease", "Lithium, high calcium, low potassium"],
          ["Urine", "Dilute, large volume", "Dilute, large volume"],
          ["After desmopressin", "Urine concentrates", "Urine stays dilute"],
          ["Antidiuretic hormone level", "Low", "High, because the body is trying to respond"],
        ] } },
      ]),
    ],
    said: [
      "The salt pump is often placed in the descending limb.",
      "Lithium is often called a cause of cranial rather than nephrogenic diabetes insipidus.",
    ],
  },

  "Potassium handling": {
    block: "Renal", group: "Physiology", sources: "standard undergraduate physiology",
    key: [
      "Almost all body potassium is inside cells. The small amount outside cells has to stay in a narrow range, because it sets how easily nerve and muscle fire.",
      "Most filtered potassium is reabsorbed in the proximal tubule and the loop of Henle. The amount that finally leaves the body is decided mainly in the collecting duct.",
      "Principal cells secrete potassium. Aldosterone, a high sodium delivery to the distal nephron, and a high flow rate all increase that secretion.",
      "Insulin, adrenaline, and alkalosis move potassium into cells. Acidosis, insulin deficiency, and cell breakdown move it out.",
      "The kidney is the main route out. The gut loses some potassium, and diarrhoea can cause a large loss.",
    ],
    sections: [
      S("why", "Why the balance matters", [
        { p: "The normal plasma potassium is about 3.5 to 5.3 mmol/L. The concentration inside cells is much higher, around 140 mmol/L. The difference is held by the sodium-potassium pump, which moves sodium out of the cell and potassium in. That difference creates the resting membrane potential." },
        { p: "If extracellular potassium falls, the membrane becomes harder to excite in some tissues, and muscle weakness, ileus, and ECG changes can follow. If it rises, the membrane sits closer to its firing threshold and then cannot fire properly, which is why hyperkalaemia causes weakness and dangerous heart rhythms. Small movements of potassium into or out of cells change the plasma level quickly, without any change in total body potassium." },
      ]),
      S("shift", "Movement into and out of cells", [
        { p: "This movement decides the plasma potassium from minute to minute. It does not decide the total amount in the body." },
        { ul: [
          "**Insulin** stimulates the sodium-potassium pump and moves potassium into cells. A meal raises insulin, and potassium from the meal moves into cells with the glucose. This is why insulin with glucose lowers plasma potassium in [[Hyperkalaemia]].",
          "**Adrenaline**, acting at beta-2 receptors, moves potassium into cells. Salbutamol does the same, which is why it is used as an extra treatment for high potassium. A beta blocker reduces this shift.",
          "**Alkalosis** moves potassium into cells, as hydrogen ions leave cells to buffer the blood. Acidosis moves potassium out, as hydrogen ions enter cells. The effect is stronger with a mineral acidosis than with an organic acidosis such as lactic acidosis, where the shift is smaller.",
          "**A rise in plasma osmolality**, as in severe hyperglycaemia, draws water out of cells and potassium comes with it, so plasma potassium can rise even when the body is short of potassium.",
          "**Cell breakdown**, including [[Rhabdomyolysis]], tumour lysis, and haemolysis, releases intracellular potassium.",
          "**Exercise** releases some potassium from muscle. The rise is usually small and short.",
        ] },
      ]),
      S("kidney", "What the nephron does", [
        { p: "Potassium is freely filtered. About two thirds is reabsorbed in the proximal tubule, following sodium and water. The thick ascending limb reabsorbs more, through the sodium-potassium-chloride cotransporter. Loop diuretics block that transporter, so more potassium stays in the tubule and is lost." },
        { p: "In the collecting duct, principal cells secrete potassium. Sodium enters the cell from the urine through sodium channels, which makes the lumen more negative and favours potassium leaving the cell into the urine. Potassium then leaves through potassium channels. The sodium-potassium pump brings potassium into the cell from the blood side, so there is potassium available to secrete." },
        { ul: [
          "**Aldosterone** increases sodium channels, potassium channels, and the sodium-potassium pump. More sodium is reabsorbed and more potassium is secreted. Low aldosterone does the opposite, and potassium rises. See [[Renin, angiotensin and aldosterone]].",
          "**More sodium delivered** to the collecting duct gives more sodium to reabsorb, which increases potassium secretion. Loop and thiazide diuretics increase distal sodium delivery, so they increase potassium loss.",
          "**A faster flow** through the collecting duct carries secreted potassium away, so the gradient for more secretion is kept. Low flow reduces potassium loss.",
          "**A high plasma potassium** itself increases secretion, both directly and by releasing aldosterone.",
          "**Alkalosis** increases potassium secretion. Acidosis reduces it, which is one reason acidosis and hyperkalaemia occur together.",
          "**Non-reabsorbable anions** in the distal tubule, such as bicarbonate during vomiting alkalosis, keep the lumen negative and increase potassium loss.",
        ] },
        { p: "Intercalated cells can reabsorb potassium when the body is short of it, using a pump that takes potassium in and puts hydrogen ions out. Potassium depletion therefore tends to retain hydrogen ions, and severe potassium depletion can maintain a metabolic alkalosis." },
        { p: "Amiloride blocks the sodium channel in the collecting duct. Less sodium enters, the lumen is less negative, and less potassium is secreted. Spironolactone blocks aldosterone, so the channels are not increased. Both spare potassium. Trimethoprim blocks the same sodium channel as amiloride, which is why it can raise potassium." },
      ]),
      S("low", "Low potassium", [
        { p: "Hypokalaemia is a plasma potassium below about 3.5 mmol/L. The total body store may be low, or potassium may have moved into cells." },
        { ul: [
          "**Loss from the gut**: diarrhoea, vomiting, and villous adenoma. Vomiting causes loss partly through the kidney, because the alkalosis and the aldosterone response to volume loss increase potassium secretion.",
          "**Loss from the kidney**: loop and thiazide diuretics, vomiting, hyperaldosteronism, and renal tubular acidosis types 1 and 2.",
          "**Shift into cells**: insulin, salbutamol, alkalosis, and refeeding, when insulin rises as food returns and potassium moves into cells.",
          "**Low magnesium** makes potassium loss harder to correct, because magnesium is needed for the kidney to hold potassium. Magnesium is checked when potassium will not rise.",
        ] },
        { p: "Weakness, cramps, constipation, and a paralysis that can be severe are the muscle effects. The ECG may show flattened T waves, ST depression, and a U wave, which is a wave after the T wave. Arrhythmias are more likely, especially if the person takes digoxin, because low potassium increases digoxin toxicity." },
        { p: "Replacement is oral when the person can swallow and the level is not dangerously low. Intravenous potassium is given slowly, diluted, and with monitoring, because a fast infusion can stop the heart. The usual maximum rate on a ward is limited by local protocol, and faster replacement needs cardiac monitoring. Potassium chloride is used when there is also a chloride deficit, as after vomiting." },
      ]),
      S("high", "High potassium", [
        { p: "The causes, the ECG, and the emergency treatment are set out in [[Hyperkalaemia]]. From the handling point of view, a high potassium means one or more of: potassium has left cells, the kidney is not secreting enough, or the intake exceeds what a failing kidney can clear. A healthy kidney can increase excretion, so diet alone rarely causes severe hyperkalaemia unless excretion is already limited." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Saying most potassium is outside cells. Almost all of it is inside cells.",
          "Saying the proximal tubule decides the final excretion. It reabsorbs most of the filtered potassium. The collecting duct decides how much is secreted.",
          "Saying aldosterone keeps potassium. It causes potassium secretion.",
          "Forgetting that insulin moves potassium into cells, including during treatment of diabetic ketoacidosis.",
          "Missing low magnesium as a reason potassium stays low.",
          "Calling a shift into cells a loss from the body. The total can be unchanged.",
          "Giving intravenous potassium quickly on a general ward without dilution and monitoring.",
        ] },
      ]),
      S("vs", "What moves potassium", [
        { table: { cmp: true, head: ["", "Lowers plasma potassium", "Raises plasma potassium"], rows: [
          ["Hormones and drugs", "Insulin, salbutamol", "Beta blocker reduces the shift in; suxamethonium releases it"],
          ["Acid-base", "Alkalosis", "Acidosis"],
          ["Kidney", "Aldosterone, loop and thiazide diuretics", "Kidney failure, ACE inhibitor, spironolactone, amiloride"],
          ["Cells", "Refeeding", "Rhabdomyolysis, haemolysis"],
        ] } },
      ]),
    ],
    said: [
      "Aldosterone is often said to retain potassium.",
      "The proximal tubule is often named as the site that sets final potassium excretion.",
    ],
  },
};
