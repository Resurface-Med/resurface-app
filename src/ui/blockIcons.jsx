/* Block icons, in the notes bundle rather than fetched one by one.
   A mask loaded from /nicons flickered on phones and waited on the network.
   These are the same Health Icons drawings, filled with the row's colour. */
import heart from "../../public/nicons/heart-organ.svg?raw";
import nuclei from "../../public/nicons/cell-nuclei.svg?raw";
import lungs from "../../public/nicons/lungs.svg?raw";
import stomach from "../../public/nicons/stomach.svg?raw";
import thyroid from "../../public/nicons/thyroid.svg?raw";
import blood from "../../public/nicons/blood-cells.svg?raw";
import joints from "../../public/nicons/joints.svg?raw";
import kidneys from "../../public/nicons/kidneys.svg?raw";
import child from "../../public/nicons/child-care.svg?raw";
import neuro from "../../public/nicons/neurology.svg?raw";
import mind from "../../public/nicons/mental-health.svg?raw";
import repro from "../../public/nicons/female-reproductive_system.svg?raw";

const ICONS = {
  Cardiology: heart,
  Principles: nuclei,
  Respiratory: lungs,
  Gastrointestinal: stomach,
  Endocrine: thyroid,
  Haematology: blood,
  MSK: joints,
  Renal: kidneys,
  "Child & Family": child,
  Neurology: neuro,
  Psychiatry: mind,
  "Sexual Health & Reproduction": repro,
};

export function BlockIcon({ name }) {
  const svg = ICONS[name];
  if (!svg) return <span className="nm-bicon is-none" aria-hidden="true" />;
  return <span className="nm-bicon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}
