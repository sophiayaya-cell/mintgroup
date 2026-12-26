// FAQ 页数据：与 REVOR 统一口径 FAQ（2026-12-26）同源。可见问答与 FAQPage JSON-LD 共用。
export type FaqGroup = { title: string; items: { question: string; answer: string }[] };
export const EN_FAQ_GROUPS: FaqGroup[] = [
  { title: "Products & specifications", items: [
    { question: "What is spunbond nonwoven?", answer: "Spunbond melts PP (or PET) resin and spins continuous filaments directly from the spinneret, lays them into a web and bonds them by calendering in one step. It offers good strength and low cost. Our spunbond range is 10–200 gsm, in S/SS/SSS constructions, with custom widths from 50 to 3,200 mm." },
    { question: "What is laminated nonwoven?", answer: "Laminated nonwoven is a composite in which a nonwoven fabric is bonded to another layer — in our case PE film — so the layers act as one material. Our PE-laminated rolls use a spunbond base of 15–60 gsm plus PE film of 10–30 gsm (plain or microporous breathable), mainly as hygiene backsheets and underpad barrier layers." },
    { question: "What is SMS nonwoven?", answer: "SMS is an in-line composite of spunbond + meltblown + spunbond: the spunbond layers provide strength and hand feel, and the meltblown layer provides barrier and filtration. Our SMS range is 20–60 gsm and SSMMS is 25–70 gsm, used for surgical gowns, protective clothing, masks and isolation gowns." },
    { question: "How should I choose the gram weight of spunbond nonwoven?", answer: "Choose by application: diaper/sanitary topsheet spunbond is typically light (about 10–25 gsm), mask outer layers 25–30 gsm, surgical gown SMS 35–60 gsm, agricultural cover 15–30 gsm, and shopping-bag material 60–120 gsm. Higher gram weight means thicker and stronger, but higher cost and stiffness with lower breathability. Send us your application and we will suggest a starting specification." },
    { question: "What widths are available?", answer: "Master roll widths are 1,600 mm, 2,400 mm and 3,200 mm. We slit to custom widths from 50 to 3,200 mm." },
    { question: "Can color be customized?", answer: "Yes. White and black are standard; blue and other colours are matched to Pantone references. Minimum order by colour: white and black from 1 ton, blue from 2 tons, other colours from 3 tons. Slight shade variation between batches is normal; for colour-critical products we recommend approving a swatch and keeping a sealed reference sample." },
    { question: "What functional treatments can you add?", answer: "Hydrophilic, hydrophobic, anti-static, anti-alcohol and flame-retardant treatments can all be added on request. Please specify the end use and any test standard so we can match the finish to your application." },
  ] },
  { title: "Quality & testing", items: [
    { question: "What are the tolerances for gram weight, width and length?", answer: "Standard control: gram weight ±5%, width ±1 cm (or ±1%), roll length ±0.5%, with no more than one splice per roll, clearly marked. If you need tighter or specific acceptance criteria, we can agree them in the contract and inspect accordingly." },
    { question: "How are splices handled?", answer: "As a rule no more than one splice per roll, made with hot-melt tape or ultrasonic welding, and marked with a red flag tape. Splice strength is slightly lower than the body, so for continuous production we suggest a splice detector on the machine. If splice-free rolls are required, we can produce longer single rolls at a slightly higher cost." },
    { question: "What core size do you use?", answer: "Standard is a 3-inch (76 mm) paper or plastic core; 6-inch (152 mm) cores and coreless rolls are also available. Paper cores are cheaper but deform when damp, while plastic cores are reusable and suit automatic unwinding equipment." },
    { question: "What is the shelf life and storage condition?", answer: "Keep unopened rolls dry at room temperature, away from sunlight, rain, moisture and heavy pressure. Normal shelf life is 24 months; for sterilized medical items follow the expiry printed on the packaging, usually 2–3 years. Use within one month after opening to avoid moisture pickup and contamination." },
    { question: "How to choose hydrophilic, water-repellent or oil-repellent?", answer: "Hydrophilic treatment gives fast absorption and wicking, suited to diaper topsheets and absorbent layers. Hydrophobic (water-repellent) treatment makes liquid bead on the surface, suited to backsheet outer layers, gowns and protective clothing. Anti-alcohol treatment adds resistance to alcohol-based fluids for medical use. These are opposite directions, so please specify the end use." },
    { question: "Do you provide test reports?", answer: "Routine items such as gram weight, width, strength and hydrostatic head can be checked against the approved sample. For formal test reports (for example ASTM, EN, microbiology or biocompatibility), third-party testing can be arranged; cost and lead time depend on the items." },
    { question: "Which management-system certificates do you hold?", answer: "Our group's laminated nonwoven production is ISO 9001:2015 certified (Certificate No. 40626Q00109R001, held by Shandong Pengxu Environmental Protection Materials Co., Ltd., valid to June 2029). ZIBO MINT HYGIENE PRODUCTS CO., LTD. is the English name of Zibo Pengxu Hygiene Products Co., Ltd.; both companies belong to the Pengxu group." },
  ] },
  { title: "Ordering & delivery", items: [
    { question: "Can you provide samples?", answer: "Yes. For standard gram weights and widths we provide 1–2 m samples free of charge, with freight collect or at your cost; the sample freight is refunded after you place an order. Custom colour, gram weight or printing requires a development sample, usually 5–10 working days, with a sampling fee that is credited against the bulk order." },
    { question: "What is your MOQ?", answer: "Minimum order depends on colour: white and black from 1 ton, blue from 2 tons, and other colours from 3 tons, per specification." },
    { question: "What is the lead time?", answer: "Stock items ship in 1–3 working days. Standard production takes 7–15 working days, and custom colour, printing or lamination takes 15–25 working days. We confirm the production schedule when the order is placed." },
    { question: "Which payment terms do you accept?", answer: "We accept T/T: 30% deposit, with the balance paid against a copy of the bill of lading or before shipment." },
    { question: "Which trade terms do you quote?", answer: "We quote FOB Qingdao. We quote on FOB terms only; if you need a landed-cost estimate, we can help you check current ocean freight for your destination port, but freight is not included in our quotation." },
    { question: "What is your production capacity?", answer: "Our annual capacity is 300,000 tons of spunbond nonwoven and 30,000 tons of PE-laminated nonwoven, with roll widths up to 3,200 mm." },
    { question: "How much fits in a 20ft or 40ft container?", answer: "Loading depends on roll diameter, width and packing, because nonwoven rolls are voluminous and light, so container volume is usually reached before the weight limit. Use our container loading planner at mint-gp.com/tools/container-loading-planner, or send your specification and we will estimate the load for 20ft, 40ft and 40HQ containers." },
  ] },
];

