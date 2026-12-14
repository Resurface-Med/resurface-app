const S = (id, title, blocks) => ({ id, title, blocks });

export const SYSTEM_NOTES_2 = {
  "Coeliac disease": {
    block: "Gastrointestinal", group: "Medicine", sources: "NICE NG20 and standard undergraduate teaching",
    key: [
      "Coeliac disease is an immune reaction to gluten, a protein in wheat, barley, and rye, in a person with a genetic susceptibility. It damages the small bowel lining.",
      "The damage flattens the villi, so less surface is available to absorb food. Diarrhoea, weight loss, bloating, and iron deficiency are common. Many people have few gut symptoms.",
      "The first test is tissue transglutaminase IgA, taken while the person is still eating gluten.",
      "Treatment is a lifelong gluten-free diet. Symptoms and the blood test improve on the diet, and the villi recover over months.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Gluten is broken down to gliadin. In coeliac disease, gliadin is modified by the enzyme tissue transglutaminase and presented to T cells. The immune response inflames the small bowel mucosa. Lymphocytes enter the lining, the crypts deepen, and the villi flatten. Flattened villi are called villous atrophy." },
        { p: "Villi increase the surface area of the small bowel. When they are lost, iron, folate, calcium, vitamin D, and other nutrients are absorbed poorly. The upper small bowel is affected most, which is why iron and folate deficiency are typical. Vitamin B12 is absorbed in the terminal ileum, so B12 deficiency is less typical unless the disease is extensive." },
        { p: "Almost everyone with coeliac disease carries HLA-DQ2 or HLA-DQ8. Most people who carry these types do not have the disease, so the gene test is used to rule coeliac disease out when the result is negative, not to diagnose it when the result is positive. First-degree relatives have a higher risk than the general population." },
      ]),
      S("picture", "How it presents", [
        { ul: [
          "Diarrhoea, or pale, bulky, offensive stools that float, from fat that has not been absorbed.",
          "Bloating, wind, and abdominal pain.",
          "Weight loss, or poor growth and a delay in puberty in a child.",
          "Tiredness, from anaemia.",
          "Mouth ulcers, and a sore tongue.",
          "Constipation in some children, rather than diarrhoea.",
          "Symptoms outside the gut: iron deficiency that keeps returning, unexplained folate deficiency, osteoporosis or fractures from poor calcium and vitamin D, infertility, abnormal liver enzymes, and neurological symptoms such as tingling.",
        ] },
        { p: "Many adults are found because of anaemia or a blood test done for another reason, not because of diarrhoea. Irritable bowel symptoms can look similar, so coeliac disease is tested for when the symptoms could fit, including in people labelled as having irritable bowel syndrome." },
        { p: "**Dermatitis herpetiformis** is the skin form of the same disease. It causes very itchy blisters, often on the elbows, knees, buttocks, and scalp. The bowel may show the same damage even when gut symptoms are mild. It responds to a gluten-free diet, and dapsone is used for the itch while the diet takes effect. Skin biopsy shows IgA in the dermal papillae." },
      ]),
      S("who", "Who to test", [
        { p: "Test people with persistent unexplained gut symptoms, faltering growth, prolonged tiredness, unexpected weight loss, severe mouth ulcers, iron, vitamin B12, or folate deficiency, irritable bowel syndrome, type 1 diabetes, autoimmune thyroid disease, or a first-degree relative with coeliac disease. Also consider it in unexplained abnormal liver enzymes, reduced bone density, and unexplained neurological symptoms." },
        { p: "Type 1 diabetes and autoimmune thyroid disease are associated autoimmune conditions. Down syndrome and Turner syndrome also carry a higher risk." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "The person stays on a gluten-containing diet before testing. If gluten has already been stopped, the antibodies fall and the villi recover, so the test can be falsely negative. Gluten is reintroduced for the test, usually for at least 6 weeks, with advice on how much to take.",
          "**Tissue transglutaminase IgA**, tTG-IgA, is the first test. It is sensitive and specific enough for screening.",
          "Check total IgA as well. IgA deficiency is more common in coeliac disease. If IgA is deficient, an IgA test can be falsely negative, and an IgG test is used instead, such as IgG deamidated gliadin peptide or IgG tTG.",
          "**Endomysial antibody** IgA is highly specific and is used when the tTG result is uncertain.",
          "Refer for duodenal biopsy if the antibody test is positive, and also if it is negative but suspicion remains high. Several biopsies are taken, because the damage can be patchy. The diagnosis rests on the combination of the history, the antibodies, and villous atrophy, crypt hyperplasia, and increased intraepithelial lymphocytes.",
          "Full blood count, ferritin, folate, B12, calcium, vitamin D, and liver enzymes, looking for the effects of poor absorption.",
          "Do not use HLA typing to diagnose coeliac disease. A negative DQ2 and DQ8 makes the disease very unlikely, which is useful when the diagnosis is unclear, for example after gluten has already been stopped.",
        ] },
      ]),
      S("management", "Management", [
        { ul: [
          "Refer to a dietitian. The treatment is a lifelong gluten-free diet: no wheat, barley, or rye. Oats are free of gluten, but they are often contaminated with wheat during processing, so only oats labelled gluten-free are used, and some people still react to oats.",
          "Check labels. Gluten is present in bread, pasta, pastry, most cereals, and many processed foods, including some sauces and beers. Cross-contamination from shared toasters and chopping boards is enough to keep the bowel inflamed.",
          "Replace deficiencies: iron, folate, calcium, and vitamin D as the blood tests show.",
          "Offer pneumococcal vaccination, because spleen function can be reduced in coeliac disease. Follow the current vaccine advice for that person.",
          "Recheck symptoms and tTG after starting the diet. A falling antibody level supports adherence. A level that stays high suggests gluten is still being eaten, including hidden gluten.",
          "Review bone health if the diagnosis was delayed or fractures have occurred. Calcium and vitamin D intake should be adequate, and a bone density scan is considered when the risk of osteoporosis is high.",
          "See first-degree relatives who have symptoms, and offer testing to relatives as advised, because they may have the disease without obvious symptoms.",
        ] },
        { p: "Most people improve within weeks of starting the diet. Villi recover over months. If symptoms continue, the usual reason is gluten still in the diet. Other reasons include lactose intolerance while the lining is still damaged, irritable bowel syndrome, microscopic colitis, and, rarely, a lymphoma or refractory disease. Weight loss that returns, pain, or a falling albumin after years of control needs specialist review, because enteropathy-associated T-cell lymphoma is a rare complication of long-standing coeliac disease." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Testing after the person has already stopped gluten, and accepting a negative result.",
          "Using tTG IgA without checking total IgA, and missing IgA deficiency.",
          "Diagnosing from HLA type alone.",
          "Forgetting that iron deficiency without diarrhoea can be the presentation.",
          "Calling the diet temporary. It is lifelong.",
          "Allowing ordinary oats, or missing hidden gluten in sauces and processed food.",
          "Missing dermatitis herpetiformis as a form of coeliac disease.",
          "Forgetting biopsy confirmation when the antibody is positive, in the usual diagnostic pathway.",
        ] },
      ]),
      S("vs", "Coeliac disease or lactose intolerance?", [
        { table: { cmp: true, head: ["", "Coeliac disease", "Lactose intolerance"], rows: [
          ["Cause", "Immune reaction to gluten", "Low lactase, so lactose is not digested"],
          ["Bowel lining", "Villous atrophy", "Normal"],
          ["Antibodies", "tTG often positive", "Negative"],
          ["Anaemia and deficiency", "Common", "Not a feature"],
          ["Treatment", "Lifelong gluten-free diet", "Reduce lactose, or use lactase"],
          ["Link", "Autoimmune disease, dermatitis herpetiformis", "Can follow gut infection, or be lifelong and inherited"],
        ] } },
        { p: "Lactose intolerance can appear during untreated coeliac disease, because the damaged lining makes less lactase. It often improves as the villi recover." },
      ]),
    ],
    said: [
      "Testing is often done after gluten has already been stopped.",
      "Iron deficiency without diarrhoea is often not recognised as a possible presentation.",
    ],
  },

  "Stroke": {
    block: "Neurology", group: "Medicine", sources: "NICE NG128 and standard undergraduate teaching",
    key: [
      "A stroke is a sudden loss of brain function caused by a blocked artery, which is ischaemic, or by bleeding into or around the brain, which is haemorrhagic.",
      "The deficit follows a vessel territory. Face, arm, and speech are the signs used to recognise it quickly, and sudden severe headache suggests bleeding.",
      "A non-contrast CT head is done urgently. It shows blood. Early infarction may not show yet, so a scan without visible infarct does not exclude ischaemic stroke.",
      "Ischaemic stroke is treated with thrombolysis if the person arrives in time and has no contraindication, and with thrombectomy if a large artery is blocked and the criteria are met.",
      "Aspirin is given once bleeding has been excluded. Swallowing is checked before any food, drink, or oral tablet.",
    ],
    sections: [
      S("what", "What it is", [
        { p: "Brain tissue needs a continuous supply of oxygen and glucose. If an artery is blocked, the tissue it supplies stops working within seconds and dies if flow is not restored. Around the dead core is tissue that is short of blood but still alive, called the penumbra. Restoring flow can save some of that tissue, which is why treatment is timed from onset." },
        { p: "About four in five strokes are ischaemic. The rest are haemorrhagic: bleeding inside the brain, or bleeding into the space around the brain. The two can look alike at the bedside, and the treatment of one harms the other, so the scan comes before clot-dissolving treatment or aspirin." },
        { p: "A transient ischaemic attack is the same kind of vessel event, with symptoms that resolve, usually within an hour, and without infarction. It is a warning. The risk of stroke is highest in the days after it, so it is assessed urgently, not left for a routine clinic." },
      ]),
      S("types", "Where the clot or the bleed comes from", [
        { ul: [
          "**Large artery atherosclerosis**, often at the carotid bifurcation. A plaque ruptures, and clot or debris travels to the brain. A carotid bruit, or previous amaurosis fugax, can be a clue. Amaurosis fugax is sudden loss of vision in one eye, like a curtain, from emboli to the retinal artery.",
          "**Small vessel disease** blocks a deep perforating artery and causes a lacunar stroke. The syndromes are more limited: a pure motor weakness of face, arm, and leg; a pure sensory loss; or clumsy hand with dysarthria. Higher functions such as speech and vision may be spared, because the cortex is not involved.",
          "**Cardioembolism**, especially from atrial fibrillation, and also from a recent myocardial infarction, valve disease, or endocarditis. Emboli can strike different territories.",
          "**Intracerebral haemorrhage**, often from long-standing high blood pressure damaging small deep arteries. Common sites are the basal ganglia, thalamus, pons, and cerebellum. Anticoagulation and amyloid angiopathy are other causes. Amyloid angiopathy affects older people and tends to bleed in the lobes.",
          "**Subarachnoid haemorrhage** is bleeding into the space around the brain, usually from a berry aneurysm. The headache is sudden and severe, often described as the worst of the person's life, and may come with vomiting, neck stiffness, and collapse. It is a stroke type, and it is managed on a different pathway from ischaemic stroke.",
        ] },
      ]),
      S("picture", "How it presents", [
        { p: "The onset is sudden. The pattern depends on the artery." },
        { ul: [
          "**Middle cerebral artery**, the most common large-vessel stroke. Weakness and sensory loss of the opposite face and arm, more than the leg, because the leg area is supplied more by the anterior cerebral artery. If the dominant hemisphere, usually the left, is affected, speech is lost or disordered. If the non-dominant hemisphere is affected, the person may neglect the opposite side and not recognise the weakness. The eyes may deviate toward the side of the stroke. Opposite visual field loss can occur.",
          "**Anterior cerebral artery**. Weakness and sensory loss of the opposite leg, more than the arm. Behaviour change or incontinence can occur.",
          "**Posterior cerebral artery**. Opposite visual field loss, often without weakness. Memory can be affected if the medial temporal lobe is involved.",
          "**Brainstem**. Crossed signs: a cranial nerve problem on the same side as the lesion, and weakness or sensory loss of the body on the opposite side. Vertigo, double vision, difficulty swallowing, and difficulty speaking can occur. A large brainstem stroke can reduce consciousness.",
          "**Cerebellum**. Dizziness, vomiting, loss of balance, and incoordination on the same side. A large cerebellar stroke can swell and block the flow of cerebrospinal fluid, which is an emergency.",
          "**Lacunar stroke**. One of the limited syndromes above, without cortical signs.",
        ] },
        { p: "Face, arm, speech, and time is a recognition tool, not a full examination. A posterior stroke can present with sudden visual loss, vertigo, or ataxia and still be a stroke. Sudden onset is the feature that holds the different patterns together." },
        { p: "Hypoglycaemia can mimic a stroke, so blood glucose is checked at once. Other mimics include seizure with a temporary weakness afterwards, migraine with aura, a tumour, and functional weakness. A mimic is considered, but treatment of a possible stroke is not delayed for a long search when the picture fits and the onset is clear." },
      ]),
      S("investigations", "Investigations", [
        { ul: [
          "Blood glucose, oxygen saturation, and a check of airway, breathing, and circulation.",
          "Non-contrast CT head as soon as possible, and immediately if thrombolysis or thrombectomy may be possible, if the person is anticoagulated, has a bleeding tendency, has a reduced conscious level, has a severe headache, or has progressive symptoms. CT shows haemorrhage as bright. Early infarct may be invisible, or show only subtle loss of grey-white difference.",
          "CT angiography if thrombectomy is being considered, to show a blocked large artery.",
          "Full blood count, clotting if bleeding or anticoagulation is relevant, kidney function, and glucose.",
          "ECG, looking for atrial fibrillation. If the ECG is sinus rhythm and the cause is unclear, longer heart monitoring looks for paroxysmal atrial fibrillation.",
          "Swallow screen before food, drink, or oral medicine. An unsafe swallow causes aspiration pneumonia.",
          "Carotid imaging if the stroke is in the carotid territory and the person would be fit for carotid surgery. A narrowed carotid on the side that supplies the affected brain is the one that matters.",
          "Echocardiography if a cardiac source is suspected, such as after a recent infarct, or if a murmur or endocarditis is possible.",
        ] },
      ]),
      S("management", "Management", [
        { h3: "Ischaemic stroke" },
        { ul: [
          "Thrombolysis with alteplase, or tenecteplase where that is the local drug, dissolves the clot. It is given only after haemorrhage has been excluded, and only within the licensed time window, which is up to 4.5 hours from onset for alteplase in eligible people. The time of onset is the time the person was last known to be well. Unknown onset, recent bleeding, recent surgery, a bleeding disorder, and very high blood pressure are reasons it may not be given. Blood pressure is brought below 185/110 before thrombolysis.",
          "Thrombectomy removes the clot from a large artery with a catheter. It is used for selected people with a large vessel occlusion, including some who wake with symptoms or arrive later, when imaging shows salvageable brain. It can be done in addition to thrombolysis.",
          "Aspirin 300 mg is given once haemorrhage has been excluded, as soon as possible, and within 24 hours. If thrombolysis is given, aspirin is delayed until 24 hours after, and a repeat scan has excluded bleeding. Aspirin is continued for 2 weeks, then long-term secondary prevention is chosen.",
          "Swallow screen on admission, and keep the person nil by mouth until it is safe. If swallow is unsafe, fluids and medicines are given by another route, and a speech therapist assesses further.",
          "Do not lower blood pressure in the first hours of ischaemic stroke unless it is very high, there is another emergency that needs it, or thrombolysis is planned. Perfusion of the penumbra depends on that pressure.",
          "Keep oxygen, glucose, temperature, and hydration in range. Treat hypoxia. Treat high glucose. Fever worsens outcome and is treated.",
          "Admit to a specialist stroke unit. Early mobilisation is balanced against the risk of falls and of lowering perfusion. Prevent clots in the legs with intermittent compression if immobile, rather than with heparin in the first days unless there is a separate indication.",
        ] },
        { h3: "Haemorrhagic stroke" },
        { ul: [
          "Stop anticoagulant and antiplatelet drugs, and reverse anticoagulation urgently where a reversal exists.",
          "Control blood pressure to the target used for intracerebral haemorrhage, which is lower than the permissive approach in early ischaemic stroke.",
          "Refer to neurosurgery if there is hydrocephalus, a cerebellar haematoma, or a large bleed that may need evacuation. A cerebellar bleed with falling consciousness is urgent.",
          "Aspirin is not given for a haemorrhagic stroke.",
        ] },
        { h3: "After the first days" },
        { ul: [
          "Secondary prevention for ischaemic stroke: an antiplatelet such as clopidogrel long term, a statin, blood pressure control once the acute phase has passed, and anticoagulation for atrial fibrillation once the timing is safe.",
          "Carotid endarterectomy, or stenting, for a recently symptomatic carotid stenosis that meets the surgical criteria, done early while the benefit is greatest.",
          "Rehabilitation with physiotherapy, occupational therapy, and speech therapy, started on the stroke unit.",
          "Look for depression, pain, spasticity, and swallowing problems during recovery.",
        ] },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Giving aspirin or thrombolysis before a CT has excluded bleeding.",
          "Treating a normal early CT as proof that there is no ischaemic stroke.",
          "Forgetting blood glucose, which can mimic a stroke.",
          "Giving food, drink, or tablets before the swallow screen.",
          "Lowering blood pressure routinely in the first hours of ischaemic stroke.",
          "Timing thrombolysis from arrival rather than from the last time the person was known to be well.",
          "Calling a lacunar stroke a cortical stroke, and expecting aphasia or neglect in a pure lacunar syndrome.",
          "Leaving a transient ischaemic attack for routine review.",
        ] },
      ]),
      S("vs", "Ischaemic or haemorrhagic?", [
        { table: { cmp: true, head: ["", "Ischaemic", "Haemorrhagic"], rows: [
          ["Cause", "Blocked artery", "Bleeding into or around the brain"],
          ["Headache and vomiting at onset", "Less common", "More common, especially if the pressure rises"],
          ["CT", "May be normal early, later a dark area", "Blood shows bright"],
          ["Early treatment", "Thrombolysis or thrombectomy if eligible, then aspirin", "Reverse anticoagulation, control blood pressure, neurosurgery if needed"],
          ["Aspirin", "Given after bleed excluded", "Not given"],
        ] } },
        { p: "The bedside clues are not reliable enough to choose treatment. The scan makes that decision." },
      ]),
    ],
    said: [
      "Aspirin is often given before bleeding has been excluded.",
      "A normal early CT is often taken to exclude ischaemic stroke.",
    ],
  },

  "Inflammation": {
    block: "Principles", group: "Foundations", sources: "standard undergraduate pathology",
    key: [
      "Acute inflammation is the tissue response to injury or infection. It brings fluid, proteins, and white cells to the site so that the damage can be contained and healing can start.",
      "The cardinal signs are redness, heat, swelling, pain, and loss of function. Redness and heat come from increased blood flow. Swelling comes from fluid leaving the vessels. Pain comes from swelling and from mediators such as bradykinin and prostaglandin.",
      "Neutrophils are the main cells of acute inflammation. Macrophages and lymphocytes dominate chronic inflammation.",
      "Inflammation ends by resolution if the tissue can recover, or by repair with scar if the tissue cannot. It becomes chronic if the cause remains.",
    ],
    sections: [
      S("what", "What starts it", [
        { p: "Infection, trauma, burns, chemical injury, dead tissue after a loss of blood supply, and immune reactions can all start acute inflammation. The response is the same pattern, whatever the trigger. It is useful when it is local and short. It causes harm when it is widespread, as in sepsis, or when it continues after the trigger has gone." },
        { p: "Cells already in the tissue, including macrophages, mast cells, and dendritic cells, recognise the injury. Mast cells release histamine. Macrophages release cytokines, including interleukin-1, interleukin-6, and tumour necrosis factor. These signals change the local vessels and call white cells from the blood." },
      ]),
      S("vessels", "What the vessels do", [
        { ul: [
          "**Brief narrowing**, then **widening of arterioles**. Blood flow increases. The tissue becomes red and warm. Histamine, nitric oxide, and prostaglandins cause the widening.",
          "**Vessels become more permeable.** Gaps form between endothelial cells, mainly in venules. Fluid rich in protein leaves the blood and enters the tissue. That fluid is an exudate. The tissue swells. Protein in the fluid includes fibrinogen, which becomes fibrin and helps trap the injury.",
          "**Flow slows** as fluid leaves and the blood becomes more concentrated. White cells move from the centre of the stream toward the vessel wall, which is called margination.",
        ] },
        { p: "An exudate is the fluid of inflammation: high protein, and cells. A transudate is fluid pushed out by pressure or by low plasma protein, as in heart failure or low albumin. It has little protein and few cells. The difference tells you whether the fluid came from inflammation or from a pressure imbalance." },
      ]),
      S("cells", "How neutrophils arrive", [
        { p: "Neutrophils are the first white cells to arrive in large numbers, usually within hours. Their journey has steps, and each step depends on molecules on the cell and on the endothelium." },
        { ul: [
          "**Margination.** As flow slows, neutrophils move toward the wall.",
          "**Rolling.** Selectins on the endothelium and on the neutrophil make loose contacts. The cell rolls along the wall rather than sticking at once.",
          "**Firm adhesion.** Integrins on the neutrophil bind adhesion molecules on the endothelium, including ICAM-1. The cell stops.",
          "**Transmigration.** The neutrophil squeezes between endothelial cells, which is diapedesis, and crosses the basement membrane.",
          "**Chemotaxis.** The neutrophil follows a chemical gradient toward the injury. The attractants include bacterial products, C5a from complement, leukotriene B4, and interleukin-8.",
        ] },
        { p: "At the site, the neutrophil engulfs bacteria and debris. The particle is taken into a phagosome, which fuses with granules. Killing uses reactive oxygen species and enzymes. Dead neutrophils, bacteria, and tissue form pus. Neutrophils live only a short time in tissue, so they are replaced while the acute response continues." },
        { p: "Macrophages arrive later, often over the next day or two. They clear dead neutrophils and debris, and they release signals that start repair. If macrophages and lymphocytes remain, the inflammation is becoming chronic." },
      ]),
      S("mediators", "The mediators", [
        { table: { wide: true, head: ["Mediator", "Where it comes from", "Main effect"], rows: [
          ["Histamine", "Mast cells, basophils", "Widens vessels and increases permeability, early"],
          ["Prostaglandins", "Arachidonic acid, via cyclo-oxygenase", "Widen vessels, cause pain and fever. NSAIDs block this path."],
          ["Leukotrienes", "Arachidonic acid, via lipoxygenase", "Increase permeability. Leukotriene B4 attracts neutrophils. Others narrow airways."],
          ["Bradykinin", "Kinin system in plasma", "Pain, and increased permeability"],
          ["Complement C3a and C5a", "Complement cascade", "Release histamine. C5a attracts neutrophils."],
          ["Complement C3b", "Complement cascade", "Coats microbes so phagocytes can grip them, which is opsonisation"],
          ["Membrane attack complex", "Complement C5 to C9", "Punctures microbial membranes"],
          ["Cytokines IL-1, IL-6, TNF", "Macrophages and other cells", "Activate endothelium, cause fever, and drive the acute phase response"],
          ["Nitric oxide", "Endothelium and macrophages", "Widens vessels. From macrophages, it also helps kill microbes."],
        ] } },
        { p: "Cyclo-oxygenase makes prostaglandins from arachidonic acid. COX-1 is present in many tissues, including the stomach lining, where prostaglandins protect the mucosa. COX-2 is induced by inflammation. An NSAID blocks cyclo-oxygenase, which reduces pain and fever, and can injure the stomach and reduce kidney blood flow because those protective prostaglandins are also reduced." },
      ]),
      S("systemic", "The response beyond the site", [
        { p: "Cytokines reach the brain and the liver. In the hypothalamus they raise the temperature set point, which causes fever. In the liver they increase acute phase proteins, including C-reactive protein, fibrinogen, and ferritin. Albumin falls. A raised CRP and a raised ESR are markers of this response. ESR rises because fibrinogen makes red cells settle faster." },
        { p: "The bone marrow releases more neutrophils, so the white cell count rises. A very severe infection can instead lower the count, because cells are used up faster than they are released. Fatigue, loss of appetite, and muscle aches come from the same cytokines." },
      ]),
      S("outcomes", "How it ends", [
        { ul: [
          "**Resolution.** The cause is cleared, fluid is drained by lymphatics, and macrophages remove debris. Tissue returns to normal. This needs the damage to be limited and the tissue to be able to replace its own cells.",
          "**Repair by scar.** If tissue is destroyed, or the tissue cannot regenerate, fibroblasts lay down collagen. New capillaries grow in, which is granulation tissue. The scar is strong but not the same as the original tissue. Repair is the usual end in the heart after infarction, because heart muscle does not regenerate.",
          "**Abscess.** Pus is walled off by tissue and later by fibrosis. An abscess often needs drainage, because antibiotics enter poorly.",
          "**Chronic inflammation.** The trigger remains, or the response does not switch off. Macrophages, lymphocytes, and plasma cells replace the neutrophil picture. Tissue is destroyed and repaired at the same time, so fibrosis builds up. Tuberculosis, rheumatoid arthritis, and a foreign body are examples of causes that persist.",
          "**Granulomatous inflammation** is a pattern of chronic inflammation in which macrophages become epithelioid cells and may fuse into giant cells. Tuberculosis is the classic cause. Foreign material and sarcoidosis also cause granulomas.",
        ] },
        { p: "Healing of a skin wound shows the sequence: a clot, then neutrophils, then macrophages, then granulation tissue, then collagen, then remodelling over weeks. Type III collagen is laid down first and is later replaced by stronger type I collagen. Wound strength rises over months and does not return fully to that of unwounded skin." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Naming lymphocytes as the main cell of acute inflammation. Neutrophils arrive first.",
          "Calling every swelling fluid an exudate. Heart failure fluid is a transudate.",
          "Putting firm adhesion before rolling, or chemotaxis before the cell has left the vessel.",
          "Saying redness comes from neutrophils, rather than from increased blood flow.",
          "Forgetting that repair by scar follows tissue that cannot regenerate, such as heart muscle.",
          "Mixing the action of histamine, which acts early on vessels, with the action of C5a, which attracts neutrophils.",
          "Treating chronic inflammation as a longer version of the neutrophil response, rather than a different cell pattern.",
        ] },
      ]),
      S("vs", "Acute or chronic?", [
        { table: { cmp: true, head: ["", "Acute", "Chronic"], rows: [
          ["Onset", "Minutes to hours", "Days, and it persists"],
          ["Main cells", "Neutrophils", "Macrophages, lymphocytes, plasma cells"],
          ["Tissue change", "Swelling, exudate, sometimes pus", "Destruction and fibrosis together"],
          ["Vessel change", "Dilation and leak", "New vessels and scarring"],
          ["Outcome", "Resolution, scar, abscess, or chronic inflammation", "Continued damage, fibrosis, or granulomas"],
        ] } },
      ]),
    ],
    said: [
      "Lymphocytes are often named as the first cells of acute inflammation.",
      "An exudate and a transudate are often treated as the same fluid.",
    ],
  },

  "Pharmacokinetics": {
    block: "Principles", group: "Foundations", sources: "standard undergraduate pharmacology",
    key: [
      "Pharmacokinetics is what the body does to a drug: absorption, distribution, metabolism, and excretion.",
      "Bioavailability is the fraction of the dose that reaches the systemic circulation unchanged. An intravenous dose has a bioavailability of 1. An oral dose is often lower, because some is not absorbed and some is metabolised before it reaches the circulation.",
      "Volume of distribution describes how widely the drug spreads. A large volume means much of the drug is in tissues, and the plasma level is low for the amount given.",
      "Clearance is the volume of plasma cleared of the drug in a unit of time. Half-life depends on clearance and on volume of distribution.",
      "Most drugs are cleared in proportion to their concentration, which is first-order kinetics. A few, including phenytoin at usual doses and alcohol, are cleared at a fixed rate, which is zero-order kinetics.",
    ],
    sections: [
      S("absorb", "Absorption and bioavailability", [
        { p: "Absorption is the movement of drug from the site of administration into the blood. For an oral drug, that means crossing the gut wall. Small, lipid-soluble, uncharged molecules cross more easily. Acid drugs are more uncharged in acid, and basic drugs are more uncharged in alkali, so the pH of the gut changes how much is in the form that can cross. In practice, most absorption of oral drugs is in the small bowel, because the surface area is large." },
        { p: "Bioavailability is written as F. After an intravenous dose, F is 1, because the whole dose enters the circulation. After an oral dose, F is the fraction that arrives unchanged. It falls if the drug is poorly absorbed, if it is broken down in the gut, or if the liver metabolises it before it reaches the rest of the body." },
        { p: "First-pass metabolism is that loss in the gut wall or the liver, via the portal vein, before the drug reaches the systemic circulation. Morphine and glyceryl trinitrate have a large first-pass effect, which is why glyceryl trinitrate is given under the tongue: the veins there drain to the systemic circulation and skip the first pass through the liver. A drug with a large first-pass effect needs a higher oral dose than intravenous dose for the same effect." },
        { p: "Food, gut motility, and other drugs change absorption. A drug that binds another in the gut, such as calcium or iron binding a tetracycline, is less absorbed. Vomiting and short bowel reduce absorption. A modified-release tablet releases drug slowly, so the level rises more evenly. Crushing it can release the whole dose at once." },
      ]),
      S("routes", "Routes", [
        { ul: [
          "**Intravenous** gives the whole dose at once into the blood. The onset is fast, and there is no absorption step. A mistake cannot be recalled from the gut.",
          "**Oral** is convenient. Onset is slower, and bioavailability varies.",
          "**Sublingual and buccal** avoid first-pass metabolism and act quickly.",
          "**Intramuscular and subcutaneous** absorption depends on blood flow to the tissue. Shock slows it. Insulin is given subcutaneously, and exercise or heat can speed its absorption.",
          "**Inhaled** drugs reach the lung surface quickly. Much of an inhaled dose is swallowed, which is why inhaler technique and spacers matter.",
          "**Rectal** administration avoids some first-pass metabolism, because part of the venous drainage bypasses the portal vein. Absorption is less reliable than oral.",
          "**Transdermal** patches give a slow, steady dose through the skin. Only lipid-soluble drugs in low doses suit this route.",
        ] },
      ]),
      S("distribute", "Distribution", [
        { p: "After it enters the blood, a drug spreads into tissues. Volume of distribution, Vd, is the apparent volume that would hold the total amount of drug if the concentration everywhere were the same as in plasma. It is a calculated volume, not a real fluid space." },
        { p: "If Vd is about 3 to 5 litres, the drug stays mostly in plasma. If it is about 15 litres, it is in extracellular fluid. If it is tens or hundreds of litres, the drug is concentrated in tissues, and the plasma level is low. Digoxin has a large volume of distribution. Warfarin has a small one, because it is highly bound to albumin and stays in plasma." },
        { p: "Plasma protein binding holds drug in the blood. Albumin binds many acidic drugs. Only unbound drug crosses membranes and acts. If albumin is low, more drug is free, and the effect can be stronger for the same total level. A second drug can displace the first from albumin and briefly raise the free level. This matters most for drugs that are highly bound and have a narrow therapeutic range." },
        { p: "The blood-brain barrier limits entry to the brain. Tight junctions and transporters keep many drugs out. Lipid-soluble drugs, and drugs that use a transporter, enter more easily. Inflammation can make the barrier more permeable." },
        { p: "A loading dose is chosen from the volume of distribution and the target concentration. A drug with a large volume needs a larger loading dose to reach the same plasma level, because much of the dose leaves the plasma for the tissues." },
      ]),
      S("metabolise", "Metabolism", [
        { p: "Metabolism changes a drug into a form that is usually easier to excrete. The liver is the main site. Some metabolism happens in the gut wall, kidney, lung, and plasma." },
        { ul: [
          "**Phase I** reactions add or uncover a reactive group, by oxidation, reduction, or hydrolysis. Cytochrome P450 enzymes carry out much of the oxidation. The product may be inactive, active, or toxic.",
          "**Phase II** reactions join the drug, or the phase I product, to a group such as glucuronide, sulfate, or acetate. The product is usually more water-soluble and inactive. Paracetamol is mostly conjugated this way. When that path is saturated, a toxic metabolite is made, which is why overdose injures the liver.",
        ] },
        { p: "A prodrug is inactive until metabolism activates it. Clopidogrel and codeine are activated by CYP enzymes. A person with low activity of the relevant enzyme gets less effect. Codeine is activated by CYP2D6, and a poor metaboliser gets little analgesia, while an ultra-rapid metaboliser can get a high morphine level." },
        { p: "Enzyme induction means more enzyme is made, so the drug is metabolised faster and the effect falls. Rifampicin, carbamazepine, phenytoin, and St John's wort induce enzymes. Enzyme inhibition means the enzyme works more slowly, so the drug level rises. Clarithromycin, erythromycin, fluconazole, and grapefruit juice inhibit CYP enzymes. Induction takes days, because new enzyme has to be made. Inhibition can start within hours." },
        { p: "Liver disease, and low blood flow to the liver as in heart failure, can reduce metabolism. Doses of drugs with a large first-pass effect can change more than doses of drugs the liver clears slowly." },
      ]),
      S("excrete", "Excretion and clearance", [
        { p: "The kidney clears water-soluble drugs and metabolites. Filtration removes unbound drug. The tubule can secrete some drugs and reabsorb others. Urine pH changes reabsorption: alkaline urine increases the excretion of acidic drugs, and acid urine increases the excretion of basic drugs. This is used in salicylate overdose, where alkaline urine increases salicylate excretion." },
        { p: "If kidney clearance falls, drugs cleared by the kidney accumulate unless the dose is reduced. See [[Dosing in renal impairment]]. Bile excretes some drugs into the gut. A drug excreted in bile can be reabsorbed, which is enterohepatic circulation, and this prolongs its effect. The oral contraceptive and some antibiotics interact through this path when gut bacteria are reduced." },
        { p: "Clearance is the volume of plasma cleared per unit time. Total clearance is the sum of liver clearance, kidney clearance, and any other route. A high clearance means the drug is removed quickly." },
      ]),
      S("half", "Half-life and steady state", [
        { p: "Half-life is the time for the plasma concentration to fall by half. It is longer when volume of distribution is larger, because more drug is sitting in tissues, and shorter when clearance is higher. A long half-life means the drug leaves slowly, and doses can be less frequent." },
        { p: "With repeated doses, the level rises until the amount cleared in a dosing interval equals the amount given. That balance is steady state. It takes about five half-lives to reach, and about five half-lives to fall away after the drug is stopped. A drug with a half-life of 8 hours reaches steady state in about 40 hours. Checking a level before steady state underestimates the eventual level." },
        { p: "If the half-life is long and treatment must reach the target level quickly, a loading dose is given. The maintenance dose then replaces what is cleared. Digoxin and amiodarone are examples where a loading regimen is used because the half-life is long." },
        { p: "The therapeutic range is the range of levels between a useful effect and toxicity. Drugs with a narrow range, including digoxin, lithium, gentamicin, phenytoin, and warfarin, are the ones whose levels are measured, and whose interactions matter most." },
      ]),
      S("order", "First-order and zero-order clearance", [
        { p: "In first-order kinetics, a constant fraction of the drug is cleared in each unit of time. The amount cleared is proportional to the concentration. Most drugs behave this way at clinical doses. Doubling the dose roughly doubles the steady level." },
        { p: "In zero-order kinetics, a constant amount is cleared in each unit of time, because the clearing process is saturated. The level rises more than expected when the dose is increased. Phenytoin shows zero-order kinetics within the therapeutic range, so a small dose increase can cause a large rise in level. Alcohol is cleared at a roughly constant rate. Aspirin in overdose saturates its usual path and behaves more like zero-order clearance." },
      ]),
      S("marks", "Where marks are lost", [
        { ul: [
          "Giving an intravenous dose a bioavailability below 1. By definition it is 1.",
          "Forgetting first-pass metabolism when explaining why an oral dose is higher than an intravenous dose.",
          "Treating volume of distribution as a real body fluid volume.",
          "Saying bound drug is the fraction that acts. Unbound drug acts.",
          "Saying steady state is reached after one half-life. It takes about five.",
          "Doubling a phenytoin dose and expecting the level only to double.",
          "Calling enzyme induction immediate. It takes days. Inhibition is faster.",
          "Reducing a loading dose for kidney impairment when the change should be to maintenance.",
        ] },
      ]),
      S("vs", "First-order or zero-order?", [
        { table: { cmp: true, head: ["", "First-order", "Zero-order"], rows: [
          ["Amount cleared", "A constant fraction", "A constant amount"],
          ["Depends on concentration", "Yes", "No, once saturated"],
          ["Dose increase", "Level rises in proportion", "Level can rise steeply"],
          ["Examples", "Most drugs", "Phenytoin, alcohol, high-dose aspirin"],
        ] } },
      ]),
    ],
    said: [
      "Steady state is often said to arrive after one half-life.",
      "Bound drug is often named as the fraction that produces the effect.",
    ],
  },
};
