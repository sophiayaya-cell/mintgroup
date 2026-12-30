export interface EnglishProductDetail {
  name: string;
  seoTitle?: string;
  tagline: string;
  seoDescription: string;
  summary: string;
  applications: { title: string; text: string }[];
  customizations: string[];
  qualityPoints: string[];
  specs: { label: string; value: string }[];
  relatedApplications: string[];
  relatedGuides: string[];
}

export interface EnglishApplicationPage {
  slug: string;
  title: string;
  seoDescription: string;
  intro: string;
  productSlugs: string[];
  decisionPoints: { title: string; text: string }[];
  sections: { heading: string; body: string[]; bullets?: string[] }[];
  relatedGuides: string[];
}

export interface EnglishGuidePage {
  slug: string;
  title: string;
  seoDescription: string;
  intro: string;
  updated?: string;
  sections: {
    heading: string;
    body: string[];
    bullets?: string[];
    table?: { caption?: string; headers: string[]; rows: string[][] };
    links?: { label: string; href: string }[];
  }[];
  faqs?: { question: string; answer: string }[];
  relatedProducts: string[];
  relatedApplications: string[];
}

export const EN_PRODUCT_DETAILS: Record<string, EnglishProductDetail> = {
  'spunbond-non-woven-fabric': {
    name: 'Spunbond Nonwoven Fabric',
    seoTitle: 'Spunbond Rolls for Diapers & Sanitary Napkins · MINT Hygiene',
    tagline: 'Engineered PP/PET nonwoven rolls for hygiene, medical, packaging and agricultural programs.',
    seoDescription:
      'Custom PP/PET spunbond nonwoven fabric for hygiene topsheets, backsheets, medical protection, packaging and agriculture. GSM, width and treatment options.',
    summary:
      'ZIBO MINT supplies PP/PET spunbond nonwoven fabric rolls in 10–200 GSM and widths from 50 to 3,200 mm for diaper and sanitary napkin topsheets and backsheets, medical components, packaging and agriculture, with MOQ from 1 ton for white and black. Spunbond nonwoven is made from continuous PP or PET filaments bonded into a strong, breathable sheet. It is a practical base material for converters and product manufacturers that need consistent roll formation, reliable tensile strength and options for hydrophilic, water-repellent or other functional finishes.',
    applications: [
      {
        title: 'Absorbent hygiene',
        text: 'Topsheets, backsheets, acquisition layers and other components for sanitary napkins, panty liners and diapers.',
      },
      {
        title: 'Medical and protective',
        text: 'Supporting layers, protective apparel components, disposable sheets and selected mask constructions.',
      },
      {
        title: 'Packaging and home textiles',
        text: 'Reusable bags, storage products, dust covers, sofa lining and disposable textile components.',
      },
      {
        title: 'Agriculture and geotextiles',
        text: 'Crop covers, protective cloths and selected civil-engineering separation or drainage applications.',
      },
    ],
    customizations: [
      'Typical weight range from 10 to 200 GSM',
      'Slit/custom widths from 50 to 3,200 mm',
      'Custom color and Pantone matching',
      'Hydrophilic, water-repellent, anti-static, UV or other functional treatments',
      'Roll length, core size, winding direction and packaging requirements',
      'Sample rolls for converter trials',
    ],
    qualityPoints: [
      'Incoming raw-material controls and batch traceability',
      'Inline checks for weight, width and roll formation',
      'Tensile and appearance checks against the approved sample',
      'Product test reports and current quality documents available for review',
    ],
    specs: [
      { label: 'Material', value: 'PP/PET spunbond' },
      { label: 'Construction', value: 'S / SS / SSS / SMS / SSMMS' },
      { label: 'Weight', value: 'Typical 10–200 GSM' },
      { label: 'Width', value: '50–3,200 mm, slitting available' },
      { label: 'Color', value: 'Custom color / Pantone matching' },
      { label: 'Treatment', value: 'Hydrophilic, water-repellent and other options' },
      { label: 'MOQ', value: 'White/black from 1 ton; blue from 2 tons; other colors from 3 tons' },
    ],
    relatedApplications: [
      'hygiene-product-nonwoven',
      'medical-protective-nonwoven',
      'agricultural-nonwoven-fabric',
      'packaging-industrial-nonwoven',
    ],
    relatedGuides: [
      'how-to-choose-nonwoven-fabric',
      'sms-vs-spunbond-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
  'sms-nonwoven-fabric': {
    name: 'SMS Nonwoven Fabric',
    seoTitle: 'SMS Nonwoven Fabric for Medical & Protective Use · MINT Hygiene',
    tagline: 'A spunbond–meltblown–spunbond composite for breathable protective barriers.',
    seoDescription:
      'SMS nonwoven fabric for surgical gowns, isolation apparel, drapes and protective products. Discuss GSM, barrier performance, width and finishing requirements.',
    summary:
      'ZIBO MINT supplies SMS nonwoven fabric rolls (20–60 GSM; SSMMS 25–70 GSM, width 50–3,200 mm) for surgical gowns, drapes, isolation apparel and protective products, with MOQ from 1 ton for white and black. SMS nonwoven combines two spunbond outer layers with a fine meltblown barrier layer. The construction supports strength, softness and particle or liquid barrier performance while retaining useful air permeability. Final performance should always be confirmed with the test method required by the destination market.',
    applications: [
      {
        title: 'Surgical gowns',
        text: 'Protective fabric for disposable surgical gowns, reinforced gowns and isolation apparel.',
      },
      {
        title: 'Drapes and procedure packs',
        text: 'Barrier components for drapes, wrappers and procedure kits where liquid resistance is important.',
      },
      {
        title: 'Protective workwear',
        text: 'Selected coveralls, aprons and industrial protective articles depending on the required barrier level.',
      },
      {
        title: 'Medical consumables',
        text: 'Barrier or isolation components used in disposable medical and care products.',
      },
    ],
    customizations: [
      'SMS 20–60 GSM, SSMMS 25–70 GSM',
      'Slit/custom widths from 50 to 3,200 mm',
      'Alcohol, water or plasma-repellent finishing where required',
      'Color matching and roll packaging options',
      'Slitting and edge treatment according to converter requirements',
      'Pre-production samples for target-market testing',
    ],
    qualityPoints: [
      'Construction and layer consistency checked against the approved sample',
      'Weight, width, appearance and roll quality inspected',
      'Barrier performance confirmed by agreed third-party test methods',
      'Batch and roll traceability retained for production follow-up',
    ],
    specs: [
      { label: 'Construction', value: 'Spunbond / meltblown / spunbond' },
      { label: 'Weight', value: 'SMS 20–60 GSM, SSMMS 25–70 GSM' },
      { label: 'Width', value: '50–3,200 mm, slitting available' },
      { label: 'Finishing', value: 'Selected repellent or functional treatments' },
      { label: 'Use', value: 'Surgical, isolation and protective articles' },
      { label: 'MOQ', value: 'White/black from 1 ton; blue from 2 tons; other colors from 3 tons' },
    ],
    relatedApplications: ['medical-protective-nonwoven', 'hygiene-product-nonwoven'],
    relatedGuides: [
      'medical-nonwoven-fabric-buying-checklist',
      'sms-vs-spunbond-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
  'laminated-nonwoven-fabric': {
    name: 'Laminated Nonwoven Fabric',
    seoTitle: 'PE-Laminated Nonwoven Fabric for Hygiene Backsheets · MINT Hygiene',
    tagline: 'Water-resistant, breathable and printable laminates for demanding disposable products.',
    seoDescription:
      'PE-laminated nonwoven fabric for hygiene backsheets, underpad barrier layers, medical drapes and protective products. Breathable or standard film options.',
    summary:
      'ZIBO MINT supplies PE-laminated nonwoven fabric rolls (base fabric 15–60 GSM + PE film 10–30 GSM, breathable PE available, width 50–3,200 mm) for hygiene backsheets, underpad barrier layers and medical drapes, with MOQ from 1 ton for white and black. Laminated nonwoven combines a nonwoven substrate with a functional film or coating. The construction can provide improved liquid resistance, dimensional stability and surface performance while retaining flexibility for converting, printing and fabrication.',
    applications: [
      {
        title: 'Hygiene backsheet & underpad barrier layer',
        text: 'PE-laminated spunbond for diaper and sanitary napkin backsheets and underpad waterproof layers. Breathable or standard PE film, printable surface and stable lamination strength for high-speed converting lines.',
      },
      {
        title: 'Medical drapes and protection',
        text: 'Liquid-resistant layers for surgical drapes, procedure covers and selected protective products.',
      },
      {
        title: 'Floor and surface protection',
        text: 'Temporary protection films for decoration, construction, renovation and equipment covers.',
      },
      {
        title: 'Packaging',
        text: 'Protective bags, covers and disposable packaging where strength and liquid resistance are useful.',
      },
      {
        title: 'Agricultural protection',
        text: 'Cold-weather, moisture-retaining and rain-protection fabrics for selected growing and storage uses.',
      },
    ],
    customizations: [
      'Typical total weight from 25 to 90 GSM, subject to construction',
      'Slit/custom widths from 50 to 3,200 mm',
      'Microporous breathable or water-resistant film options',
      'Custom color and Pantone matching',
      'Roll length, packing and slitting requirements',
      'Application-specific samples and trial rolls',
    ],
    qualityPoints: [
      'Lamination bond and appearance inspected against the approved standard',
      'Weight, width and roll consistency checked',
      'Water resistance and breathability verified with agreed test methods',
      'Traceable production records for repeat orders',
    ],
    specs: [
      { label: 'Construction', value: 'Nonwoven with functional film or coating' },
      { label: 'Base fabric', value: '15–60 GSM' },
      { label: 'PE film', value: '10–30 GSM, breathable PE available' },
      { label: 'Weight', value: 'Typical 25–90 GSM' },
      { label: 'Width', value: '50–3,200 mm' },
      { label: 'Color', value: 'Custom color available' },
      { label: 'Function', value: 'Water-resistant or microporous breathable options' },
      { label: 'MOQ', value: 'White/black from 1 ton; blue from 2 tons; other colors from 3 tons' },
    ],
    relatedApplications: [
      'hygiene-product-nonwoven',
      'medical-protective-nonwoven',
      'packaging-industrial-nonwoven',
      'agricultural-nonwoven-fabric',
    ],
    relatedGuides: [
      'how-to-choose-nonwoven-fabric',
      'medical-nonwoven-fabric-buying-checklist',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
  'medical-care-pads': {
    name: 'Medical Care Pads',
    tagline: 'Absorbent disposable pads for clinics, home care and post-operative use.',
    seoDescription:
      'Custom medical care pads and disposable underpads with absorbent cores for clinics, home care and post-operative use. Discuss size, absorbency and packaging.',
    summary:
      'Medical care pads use a skin-contact top sheet, an absorbent core and a protective back sheet. The construction is designed for convenient, hygienic protection in clinics, care facilities, home care and recovery settings, with size and absorbency selected for the intended use.',
    applications: [
      {
        title: 'Clinics and hospitals',
        text: 'Disposable surface protection for examination, treatment and procedure areas.',
      },
      {
        title: 'Home care',
        text: 'Absorbent protection that supports dignity, comfort and easier routine care.',
      },
      {
        title: 'Post-operative recovery',
        text: 'Temporary protection around recovery areas where convenient disposal is valuable.',
      },
      {
        title: 'Care facilities',
        text: 'High-volume disposable pads for nursing and assisted-care environments.',
      },
    ],
    customizations: [
      'Custom dimensions and folded formats',
      'Absorbency and core construction selected by use case',
      'Soft top sheet and water-resistant back sheet options',
      'Private-label packaging, bags and cartons',
      'Quantity per pack and shipping-carton configuration',
      'Sample sets for clinical evaluation',
    ],
    qualityPoints: [
      'Incoming-material and adhesive checks',
      'Absorbency, sealing and appearance verified against the approved sample',
      'Controlled folding, packing and batch identification',
      'Destination-market documentation confirmed before quotation',
    ],
    specs: [
      { label: 'Construction', value: 'Top sheet + absorbent core + back sheet' },
      { label: 'Size', value: 'Custom dimensions available' },
      { label: 'Absorbency', value: 'Selected according to application' },
      { label: 'Packaging', value: 'OEM/private-label options' },
      { label: 'Use', value: 'Medical, home care and recovery' },
    ],
    relatedApplications: ['medical-protective-nonwoven', 'hygiene-product-nonwoven'],
    relatedGuides: [
      'medical-nonwoven-fabric-buying-checklist',
      'custom-nonwoven-fabric-oem-odm-guide',
      'how-to-choose-nonwoven-fabric',
    ],
  },
  'agricultural-nonwoven-fabric': {
    name: 'Agricultural Nonwoven Fabric',
    tagline: 'Breathable covers and protective fabrics for crop, soil and storage applications.',
    seoDescription:
      'Agricultural nonwoven fabric for crop covers, seedling protection, weed barriers and storage. Review GSM, width, UV and porosity requirements.',
    summary:
      'Agricultural nonwoven fabrics can provide breathable insulation, moisture management and physical protection without the weight of many conventional covers. The useful construction depends on crop, season, climate and how the fabric will be installed and reused.',
    applications: [
      {
        title: 'Crop and seedling protection',
        text: 'Lightweight covers for temperature buffering, moisture retention and early-season protection.',
      },
      {
        title: 'Weed control',
        text: 'Ground-cover formats used to reduce light penetration and limit weed growth around crops.',
      },
      {
        title: 'Shade and wind protection',
        text: 'Selected fabrics for horticultural structures, windbreaks and temporary protection.',
      },
      {
        title: 'Storage and transport',
        text: 'Breathable protective covers for agricultural goods and equipment.',
      },
    ],
    customizations: [
      'Typical weight range from 12 to 100 GSM',
      'Widths from 15 to 320 cm, with converted formats available',
      'White, black or custom colors',
      'UV-stabilized options for suitable service conditions',
      'Perforation, slit width and roll length discussed by crop',
      'Cut lengths and converted covers on request',
    ],
    qualityPoints: [
      'Weight and width checked against the approved order',
      'Fabric appearance and hole or slit consistency inspected',
      'UV and weathering expectations agreed before production',
      'Packaging and roll markings configured for field use',
    ],
    specs: [
      { label: 'Material', value: 'Polypropylene nonwoven' },
      { label: 'Weight', value: 'Typical 12–100 GSM' },
      { label: 'Width', value: '15–320 cm' },
      { label: 'Color', value: 'White, black or custom' },
      { label: 'Options', value: 'UV stabilization and converted formats' },
    ],
    relatedApplications: [
      'agricultural-nonwoven-fabric',
      'packaging-industrial-nonwoven',
      'hygiene-product-nonwoven',
    ],
    relatedGuides: [
      'how-to-choose-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
};

export const EN_APPLICATION_PAGES: EnglishApplicationPage[] = [
  {
    slug: 'hygiene-product-nonwoven',
    title: 'Nonwoven Materials for Hygiene Products',
    seoDescription:
      'Choose spunbond and laminated nonwoven fabrics for sanitary napkins, panty liners and diapers. Compare GSM, softness, liquid handling and roll requirements.',
    intro:
      'Absorbent hygiene products depend on several nonwoven components working together. The right substrate is selected from the finished product backward: how the liquid should move, how the surface should feel, how the back sheet must perform and how the converter will run the roll.',
    productSlugs: ['spunbond-non-woven-fabric', 'laminated-nonwoven-fabric'],
    decisionPoints: [
      {
        title: 'Surface behavior',
        text: 'Hydrophilic finishes help liquid move into the absorbent core, while water-repellent finishes support barrier or back-sheet functions.',
      },
      {
        title: 'Softness and strength',
        text: 'Fiber construction, GSM and bonding affect drape, tensile strength and the hand feel of the finished article.',
      },
      {
        title: 'Converting performance',
        text: 'Roll width, winding direction, splice practice, elongation and consistency can be as important as the laboratory specification.',
      },
    ],
    sections: [
      {
        heading: 'Start with the component, not only GSM',
        body: [
          'A purchase specification should describe where the nonwoven will be used: topsheet, acquisition layer, back sheet, side gather or packaging. Two fabrics with the same GSM can behave differently because of fiber, bonding, finish and roll formation.',
          'For a new hygiene program, agree on a reference sample and a short qualification checklist before discussing volume pricing. This reduces late-stage changes after converter trials.',
        ],
        bullets: [
          'Target product and component',
          'Required liquid handling and hand feel',
          'Roll width, length and core size',
          'Expected converting speed and process',
          'Destination-market documentation needs',
        ],
      },
      {
        heading: 'Request the right sample',
        body: [
          'A laboratory swatch is useful for initial comparison, but a production-like roll is needed to assess unwinding, tension and splice behavior. Ask the supplier to identify the exact construction represented by the sample.',
          'When a treatment is changed, treat it as a new qualification item. Hydrophilic and repellent finishes may alter both liquid behavior and converting feel.',
        ],
      },
      {
        heading: 'Qualify the supplier as well as the fabric',
        body: [
          'Consistent supply requires change control. Confirm how raw materials, treatment recipes, roll dimensions and packaging are controlled. For repeat orders, keep an approved sample and an agreed inspection sheet.',
          'Include response time, replacement policy and batch traceability in the commercial discussion so quality issues can be handled quickly.',
        ],
      },
    ],
    relatedGuides: [
      'how-to-choose-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
  {
    slug: 'medical-protective-nonwoven',
    title: 'Nonwoven Materials for Medical and Protective Products',
    seoDescription:
      'Compare SMS, spunbond, laminated nonwoven and absorbent pads for surgical gowns, drapes, isolation products and care applications.',
    intro:
      'Medical and protective products usually combine more than one material to balance barrier performance, strength, breathability and comfort. The specification should be built around the intended risk, test method and regulatory route rather than a generic description such as “medical grade.”',
    productSlugs: [
      'sms-nonwoven-fabric',
      'spunbond-non-woven-fabric',
      'laminated-nonwoven-fabric',
      'medical-care-pads',
    ],
    decisionPoints: [
      {
        title: 'Barrier level',
        text: 'Define whether the product needs particle, splash, water or another measurable barrier performance and which test standard applies.',
      },
      {
        title: 'Breathability and comfort',
        text: 'Higher barrier does not always mean a heavier fabric. Layered SMS and selected laminates can balance protection and air permeability.',
      },
      {
        title: 'Documentation',
        text: 'Agree on test reports, quality documents and traceability before sampling because requirements vary by product class and market.',
      },
    ],
    sections: [
      {
        heading: 'SMS, spunbond and laminates have different jobs',
        body: [
          'SMS uses a meltblown barrier layer between spunbond outer layers. It is commonly considered for gowns, drapes and selected protective products. Spunbond provides strength and breathability and is often used as a support or outer component. Laminated fabric adds a film or coating for liquid resistance.',
          'Selecting only by product name is not enough. Layer weight, fiber type, bonding, finishing and test method determine the useful performance.',
        ],
        bullets: [
          'SMS for layered barrier constructions',
          'Spunbond for strength, softness and breathability',
          'Laminates for water-resistant or film-based barriers',
          'Absorbent pads for liquid capture and surface protection',
        ],
      },
      {
        heading: 'Build a test plan before the pilot order',
        body: [
          'List the finished-product requirements first, then ask suppliers for data from the applicable method. Keep test reports linked to the batch or construction being quoted.',
          'A trial should cover more than laboratory results. Evaluate cutting, sealing, sewing, folding, sterilization exposure if relevant, packaging and end-user comfort.',
        ],
      },
      {
        heading: 'Keep claims specific',
        body: [
          'Use measurable claims such as GSM, width, tensile result and agreed test method instead of broad claims that cannot be supported. Current quality documents should be reviewed before quotation and again when the supplier or construction changes.',
          'For regulated products, confirm the responsibilities of the material supplier and finished-product manufacturer with a qualified compliance specialist.',
        ],
      },
    ],
    relatedGuides: [
      'medical-nonwoven-fabric-buying-checklist',
      'sms-vs-spunbond-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
  {
    slug: 'agricultural-nonwoven-fabric',
    title: 'Agricultural Nonwoven Fabric by Application',
    seoDescription:
      'Select agricultural nonwoven fabric for crop covers, seedling protection, weed control and storage. Compare GSM, width, color, UV and field conditions.',
    intro:
      'Agricultural fabric is exposed to sun, wind, moisture and repeated handling. A useful specification therefore starts with the crop, climate and installation method, not with a single GSM figure.',
    productSlugs: ['agricultural-nonwoven-fabric', 'spunbond-non-woven-fabric'],
    decisionPoints: [
      {
        title: 'Climate and season',
        text: 'Temperature buffering, light transmission, airflow and moisture behavior should match the crop and expected weather.',
      },
      {
        title: 'Installation life',
        text: 'Single-season covers and reusable ground fabrics have different strength, UV and handling requirements.',
      },
      {
        title: 'Width and handling',
        text: 'Roll width, weight, core and perforation affect field handling, wind resistance and labor requirements.',
      },
    ],
    sections: [
      {
        heading: 'Crop covers',
        body: [
          'Lightweight nonwoven covers can protect seedlings and early crops while allowing air and moisture movement. Select GSM, width and porosity with the crop canopy and expected temperature range in mind.',
          'If the fabric will be reused, ask for a UV-stabilized construction and test handling strength after representative exposure.',
        ],
      },
      {
        heading: 'Ground and weed-control fabrics',
        body: [
          'For ground cover, opacity, water permeability, puncture resistance and installation method are central. A heavier fabric may not automatically be better if the field layout creates concentrated stress.',
          'Confirm whether the product must allow water and nutrients to pass and whether the edges will be buried, pinned or mechanically tensioned.',
        ],
      },
      {
        heading: 'A practical field trial',
        body: [
          'Run a small field trial before a large order. Record installation date, wind exposure, crop response and handling damage so the next order can be specified from observed performance.',
          'Keep roll identification and the approved sample so color, width and construction can be compared across deliveries.',
        ],
      },
    ],
    relatedGuides: [
      'how-to-choose-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
  {
    slug: 'packaging-industrial-nonwoven',
    title: 'Nonwoven Fabric for Packaging and Industrial Uses',
    seoDescription:
      'Source nonwoven fabric for bags, dust covers, protective packaging and industrial covers. Compare strength, water resistance, lamination and roll dimensions.',
    intro:
      'Packaging and industrial applications often value repeatability, strength and cost efficiency more than specialist medical performance. The right choice still depends on the finished item, printing process and expected handling.',
    productSlugs: [
      'spunbond-non-woven-fabric',
      'laminated-nonwoven-fabric',
      'agricultural-nonwoven-fabric',
    ],
    decisionPoints: [
      {
        title: 'Load and handling',
        text: 'Tensile and tear requirements follow the bag or cover design, carried weight and handling method.',
      },
      {
        title: 'Surface and printing',
        text: 'Print method, ink adhesion and desired finish influence the substrate and any surface treatment.',
      },
      {
        title: 'Liquid protection',
        text: 'A laminated or water-resistant construction may be appropriate when the product must resist spills, rain or contamination.',
      },
    ],
    sections: [
      {
        heading: 'Define the finished construction',
        body: [
          'Show the supplier the finished bag, cover or protective item, including seams and the way it will be loaded. A fabric that performs well as a flat sheet can fail when the design concentrates stress at a handle or seam.',
          'Include print and conversion trials when appearance is important. Color can shift across batches and printed areas can behave differently during folding and sealing.',
        ],
      },
      {
        heading: 'Balance weight and cost',
        body: [
          'Lower GSM can reduce material cost, but it may also increase the risk of tearing or reduce the desired hand feel. Compare total cost after waste, downtime and returns, not only the price per kilogram.',
          'Lamination can improve liquid resistance and dimensional stability, but it changes flexibility, weight and recyclability. Confirm what the end market values before locking the construction.',
        ],
      },
      {
        heading: 'Agree on acceptance criteria',
        body: [
          'Use a written specification and an approved sample for color, width, weight tolerance, roll formation and packaging. Include a practical defect limit so both sides inspect to the same standard.',
          'For repeat orders, keep production and packaging records aligned with the original reference sample.',
        ],
      },
    ],
    relatedGuides: [
      'how-to-choose-nonwoven-fabric',
      'custom-nonwoven-fabric-oem-odm-guide',
    ],
  },
];

export const EN_GUIDE_PAGES: EnglishGuidePage[] = [
  {
    slug: 'how-to-choose-gsm-spunbond-nonwoven-fabric',
    title: 'How to Choose GSM for Spunbond Nonwoven Fabric: Topsheet, Backsheet and Hygiene Applications',
    seoDescription:
      'Typical GSM ranges for spunbond nonwoven by application: diaper and sanitary topsheets 10–25 gsm, mask outer layers 25–30 gsm, surgical gown SMS 35–60 gsm, shopping bags 60–120 gsm, plus tolerance and quotation guidance.',
    intro:
      'Short answer: absorbent hygiene topsheets usually run 10–25 gsm, mask outer layers 25–30 gsm, SMS for surgical gowns 35–60 gsm, agricultural covers 15–30 gsm, and shopping-bag spunbond 60–120 gsm. The right GSM depends on the component the fabric becomes, not on the fabric alone. This guide explains how to pick a starting weight, what changes when you move up or down, and what to send a factory for an accurate quotation.',
    updated: '30 December 2026',
    sections: [
      {
        heading: 'Typical GSM by application',
        body: [
          'Use the table as a starting point for sampling, then confirm on your own converting line. Constructions differ: a hydrophilic topsheet, a water-repellent backsheet base and a printed bag fabric can share a GSM and still behave very differently.',
        ],
        table: {
          caption: 'Common starting GSM ranges by application',
          headers: ['Application', 'Typical GSM', 'Notes'],
          rows: [
            ['Diaper topsheet', '10–25 gsm', 'Lightweight hydrophilic spunbond; softness and liquid strike-through matter more than strength.'],
            ['Sanitary napkin topsheet', '10–25 gsm', 'Similar range to diaper topsheet; embossing and finish affect hand feel.'],
            ['Backsheet base fabric (before PE lamination)', 'Within 15–60 gsm base + 10–30 gsm PE film', 'Choose base weight together with film weight and breathability; see our PE-laminated nonwoven page.'],
            ['Mask outer layer', '25–30 gsm', 'Common spunbond outer layer weight; filtration comes from the meltblown middle layer, not the spunbond.'],
            ['Surgical gown (SMS)', '35–60 gsm', 'SMS construction for barrier and strength; spunbond alone is not a substitute where a barrier is required.'],
            ['Agricultural cover', '15–30 gsm', 'Light covers favour light transmission; heavier weights last longer outdoors.'],
            ['Shopping bags', '60–120 gsm', 'Heavier fabric for load bearing and print quality; colour MOQ applies.'],
            ['Medical care pads and underpads', 'By construction', 'Weight depends on the pad structure and absorbent core; send your current specification or a sample for matching.'],
          ],
        },
      },
      {
        heading: 'What changes when GSM goes up or down',
        body: [
          'Higher GSM generally means a thicker, stronger and stiffer sheet with lower breathability and higher material cost per square metre. Lower GSM reduces cost and improves softness and drape, but leaves less margin for tension on high-speed lines and for converting waste.',
          'GSM and thickness are not proportional. Fibre fineness, loft and calendering all affect thickness at the same weight. If thickness is an acceptance criterion, specify both the tolerance and the test method rather than relying on GSM alone.',
        ],
        bullets: [
          'Cost: material is priced by weight, so GSM is the single biggest lever on cost per piece.',
          'Strength: heavier fabric tolerates higher line tension and heavier finished products.',
          'Softness: lighter topsheet weights usually feel softer against skin.',
          'Breathability: heavier and laminated constructions pass less air and vapour.',
        ],
      },
      {
        heading: 'Tolerance: plan around ±5%',
        body: [
          'Our standard control is gram weight ±5%, width ±1 cm (or ±1%), roll length ±0.5%, with no more than one splice per roll, clearly marked. When you compare quotations, compare on the same nominal GSM and the same tolerance; a cheaper quote at a lower actual weight is not the same product.',
          'If your line needs tighter control, agree the acceptance criteria in the contract before production and inspect against them.',
        ],
      },
      {
        heading: 'How to ask a factory for a quotation',
        body: [
          'Send four items first: GSM, width, colour and functional treatment (hydrophilic, hydrophobic, anti-static, anti-alcohol or flame-retardant). Add the end product and your target quantity. Roll length normally follows our standard unless your equipment needs a specific length.',
          'Minimum order depends on colour: white and black from 1 ton, blue from 2 tons, other colours from 3 tons. Standard samples of 1–2 m in standard GSM and width are free with freight collect, and the sample freight is refunded once you place an order. Quotations are normally FOB Qingdao; CIF, CFR, DDP and L/C can be discussed after negotiation.',
        ],
        links: [
          { label: 'Spunbond nonwoven fabric rolls', href: '/en/products/spunbond-non-woven-fabric/' },
          { label: 'PE-laminated nonwoven for backsheets', href: '/en/products/laminated-nonwoven-fabric/' },
          { label: 'Ordering, MOQ and sample FAQ', href: '/en/faq/' },
          { label: 'Container loading planner', href: '/tools/container-loading-planner' },
        ],
      },
    ],
    faqs: [
      {
        question: 'What GSM is used for diaper topsheet spunbond?',
        answer:
          'Diaper and sanitary napkin topsheet spunbond is typically 10–25 gsm, usually with a hydrophilic finish so liquid passes through quickly into the absorbent core. Confirm softness and strike-through on samples before ordering.',
      },
      {
        question: 'Does higher GSM always mean better quality?',
        answer:
          'No. Higher GSM means heavier, stronger and stiffer fabric at higher cost. For topsheets, extra weight can reduce softness and breathability without improving the finished product. Match the weight to the component, then test.',
      },
      {
        question: 'What GSM tolerance should I expect?',
        answer:
          'Our standard control is gram weight ±5%, width ±1 cm (or ±1%) and roll length ±0.5%, with no more than one splice per roll, clearly marked. Tighter criteria can be agreed in the contract.',
      },
      {
        question: 'Can I order a custom GSM and width?',
        answer:
          'Yes. Spunbond is available in 10–200 gsm with custom widths from 50 to 3,200 mm. Minimum order is 1 ton for white and black, 2 tons for blue and 3 tons for other colours.',
      },
      {
        question: 'What should I send to get an accurate quotation?',
        answer:
          'Send the end product, GSM, width, colour, functional treatment and target quantity. With those items we can quote like for like, normally FOB Qingdao, and suggest a sample specification if you are unsure.',
      },
    ],
    relatedProducts: [
      'spunbond-non-woven-fabric',
      'laminated-nonwoven-fabric',
      'sms-nonwoven-fabric',
    ],
    relatedApplications: ['hygiene-product-nonwoven', 'medical-protective-nonwoven'],
  },
  {
    slug: 'how-to-choose-nonwoven-fabric',
    title: 'How to Choose Nonwoven Fabric for a New Product',
    seoDescription:
      'A practical buying guide for choosing nonwoven fabric by application, GSM, strength, softness, liquid handling, width and required documentation.',
    intro:
      'The most common sourcing mistake is to start with a familiar GSM or a low price per kilogram. A better process begins with the finished product, its conversion method and the performance that customers will notice.',
    sections: [
      {
        heading: '1. Define the finished product and component',
        body: [
          'Write down where the nonwoven will sit and what job it performs. A topsheet, back sheet, protective barrier, bag body and crop cover all have different priorities.',
          'Include the finished dimensions, expected load or use life, printing method, seam method and packing format. These details help the supplier recommend a construction rather than send a generic sample.',
        ],
      },
      {
        heading: '2. Translate requirements into measurable criteria',
        body: [
          'Use measurable language for weight, width, tensile strength, elongation, liquid behavior, color and roll geometry. Add any required test standards and documentation.',
          'If a property cannot yet be measured, state the user experience you want and ask for a trial plan. “Soft” and “strong” should eventually become a reference sample and test method.',
        ],
        bullets: [
          'Material and construction',
          'GSM tolerance and width tolerance',
          'Surface treatment or finish',
          'Roll length, core and winding direction',
          'Packaging and batch identification',
        ],
      },
      {
        heading: '3. Validate the roll, not only the swatch',
        body: [
          'Converter trials reveal unwinding, splice, tension and static behavior that small swatches cannot show. Ask for a roll that represents production, not a special hand sample.',
          'Record the machine, speed, settings and result. If the fabric is changed, repeat the trial rather than assuming equivalent performance.',
        ],
      },
      {
        heading: '4. Compare total program cost',
        body: [
          'A lower material price may be offset by higher waste, slower conversion, extra packaging or inconsistent roll changes. Compare landed cost and process yield using the same finished-product specification.',
          'Confirm MOQ, sample cost, lead time, payment terms, change-control process and how deviations are handled.',
        ],
      },
    ],
    relatedProducts: [
      'spunbond-non-woven-fabric',
      'sms-nonwoven-fabric',
      'laminated-nonwoven-fabric',
      'agricultural-nonwoven-fabric',
    ],
    relatedApplications: [
      'hygiene-product-nonwoven',
      'medical-protective-nonwoven',
      'packaging-industrial-nonwoven',
    ],
  },
  {
    slug: 'sms-vs-spunbond-nonwoven-fabric',
    title: 'SMS vs Spunbond Nonwoven Fabric',
    seoDescription:
      'Compare SMS and spunbond nonwoven fabric: layered barrier performance, strength, breathability, typical applications and how to specify the right option.',
    intro:
      'SMS and spunbond are related names, but they are not interchangeable. Spunbond describes a filament nonwoven; SMS describes a layered construction that includes meltblown fibers for added barrier performance.',
    sections: [
      {
        heading: 'What is spunbond nonwoven?',
        body: [
          'Spunbond fabric is formed from continuous filaments laid into a web and bonded. It offers useful strength, breathability and cost efficiency for many hygiene, packaging, medical-support and agricultural products.',
          'It can be treated to become hydrophilic or water-repellent, but its barrier behavior is different from a dedicated multilayer SMS construction.',
        ],
        bullets: [
          'Good strength-to-weight ratio',
          'Breathable and flexible',
          'Suitable for support layers, covers, packaging and hygiene components',
          'Available in a broad GSM and width range',
        ],
      },
      {
        heading: 'What is SMS nonwoven?',
        body: [
          'SMS combines spunbond, meltblown and spunbond layers. The fine meltblown layer increases filtration or barrier capability while the outer spunbond layers contribute strength and surface protection.',
          'The exact ratio and GSM distribution determine performance. A 3-layer structure with one light meltblown layer is not the same as another SMS with different layer weights.',
        ],
        bullets: [
          'Used in gowns, drapes and selected protective articles',
          'Can balance barrier and breathability',
          'Performance depends on layer construction and finishing',
          'Requires application-specific testing',
        ],
      },
      {
        heading: 'How to choose',
        body: [
          'Choose spunbond when the main job is strength, covering, liquid transport or a non-barrier support function. Consider SMS when the finished product needs a defined barrier against particles, splash or liquid.',
          'Do not use product names as a substitute for testing. Ask for the exact construction, GSM and test method and run a finished-product trial.',
        ],
      },
    ],
    relatedProducts: ['sms-nonwoven-fabric', 'spunbond-non-woven-fabric'],
    relatedApplications: [
      'medical-protective-nonwoven',
      'hygiene-product-nonwoven',
    ],
  },
  {
    slug: 'custom-nonwoven-fabric-oem-odm-guide',
    title: 'Custom Nonwoven Fabric OEM/ODM Buying Guide',
    seoDescription:
      'Prepare a custom nonwoven fabric OEM/ODM request covering construction, GSM, width, treatment, samples, MOQ, packaging, quality checks and lead time.',
    intro:
      'A useful OEM request answers design and supply questions together. Material performance, roll format and commercial terms all affect whether a sample becomes a reliable repeat order.',
    sections: [
      {
        heading: 'Prepare a one-page project brief',
        body: [
          'Describe the finished product, target market, expected volume, target launch date and the property that matters most. Attach drawings or photographs with dimensions.',
          'List any must-have document, color, packaging or test requirement. Mark optional preferences separately so the supplier can propose practical alternatives.',
        ],
        bullets: [
          'Product and intended use',
          'Material and construction preference',
          'GSM, width and roll format',
          'Color, finish or treatment',
          'Sample quantity and deadline',
          'Destination market and documentation',
        ],
      },
      {
        heading: 'Agree on the sample route',
        body: [
          'Clarify whether the first sample is an existing construction or a new development. Ask how many samples or meters are included and what information will accompany them.',
          'Define what the sample must prove: hand feel, liquid behavior, tensile strength, adhesion, print appearance or compatibility with a converter.',
        ],
      },
      {
        heading: 'Document commercial assumptions',
        body: [
          'Ask for MOQ, trial-order options, lead time, packing details, payment terms, freight basis and the validity period. Confirm whether a specification change resets sampling or MOQ.',
          'Before mass production, approve a written inspection criterion and a retained reference sample. This is the basis for handling batch differences.',
        ],
      },
      {
        heading: 'Plan the first production run',
        body: [
          'Keep the first run modest enough to review the process, packaging and roll quality before scaling. Record any change requested by the converter or end customer.',
          'A clear change history makes repeat orders faster and reduces the chance of an unexpected specification drift.',
        ],
      },
    ],
    relatedProducts: [
      'spunbond-non-woven-fabric',
      'sms-nonwoven-fabric',
      'laminated-nonwoven-fabric',
      'medical-care-pads',
    ],
    relatedApplications: [
      'hygiene-product-nonwoven',
      'medical-protective-nonwoven',
      'packaging-industrial-nonwoven',
    ],
  },
  {
    slug: 'medical-nonwoven-fabric-buying-checklist',
    title: 'Medical Nonwoven Fabric Buying Checklist',
    seoDescription:
      'A practical checklist for buying medical nonwoven fabric, including barrier requirements, test methods, samples, traceability, documentation and change control.',
    intro:
      'Medical purchasing decisions should be based on the finished product, the market’s regulatory path and documented test methods. The checklist below helps structure the first supplier comparison.',
    sections: [
      {
        heading: '1. Define the product and use environment',
        body: [
          'Identify whether the material is for a gown, drape, isolation product, pad, packaging component or another article. Record expected fluid exposure, wear time, cleaning or sterilization conditions and disposal route.',
          'The same nonwoven can be suitable for one construction and unsuitable for another because seams, folds and reinforcement change performance.',
        ],
      },
      {
        heading: '2. Specify measurable barrier and strength requirements',
        body: [
          'Ask for the test method and sample conditioning along with the result. Confirm whether a supplier’s value applies to the proposed construction or a different reference product.',
          'Define acceptance limits and the retest process before ordering. Keep reports linked to the construction and batch.',
        ],
        bullets: [
          'Barrier or liquid-resistance requirement',
          'Tensile and elongation requirements',
          'Weight and width tolerances',
          'Color and visual appearance',
          'Roll and packaging acceptance criteria',
        ],
      },
      {
        heading: '3. Review documents and responsibilities',
        body: [
          'Ask for current quality documents relevant to the proposed material. Do not accept logo-only certificate images without checking the scope and validity.',
          'Clarify which party is responsible for finished-product testing, regulatory registration, labeling and post-market obligations in the destination market.',
        ],
      },
      {
        heading: '4. Validate production compatibility',
        body: [
          'Test the actual conversion process, including cutting, sealing, sewing, folding, sterilization or aging where applicable. Include operator feedback on handling and appearance.',
          'Agree how changes in resin, layer construction, treatment or sub-supplier will be communicated before shipment.',
        ],
      },
    ],
    relatedProducts: [
      'sms-nonwoven-fabric',
      'spunbond-non-woven-fabric',
      'laminated-nonwoven-fabric',
      'medical-care-pads',
    ],
    relatedApplications: [
      'medical-protective-nonwoven',
      'hygiene-product-nonwoven',
    ],
  },
];

export const getApplicationPage = (slug: string) =>
  EN_APPLICATION_PAGES.find((page) => page.slug === slug);

export const getGuidePage = (slug: string) =>
  EN_GUIDE_PAGES.find((page) => page.slug === slug);