export const ZH_FAQ_GROUPS: FaqGroup[] = [
  { title: "产品与规格", items: [
    { question: "纺粘、淋膜、SMS 的规格范围是多少？", answer: "纺粘 10–200 gsm，定制幅宽 50–3200mm；PE 淋膜基布 15–60 gsm 加 PE 膜 10–30 gsm（普通膜或透气膜）；SMS 20–60 gsm，SSMMS 25–70 gsm。" },
    { question: "有哪些功能处理？", answer: "亲水、疏水、抗静电、抗酒精、阻燃均可按需添加。印刷、压花等深加工也可做。" },
    { question: "颜色可以定制吗？", answer: "白色、黑色为标准色，蓝色及其他颜色按 Pantone 配色。起订量按颜色：白/黑 1 吨、蓝 2 吨、其他颜色 3 吨。" },
  ] },
  { title: "质量与检测", items: [
    { question: "公差和接头标准是什么？", answer: "克重 ±5%、幅宽 ±1cm、卷长 ±0.5%，每卷接头不超过 1 个并标记。" },
    { question: "有哪些认证？", answer: "集团淋膜无纺布生产通过 ISO 9001:2015 认证（证书号 40626Q00109R001，山东鹏旭环保材料有限公司，有效期至 2029 年 6 月）。ZIBO MINT 为淄博鹏旭卫生用品有限公司的英文名，同属鹏旭集团。其他检测可配合第三方机构进行。" },
    { question: "储存和保质期？", answer: "未开封卷材室温干燥存放，避免日晒、受潮和重压，正常保质期 24 个月。" },
  ] },
  { title: "订购与交付", items: [
    { question: "起订量是多少？", answer: "白色和黑色 1 吨起订，蓝色 2 吨起订，其他颜色 3 吨起订，按规格计。" },
    { question: "交期多久？", answer: "现货 1–3 个工作日，标准生产 7–15 个工作日，定制颜色、印刷或淋膜 15–25 个工作日。" },
    { question: "样品怎么提供？", answer: "标准克重/幅宽 1–2 米样品免费，运费到付，下订单后样品运费返还；定制开发样 5–10 个工作日，样品费可抵大货货款。" },
    { question: "付款和贸易条款？", answer: "T/T 30% 订金，尾款提单副本支付。报价为 FOB Qingdao，运费不含在报价内，可协助核算海运费。" },
    { question: "产能多少？", answer: "纺粘年产 30 万吨，PE 淋膜年产 3 万吨，幅宽最高 3200mm。" },
    { question: "一个柜能装多少？", answer: "取决于卷径、幅宽和包装，可用本站装柜测算工具估算，或把规格发给我们核算 20 尺、40 尺和 40HQ 的装载量。" },
  ] },
];
