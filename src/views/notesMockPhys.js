const S = (id, title, blocks) => ({ id, title, blocks });

export const PHYS_NOTES = {
  "The nephron and filtration": {
    block: "Renal", group: "Physiology", sources: "standard undergraduate renal physiology",
    key: [
      "The nephron is the working unit of the kidney. Each kidney has about a million. Each has a glomerulus, which filters blood, and a tubule, which takes back what the body needs and leaves the rest as urine.",
      "Filtration happens in the glomerulus because pressure in the glomerular capillaries pushes water and small solutes out into Bowman's capsule.",
      "The glomerular filtration rate is about 125 ml a minute in a young adult, or about 180 litres a day. Almost all of that fluid is reabsorbed. Urine volume is usually about 1 to 2 litres a day.",
      "The filtration barrier lets water, ions, glucose, and small waste molecules through. It holds back cells and most proteins.",
    ],
    sections: [
      S("parts", "The parts of the nephron", [
        { p: "Blood enters the glomerular capillaries from an afferent arteriole and leaves by an efferent arteriole. The efferent arteriole then forms a second capillary network around the tubule, the peritubular capillaries, which take up the water and solutes the tubule reabsorbs. In the deep nephrons, these vessels also form the vasa recta, which run beside the loop of Henle." },
        { ul: [
          "**Bowman's capsule** surrounds the glomerular capillaries and collects the filtrate.",
          "**The proximal convoluted tubule** reabsorbs most of the filtered water, sodium, chloride, bicarbonate, glucose, and amino acids. Reabsorption here is large and not finely adjusted from hour to hour. Glucose is taken back with sodium by cotransporters. If the filtered glucose exceeds what these transporters can carry, glucose appears in the urine. That threshold is around a plasma glucose of 10 to 11 mmol/L, which is why glycosuria appears in uncontrolled diabetes.",
          "**The loop of Henle** dips into the medulla. The thin descending limb lets water leave and does not pump salt out. The thick ascending limb pumps sodium, potassium, and chloride out and does not let water follow. This is what makes the medulla salty and the fluid in the tubule dilute. See [[Concentrating the urine]].",
          "**The distal convoluted tubule** reabsorbs some sodium and chloride, and takes part in calcium handling. Thiazide diuretics act here.",
          "**The collecting duct** is where the final volume and composition are adjusted. Aldosterone increases sodium reabsorption and potassium secretion here. Antidiuretic hormone inserts water channels, called aquaporins, so water can leave the duct and the urine can become concentrated. Without antidiuretic hormone the duct stays poorly permeable to water, and dilute urine is passed.",
        ] },
        { p: "The juxtaglomerular apparatus sits where the distal tubule passes the arterioles of its own glomerulus. Macula densa cells in the tubule sense the sodium chloride reaching that point. Granular cells in the afferent arteriole release renin when perfusion falls, when sympathetic nerves fire, or when less sodium chloride reaches the macula densa. See [[Renin, angiotensin and aldosterone]]." },
      ]),
      S("barrier", "The filtration barrier", [
        { p: "Fluid leaving the capillary crosses three layers:" },
        { ul: [
          "**The capillary endothelium**, which has windows, called fenestrations. Cells do not pass. The windows are large enough for water and small solutes.",
          "**The glomerular basement membrane**, a mesh of collagen and other proteins. It is a major barrier to protein. Its negative charge also holds back albumin, which is negatively charged.",
          "**Podocytes**, cells whose foot processes wrap the capillary. Slit diaphragms between the foot processes form the final filter. If the foot processes flatten and the slits are lost, as in minimal change disease, albumin crosses into the urine.",
        ] },
        { p: "Size and charge both matter. Small molecules pass freely, so their concentration in the filtrate is close to their concentration in plasma. Albumin is held back in health, so only a tiny amount is filtered, and most of that is reabsorbed in the proximal tubule. Red cells in the urine mean the barrier, or the urinary tract, has been breached. Protein in large amounts means the barrier is leaking." },
      ]),
      S("forces", "The forces that filter", [
        { p: "Net filtration pressure is the glomerular capillary hydrostatic pressure, minus the hydrostatic pressure in Bowman's capsule, minus the oncotic pressure of the blood in the capillary." },
        { ul: [
          "**Glomerular capillary hydrostatic pressure** is the main force pushing fluid out. It is about 55 mmHg, higher than in most capillaries, because the arteriole arrangement holds pressure in the tuft. It stays relatively steady across a range of blood pressures, which is autoregulation.",
          "**Bowman's capsule hydrostatic pressure** pushes back, and is about 15 mmHg. If the tubule or the ureter is blocked, this pressure rises and filtration falls.",
          "**Glomerular capillary oncotic pressure** also pushes back, because plasma proteins stay in the capillary and hold water. It rises along the capillary as water leaves and protein is concentrated. It is about 30 mmHg on average.",
        ] },
        { p: "A rough net pressure is 55 minus 15 minus 30, which is about 10 mmHg outward. The exact numbers vary between texts. The relationships matter more than memorising one set: raise capillary pressure and filtration rises; raise capsule pressure, as in obstruction, and filtration falls; lower capillary pressure, as in shock, and filtration falls." },
        { p: "Glomerular filtration rate also depends on how permeable the barrier is and on the surface area available to filter. Inflammation that swells the glomerulus reduces that area, which is one reason filtration falls in [[Glomerulonephritis]]." },
      ]),
      S("auto", "Keeping filtration steady", [
        { p: "Filtration should not swing wildly when blood pressure changes during the day. Two local mechanisms hold glomerular blood flow and filtration fairly steady between about 80 and 180 mmHg mean arterial pressure. Outside that range, filtration follows pressure more closely, which is why severe hypotension reduces urine output." },
        { ul: [
          "**The myogenic response.** If pressure in the afferent arteriole rises, the arteriole wall is stretched and the smooth muscle contracts. The vessel narrows, so the rise in pressure is not fully passed on to the glomerulus. If pressure falls, the arteriole relaxes.",
          "**Tubuloglomerular feedback.** If filtration rises, more sodium chloride reaches the macula densa. The macula densa signals the afferent arteriole to constrict, which lowers filtration back toward normal. If less sodium chloride arrives, the afferent arteriole dilates and renin is released.",
        ] },
        { p: "The afferent and efferent arterioles change filtration pressure in opposite ways when they constrict. Afferent constriction lowers flow into the glomerulus and lowers filtration. Efferent constriction holds blood in the glomerulus and raises filtration pressure, up to a point. Angiotensin II constricts the efferent arteriole more than the afferent, which helps preserve filtration when kidney blood flow falls. An ACE inhibitor removes that efferent constriction, so filtration pressure falls. That is useful in chronic proteinuric disease, and harmful when filtration is already being held up by angiotensin, as in dehydration or narrowed kidney arteries. An NSAID removes prostaglandin-mediated dilation of the afferent arteriole, so filtration falls when the kidney was relying on that dilation." },
      ]),
      S("clearance", "Clearance and the filtration rate", [
        { p: "Clearance is the volume of plasma cleared of a substance in a unit of time. If a substance is freely filtered, not reabsorbed, and not secreted, its clearance equals the glomerular filtration rate. Inulin behaves this way and is the reference measure, but it is not used in routine care." },
        { p: "Creatinine is used instead. It is made from muscle at a fairly steady rate and is freely filtered. A small amount is secreted by the tubule, so creatinine clearance slightly overestimates the true filtration rate. As filtration falls, secretion accounts for a larger share, so the overestimate grows. Creatinine clearance can be measured from a timed urine collection and a blood level. eGFR estimates the same thing from the blood creatinine, age, and sex, without a urine collection." },
        { p: "A substance that is filtered and then fully reabsorbed, such as glucose in health, has a clearance near zero. A substance that is filtered and also secreted, such as PAH, has a clearance higher than the filtration rate. PAH clearance is used as a measure of kidney plasma flow, because almost all PAH arriving at the kidney is removed into the urine in one pass at low concentrations." },
        { p: "Filtration fraction is the glomerular filtration rate divided by the kidney plasma flow. It is normally about 0.2, meaning about a fifth of the plasma passing through the glomeruli is filtered. The rest continues into the efferent arteriole." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Saying the proximal tubule is where the final urine volume is decided. Most reabsorption happens there, but the final adjustment is in the collecting duct.",
          "Forgetting that the thick ascending limb moves salt and not water.",
          "Making oncotic pressure a force that favours filtration. It opposes filtration.",
          "Making capsule pressure a force that favours filtration. It opposes filtration, and obstruction raises it.",
          "Saying glucose is never filtered. It is filtered, and then reabsorbed until the transporters are saturated.",
          "Treating eGFR as accurate during a changing creatinine, or in a person whose muscle mass is far from average.",
          "Reversing the effect of afferent and efferent constriction.",
        ] },
      ]),
      S("vs", "What changes filtration", [
        { table: { cmp: true, head: ["Change", "Effect on filtration", "Why"], rows: [
          ["Afferent arteriole constricts", "Falls", "Less blood enters, capillary pressure falls"],
          ["Efferent arteriole constricts", "Rises at first", "Blood stays in the glomerulus, capillary pressure rises"],
          ["Ureter blocked", "Falls", "Pressure in Bowman's capsule rises"],
          ["Plasma protein falls", "Rises slightly", "Oncotic opposition is weaker"],
          ["Mean arterial pressure falls below autoregulation", "Falls", "Capillary pressure can no longer be held"],
          ["ACE inhibitor in a kidney relying on angiotensin", "Falls", "Efferent constriction is lost"],
        ] } },
      ]),
    ],
    said: [
      "Capsule pressure and oncotic pressure are often placed on the side of the forces that cause filtration.",
      "The collecting duct and the proximal tubule are often swapped when asked where urine is finally adjusted.",
    ],
  },

  "Renin, angiotensin and aldosterone": {
    block: "Renal", group: "Physiology", sources: "standard undergraduate physiology",
    key: [
      "The renin–angiotensin–aldosterone system defends blood volume and blood pressure when they fall.",
      "Renin is released by the kidney. It cuts angiotensinogen into angiotensin I. ACE, mainly in the lung, converts angiotensin I to angiotensin II.",
      "Angiotensin II constricts vessels, releases aldosterone, releases antidiuretic hormone, and makes the person thirsty. It also constricts the efferent arteriole, which helps hold up filtration pressure.",
      "Aldosterone makes the collecting duct keep sodium and lose potassium and hydrogen ions. Water follows the sodium, so volume returns without the fluid being stored as pure water.",
    ],
    sections: [
      S("release", "What releases renin", [
        { p: "Renin is an enzyme released by granular cells in the wall of the afferent arteriole. Three signals increase its release:" },
        { ul: [
          "**Low pressure in the afferent arteriole**, sensed by the granular cells themselves. A fall in kidney perfusion, from bleeding, dehydration, or a narrowed kidney artery, does this.",
          "**Low sodium chloride at the macula densa.** If filtration falls, or less sodium reaches the distal tubule, the macula densa signals for renin release.",
          "**Sympathetic nerves** to the kidney, acting through beta-1 receptors. A beta blocker reduces this stimulus, which is one reason it lowers renin.",
        ] },
        { p: "Renin release falls when kidney perfusion pressure is high, when sodium delivery to the macula densa is high, and when angiotensin II itself feeds back to inhibit renin." },
      ]),
      S("cascade", "The cascade", [
        { p: "The liver makes angiotensinogen and releases it into the blood. Renin splits angiotensinogen to angiotensin I, which has little effect of its own. Angiotensin-converting enzyme, ACE, removes two amino acids from angiotensin I and makes angiotensin II. ACE sits on the endothelium, especially in the lung, so much of the conversion happens as blood passes through the lungs. ACE also breaks down bradykinin. When ACE is blocked, bradykinin can accumulate, which is why an ACE inhibitor can cause a dry cough, and rarely angioedema." },
        { p: "Angiotensin II acts through AT1 receptors. An angiotensin receptor blocker, such as losartan, blocks that receptor. It does not block ACE, so bradykinin is not increased and cough is much less common." },
      ]),
      S("actions", "What angiotensin II does", [
        { ul: [
          "**Constricts arterioles**, which raises total peripheral resistance and blood pressure within seconds to minutes.",
          "**Releases aldosterone** from the zona glomerulosa of the adrenal cortex. Aldosterone acts over hours, because it changes which proteins the tubule cells make.",
          "**Constricts the efferent arteriole** more than the afferent arteriole. Glomerular capillary pressure is held up, so filtration is protected when kidney blood flow has fallen. This is why blocking angiotensin can reduce filtration in a person whose kidneys are under-perfused.",
          "**Increases sodium reabsorption** in the proximal tubule, which helps restore volume.",
          "**Releases antidiuretic hormone** from the posterior pituitary, so the collecting duct reabsorbs more water.",
          "**Causes thirst**, through the hypothalamus, so the person drinks.",
          "**Increases sympathetic activity**, which supports blood pressure.",
          "Over a longer time, it promotes growth of heart and vessel muscle. This is one reason long-term blockade is useful after heart failure and in proteinuric kidney disease, beyond the immediate effect on blood pressure.",
        ] },
      ]),
      S("aldo", "What aldosterone does", [
        { p: "Aldosterone enters principal cells of the collecting duct and increases sodium channels on the side facing the urine, and the sodium-potassium pump on the side facing the blood. Sodium is reabsorbed from the urine into the blood. The movement of sodium makes the tubule lumen more negative, which helps potassium and hydrogen ions move into the urine." },
        { p: "The result is sodium kept, potassium lost, and hydrogen ions lost. Water follows the sodium by osmosis, so extracellular volume rises. Because water follows sodium, plasma sodium concentration does not rise in the way it would if only water were retained." },
        { p: "Aldosterone is also released by a high plasma potassium, even when volume is normal. That is a direct effect on the adrenal cortex, and it is a main defence against hyperkalaemia. Angiotensin II and a high potassium are the two main stimuli. ACTH has a smaller, short-lived effect." },
        { p: "Spironolactone and eplerenone block the aldosterone receptor. They keep sodium excretion higher and reduce potassium loss, so they are potassium-sparing diuretics. Amiloride blocks the sodium channel that aldosterone increases, and also spares potassium." },
      ]),
      S("states", "What the levels tell you", [
        { p: "Renin and aldosterone move in ways that identify the cause of high blood pressure or a potassium disturbance. The pattern is more useful than either hormone alone." },
        { table: { wide: true, head: ["State", "Renin", "Aldosterone", "What is happening"], rows: [
          ["Low blood volume", "High", "High", "The system is responding as it should"],
          ["Primary hyperaldosteronism, Conn's syndrome", "Low", "High", "The adrenal makes aldosterone on its own. Sodium is kept, blood pressure rises, and potassium may be low. High blood pressure suppresses renin."],
          ["Renal artery stenosis", "High", "High", "The kidney sees low pressure and releases renin, which raises aldosterone and blood pressure"],
          ["ACE inhibitor or ARB", "High", "Low", "Angiotensin II is blocked or not made, so aldosterone falls and renin rises because feedback is lost"],
        ] } },
        { p: "Primary hyperaldosteronism should be thought of when hypertension comes with a low potassium, or when blood pressure is hard to control. A low potassium is a clue, not a requirement: many people with it have a normal potassium. The aldosterone-to-renin ratio is high, because aldosterone is high and renin is low." },
      ]),
      S("drugs", "Drugs that act on this system", [
        { ul: [
          "**ACE inhibitors**, such as ramipril, block formation of angiotensin II. Blood pressure falls, aldosterone falls, and efferent constriction falls. Cough and angioedema are the effects linked to bradykinin. Potassium can rise, because aldosterone is lower. Creatinine can rise, and a rise up to about 30% that then settles can be accepted.",
          "**Angiotensin receptor blockers**, such as losartan, block the AT1 receptor. The blood pressure, potassium, and creatinine effects are similar. Cough is uncommon.",
          "**Aldosterone antagonists**, such as spironolactone, block the receptor. Potassium can rise. Spironolactone also acts at androgen receptors, which can cause breast tenderness or enlargement in men. Eplerenone is more selective and is less likely to do that.",
          "**Beta blockers** reduce renin release, which is one part of their effect on blood pressure.",
          "**Direct renin inhibitors** block the first step. They are used less often.",
        ] },
        { p: "ACE inhibitors and ARBs are held in dehydration and in [[Acute kidney injury]], because the kidney may be relying on angiotensin II to keep filtering. They are also avoided in pregnancy, because the system is needed for fetal kidney development. Combining an ACE inhibitor with an ARB adds high potassium and kidney injury without a matching benefit, and is not used for this purpose." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Saying renin converts angiotensin I to angiotensin II. Renin makes angiotensin I. ACE makes angiotensin II.",
          "Placing ACE mainly in the kidney. It acts mainly on endothelium, especially in the lung.",
          "Saying aldosterone raises potassium. It causes potassium loss.",
          "Saying aldosterone retains water directly, as antidiuretic hormone does. Aldosterone retains sodium, and water follows.",
          "Giving primary hyperaldosteronism a high renin. Renin is low, because blood pressure and volume suppress it.",
          "Forgetting that angiotensin II protects filtration by constricting the efferent arteriole.",
          "Expecting cough with an ARB as often as with an ACE inhibitor.",
        ] },
      ]),
    ],
    said: [
      "Renin and ACE are often given each other's step.",
      "Aldosterone is often described as retaining water on its own, or as raising potassium.",
    ],
  },
};
