const S = (id, title, blocks) => ({ id, title, blocks });

export const RENAL_NOTES_4 = {
  "Haemolytic uraemic syndrome": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching",
    key: [
      "Haemolytic uraemic syndrome is a thrombotic microangiopathy: small vessels are blocked by platelet thrombi, red cells are torn as they pass, and platelets are used up.",
      "The three findings are haemolytic anaemia, a low platelet count, and acute kidney injury.",
      "The usual childhood form follows infection with Shiga toxin-producing E. coli, often O157, after bloody diarrhoea.",
      "A blood film shows red cell fragments, called schistocytes. Clotting times are usually normal, which helps separate this from disseminated intravascular coagulation.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "In a thrombotic microangiopathy, the lining of small vessels is injured. Platelets stick to the damaged lining and form tiny clots. The clots narrow the vessel. Red cells forced through are sheared, so they break. The marrow releases young red cells, and lactate dehydrogenase rises because it spills from broken cells. Platelets are consumed, so the count falls. Organs whose small vessels are hit hardest then fail. In haemolytic uraemic syndrome, that organ is mainly the kidney." },
        { p: "The anaemia is not caused by bleeding from a low platelet count in the usual case. It is caused by red cells being destroyed in the vessels. That is why it is called a microangiopathic haemolytic anaemia." },
      ]),
      S("causes", "Causes", [
        { h3: "Shiga toxin-associated disease" },
        { p: "This is the typical form, and it is most common in children. Shiga toxin-producing E. coli, often serotype O157:H7, is caught from undercooked beef, unpasteurised milk, contaminated water, or contact with infected faeces, including on farms. The toxin damages vessel lining, especially in the kidney." },
        { p: "The illness starts with abdominal pain and diarrhoea, which becomes bloody. Haemolytic uraemic syndrome follows a few days later, often as the diarrhoea is settling. Urine output falls, the child becomes pale and tired, and bruising or petechiae may appear. Not every child with this infection develops the kidney disease." },
        { h3: "Atypical disease" },
        { p: "Atypical haemolytic uraemic syndrome is not caused by Shiga toxin. It is usually caused by uncontrolled activation of the alternative complement pathway, from an inherited complement fault or from an antibody against a complement regulator. It can start without diarrhoea, can recur, and can run in families. It can also follow pregnancy, infection, or a drug, when the complement control was already weak." },
        { h3: "Secondary causes" },
        { p: "A similar picture can follow some drugs, including calcineurin inhibitors, and can occur with cancer, malignant hypertension, HIV, and after transplant. These are secondary thrombotic microangiopathies. The treatment is to remove the cause where possible, not to assume the childhood infection pattern." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "Full blood count. Haemoglobin is low and platelets are low. White cells may be raised.",
          "Blood film, looking for schistocytes, the fragments of broken red cells.",
          "Reticulocytes, which are high because the marrow is replacing lost red cells.",
          "Lactate dehydrogenase, which is high. Haptoglobin, which is low, because it binds free haemoglobin and is used up. Bilirubin may be high from broken red cells.",
          "Direct Coombs test, which is negative. The red cells are torn, not coated with antibody as in autoimmune haemolysis.",
          "Creatinine, urea, and electrolytes. Potassium may rise as kidney function falls and as cells break down.",
          "Clotting screen. PT and APTT are usually normal. In disseminated intravascular coagulation they are often prolonged, and fibrinogen is low.",
          "Stool culture and testing for Shiga toxin, even if the diarrhoea has started to settle.",
          "Urine output and blood pressure. Hypertension is common.",
          "In atypical disease, complement studies, and tests to separate it from thrombotic thrombocytopenic purpura, including ADAMTS13 activity.",
        ] },
      ]),
      S("vs", "Related pictures", [
        { p: "Thrombotic thrombocytopenic purpura is also a thrombotic microangiopathy. ADAMTS13, the enzyme that cuts large von Willebrand factor multimers, is severely reduced, usually by an autoantibody. Large multimers make platelets clump. The brain is affected more than in typical haemolytic uraemic syndrome, with confusion, headache, seizures, or stroke. Kidney injury is usually milder. Fever may be present. The blood findings overlap, so ADAMTS13 activity separates them when the clinical picture does not. TTP is treated with plasma exchange, urgently, because untreated disease has a high mortality." },
        { table: { cmp: true, head: ["", "Typical HUS", "TTP", "DIC"], rows: [
          ["Main trigger", "Shiga toxin after diarrhoea", "Low ADAMTS13", "Sepsis, shock, obstetric emergencies, trauma"],
          ["Main organ", "Kidney", "Brain, though the kidney can be involved", "Many organs, with bleeding"],
          ["Platelets", "Low", "Low", "Low"],
          ["PT and APTT", "Usually normal", "Usually normal", "Often prolonged"],
          ["Film", "Schistocytes", "Schistocytes", "Schistocytes can be present"],
        ] } },
      ]),
      S("management", "Management", [
        { ul: [
          "Supportive care is the main treatment of typical childhood disease: fluid balance, treatment of high blood pressure, treatment of high potassium, and dialysis if kidney failure needs it. Careful fluid management matters, because the child may be dry from diarrhoea or overloaded once urine output falls.",
          "Avoid antibiotics and antimotility drugs in suspected Shiga toxin colitis unless there is a separate clear reason, because some evidence links them with a higher chance of the toxin illness progressing. The practical point taught is not to treat this diarrhoea as ordinary bacterial gastroenteritis.",
          "Platelet transfusion is avoided unless there is serious bleeding or an invasive procedure needs it, because added platelets can feed the microthrombi.",
          "Red cell transfusion is used when anaemia is severe enough to need it.",
          "Atypical disease is treated by a specialist, with complement blockade such as eculizumab in confirmed complement-mediated disease, or plasma exchange in some settings. It is not managed as a simple diarrhoeal illness.",
          "Notify public health when Shiga toxin infection is suspected, because it spreads.",
        ] },
        { p: "Most children with typical disease recover kidney function. Some are left with high blood pressure, protein in the urine, or reduced function, so follow-up continues after the acute illness. Atypical disease recurs more often and is more likely to leave lasting kidney damage." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Diagnosing immune haemolysis. The Coombs test is negative, and the film shows fragments.",
          "Expecting prolonged clotting times. Those point towards DIC.",
          "Missing the link with bloody diarrhoea and E. coli O157.",
          "Calling every case typical HUS, and missing TTP when the brain is the main organ affected.",
          "Giving platelets routinely for the low count.",
          "Forgetting that anaemia, low platelets, and kidney injury are the three findings to put together.",
        ] },
      ]),
    ],
    said: [
      "The low platelets are often explained as a clotting failure, with prolonged clotting times.",
      "TTP and HUS are often treated as the same illness.",
    ],
  },

  "Rhabdomyolysis": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching",
    key: [
      "Rhabdomyolysis is breakdown of skeletal muscle, which releases myoglobin, potassium, phosphate, and creatine kinase into the blood.",
      "Myoglobin is toxic to kidney tubules and can block them, so acute kidney injury is the complication that matters most.",
      "Creatine kinase is the most useful blood marker. It rises within hours and can reach many times the normal level.",
      "The urine may look dark brown or red, and the dipstick may read positive for blood even when microscopy shows few red cells, because the dip detects the haem in myoglobin.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Skeletal muscle holds potassium, phosphate, myoglobin, and creatine kinase inside its cells. If the membrane is damaged, or the cell runs out of the energy needed to keep calcium controlled, the contents spill into the blood. Calcium enters the damaged muscle and is taken up there, so blood calcium is often low early on." },
        { p: "Myoglobin carries oxygen in muscle, as haemoglobin does in blood. Free myoglobin is filtered by the kidney. It injures tubule cells, especially when the urine is acidic, and it forms casts with protein in the tubule, which block flow. Low blood flow from dehydration makes the injury worse, which is why fluid is the main treatment." },
      ]),
      S("causes", "Causes", [
        { ul: [
          "**Crush injury**, including a person trapped after a collapse, and **a long lie** on the floor after a fall, especially in an older person found hours later. The compressed muscle breaks down, and the person may also be dry.",
          "**Severe exertion**, including seizures, status epilepticus, and extreme exercise, particularly in heat or when the person is unwell.",
          "**Ischaemia** of a limb, when blood flow returns and the damaged muscle releases its contents.",
          "**Drugs and toxins.** Statins can cause muscle injury, and the risk rises with a high dose, with interacting drugs such as clarithromycin, and with fibrates. Alcohol, cocaine, and ecstasy are other causes. Antipsychotics and a prolonged unconscious state can combine immobility with muscle injury.",
          "**Infection, high body temperature, and some inherited muscle disorders**, which are less common but matter when episodes recur.",
          "**Low potassium or low phosphate**, when severe, can cause muscle breakdown.",
        ] },
      ]),
      S("picture", "How it presents", [
        { ul: [
          "Muscle pain, tenderness, and weakness, often in the shoulders, thighs, or lower back. After a long lie the muscles that were underneath are the ones injured.",
          "Swelling of the affected muscle.",
          "Dark urine, described as tea-coloured or cola-coloured.",
          "The story of the cause: a fall, a seizure, heavy exercise, a new statin with an interacting antibiotic, or intoxication.",
          "Symptoms of the complications: weakness from high potassium, or little urine if kidney injury has developed.",
        ] },
        { p: "Some people have little pain, especially if they are confused or were unconscious. The diagnosis is then made from the setting and the creatine kinase." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "Creatine kinase. A level more than about five times the upper limit of normal supports the diagnosis, and levels can be in the thousands or tens of thousands. Repeat it, because it rises over the first day. A normal creatine kinase early, before it has had time to rise, does not fully exclude it if the injury was very recent.",
          "Creatinine and urea, repeated, because [[Acute kidney injury]] may develop over the next day even if the first creatinine is normal.",
          "Potassium, which may be high and can rise quickly. This is an emergency if severe. See [[Hyperkalaemia]].",
          "Calcium, often low early. Phosphate, often high, released from muscle.",
          "Bicarbonate or a blood gas, because acid is released and the kidney may not clear it.",
          "Urine dip and microscopy. A dip positive for blood with few or no red cells on microscopy fits myoglobin or haemoglobin, not bleeding.",
          "ECG if potassium is high.",
          "Compartment pressure if a limb is tense, painful on passive stretch, and at risk of compartment syndrome. Swollen muscle inside a tight compartment cuts off its own blood supply.",
        ] },
      ]),
      S("management", "Management", [
        { ul: [
          "Give intravenous fluid early and in adequate volume, usually isotonic saline, to restore perfusion and keep urine flowing. The aim is a good urine output, often around 200 to 300 ml an hour in an adult while the creatine kinase is very high, adjusted for age, heart function, and fluid overload. Watch for overload, especially in heart failure and in established kidney failure.",
          "Check potassium often and treat hyperkalaemia as it requires.",
          "Stop the cause: stop the statin, treat seizures, relieve a compressed limb, and treat infection or high temperature.",
          "Monitor creatine kinase, creatinine, and electrolytes until the creatine kinase is falling and kidney function is stable.",
          "Refer for dialysis if kidney injury causes uncontrolled hyperkalaemia, acidosis, fluid overload, or uraemia.",
          "Treat compartment syndrome surgically with fasciotomy if it is diagnosed. Fluid alone does not release a tight compartment.",
        ] },
        { p: "Calcium is not replaced just because it is low early, unless the person has symptoms of low calcium or the potassium is dangerously high, because the calcium later returns from the muscle and can rebound high." },
        { p: "Urinary alkalinisation and mannitol are sometimes discussed. They are not the core treatment. Fluid, potassium, and watching kidney function are." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Calling the dark urine haematuria because the dipstick reads blood.",
          "Measuring only creatinine on arrival and missing a creatine kinase that is still rising.",
          "Giving too little fluid, or forgetting that the kidney injury may appear after the first blood test.",
          "Missing a long lie as the cause in an older person found on the floor.",
          "Replacing early low calcium routinely.",
          "Forgetting potassium, which can kill before the creatinine peaks.",
        ] },
      ]),
      S("vs", "Blood in the urine, or myoglobin?", [
        { table: { cmp: true, head: ["", "Haematuria", "Myoglobin"], rows: [
          ["Dipstick for blood", "Positive", "Positive, because myoglobin contains haem"],
          ["Microscopy", "Red cells seen", "Few or no red cells"],
          ["Creatine kinase", "Normal", "High"],
          ["Usual setting", "Stone, infection, glomerular disease, tumour", "Crush, long lie, seizure, statin, extreme exertion"],
        ] } },
      ]),
    ],
    said: [
      "A positive blood dip with dark urine is often called haematuria without looking at microscopy or creatine kinase.",
      "Early low calcium is often replaced without a reason.",
    ],
  },

  "Polycystic kidney disease": {
    block: "Renal", group: "Medicine", sources: "standard UK undergraduate teaching",
    key: [
      "Autosomal dominant polycystic kidney disease is an inherited disease in which cysts replace kidney tissue over years. It is the most common inherited kidney disease.",
      "It is caused by a mutation in PKD1 on chromosome 16, or less often PKD2 on chromosome 4. PKD1 usually causes earlier kidney failure.",
      "The kidneys become large and lumpy, not small. High blood pressure, loin pain, blood in the urine, stones, and cyst infection are common before kidney failure.",
      "Cysts can also form in the liver. Berry aneurysms in the brain are more common than in the general population, and rupture causes subarachnoid haemorrhage.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Autosomal dominant means one changed copy of the gene is enough to cause the disease, and an affected parent has a 1 in 2 chance of passing it to each child. New mutations occur, so a family history is not always known. There is also an autosomal recessive form, which presents in babies or children, often with large kidneys and liver disease, and is a different illness." },
        { p: "The gene change affects proteins in the cilia of tubule cells. Tubule cells grow abnormally and fluid collects, so cysts form from the tubules and slowly enlarge. Cysts press on nearby tissue and reduce the working kidney. Cysts may number in the hundreds by adult life. They are present earlier, but the disease is often silent until the third or fourth decade, sometimes later in PKD2." },
      ]),
      S("picture", "How it presents", [
        { ul: [
          "High blood pressure, often before the filtration rate falls. Enlarging cysts reduce blood flow in parts of the kidney, which activates renin and angiotensin.",
          "Loin or flank pain, from a cyst that has stretched, bled, or become infected, or from a stone.",
          "Visible blood in the urine, when a cyst bleeds into the collecting system.",
          "A urinary infection, or fever and loin pain if a cyst itself is infected. A cyst infection may not show bacteria in the urine, because the cyst may not communicate with the collecting system.",
          "A feeling of fullness, or large kidneys felt on examination.",
          "Stones, which are more common than usual.",
          "Symptoms of [[Chronic kidney disease]] as function declines, often from middle age onwards.",
          "Headache that is sudden and severe, which raises the question of subarachnoid haemorrhage. Most headaches in this disease are not aneurysms, but thunderclap headache is investigated.",
        ] },
      ]),
      S("findings", "Other findings", [
        { ul: [
          "**Liver cysts** are common and usually cause no loss of liver function. A massively enlarged liver can cause discomfort. Infection of a liver cyst can cause pain and fever.",
          "**Berry aneurysms** of the arteries at the base of the brain. Screening is not done for every person. It is considered when there is a family history of aneurysm or subarachnoid haemorrhage, when the person has symptoms, or before a high-risk procedure, depending on specialist advice.",
          "**Heart valves**, especially mitral valve prolapse, can occur. Most are mild.",
          "**Colonic diverticula** and abdominal wall hernias are more common.",
          "**Pancreatic cysts** can occur and are usually incidental.",
        ] },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "Ultrasound is the usual first test. It shows multiple cysts in both kidneys, and the kidneys are often enlarged. Diagnostic criteria use the number of cysts and the person's age, because simple cysts become more common with age and one or two cysts in an older adult do not make this diagnosis.",
          "Creatinine and eGFR, and urine for albumin or protein. Blood pressure on repeated readings.",
          "Urine culture if infection is likely. Blood cultures if a cyst infection is possible and the person is feverish.",
          "CT or MRI if the ultrasound is unclear, if a cyst infection or bleeding needs defining, or before surgery. MRI can measure total kidney volume, which relates to progression.",
          "Family history, including relatives with kidney failure, early stroke, or known polycystic kidneys.",
          "Genetic testing is not needed for every person with a clear scan and family history. It is used when the diagnosis is uncertain, or when a young related living donor is being assessed.",
          "Screening of adult relatives is by ultrasound, after counselling. A normal scan does not fully exclude the disease in a young adult, because cysts may not yet be visible. Screening of children is not routine, because it labels a child before treatment would change and the result can be falsely reassuring.",
        ] },
      ]),
      S("management", "Management", [
        { ul: [
          "Control blood pressure, often with an ACE inhibitor or an ARB, because the renin system is involved and these drugs are preferred when there is no contraindication.",
          "Treat pain with care. NSAIDs are avoided when kidney function is reduced. A cyst that is large and painful can sometimes be drained or treated by a specialist.",
          "Treat urine infection promptly. A cyst infection may need a longer course and an antibiotic that enters cysts.",
          "Drink enough to reduce stone risk, unless fluid must be limited for another reason.",
          "Tolvaptan, a vasopressin receptor antagonist, slows cyst growth and the fall in kidney function in selected adults with rapidly progressive disease. It causes a large urine output and thirst, and it can injure the liver, so liver tests are monitored. It is a specialist decision, not a drug started because cysts are present.",
          "Manage chronic kidney disease as function falls, including anaemia, bone disease, and preparation for dialysis or transplant. A transplanted kidney does not develop the inherited cysts, because it carries the donor's genes. Native kidneys may still cause pain, infection, or pressure symptoms.",
          "Advise on family risk. Each child of an affected person has a 1 in 2 chance of inheriting the mutation.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Expecting small kidneys. The kidneys are large.",
          "Calling it recessive. The common adult disease is autosomal dominant. The recessive form is the childhood disease.",
          "Mixing up the chromosomes. PKD1 is chromosome 16 and is usually more severe. PKD2 is chromosome 4.",
          "Diagnosing polycystic disease from one simple cyst in an older adult.",
          "Forgetting liver cysts and berry aneurysms.",
          "Screening a young adult with ultrasound and treating a normal scan as proof they are unaffected.",
        ] },
      ]),
      S("vs", "Simple cysts or polycystic disease?", [
        { table: { cmp: true, head: ["", "Simple cysts", "Autosomal dominant polycystic disease"], rows: [
          ["Number", "One or a few", "Many, in both kidneys"],
          ["Age", "More common with age", "Inherited, found in adult life"],
          ["Kidney size", "Usually normal", "Often enlarged"],
          ["Family", "Not inherited as this disease", "Often an affected parent, 1 in 2 transmission"],
          ["Progress", "Usually harmless", "Can progress to kidney failure"],
        ] } },
      ]),
    ],
    said: [
      "The kidneys are often described as small, as in other chronic kidney disease.",
      "The adult disease is often called recessive.",
    ],
  },
};
