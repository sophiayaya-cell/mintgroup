// 产品页 FAQ 数据。缺少对应语种时由 pick() 回退英文，
// 页面必须渲染相同的可见问答，结构化数据才会符合搜索引擎规则。
type LText = { zh: string; en: string; vi: string; pt: string };

export const PRODUCT_FAQ: { q: LText; a: LText }[] = [
  {
    q: {
      zh: '你们的最小起订量（MOQ）是多少？',
      en: 'What is your minimum order quantity (MOQ)?',
      vi: 'Số lượng đặt hàng tối thiểu (MOQ) của bạn là bao nhiêu?',
      pt: 'Qual é a quantidade mínima de pedido (MOQ)?',
    },
    a: {
      zh: '起订量按颜色：白色和黑色 1 吨起订，蓝色 2 吨起订，其他颜色 3 吨起订。',
      en: 'Minimum order depends on colour: white and black from 1 ton, blue from 2 tons, and other colours from 3 tons, per specification.',
      vi: 'Số lượng tối thiểu theo màu: trắng và đen từ 1 tấn, xanh dương từ 2 tấn, các màu khác từ 3 tấn, theo từng quy cách.',
      pt: 'O pedido mínimo depende da cor: branco e preto a partir de 1 tonelada, azul a partir de 2 toneladas e outras cores a partir de 3 toneladas, por especificação.',
    },
  },
  {
    q: {
      zh: '你们支持 OEM / ODM 定制吗？',
      en: 'Do you support OEM / ODM customization?',
      vi: 'Bạn có hỗ trợ tùy chỉnh OEM / ODM không?',
      pt: 'Vocês oferecem personalização OEM / ODM?',
    },
    a: {
      zh: '支持。我们提供 OEM / ODM 服务，可按需定制尺寸、材质、包装并支持自有品牌贴牌。',
      en: 'Yes. We provide OEM / ODM services with customized sizes, materials, packaging and private labeling.',
      vi: 'Có. Chúng tôi cung cấp dịch vụ OEM / ODM, tùy chỉnh kích thước, chất liệu, bao bì và hỗ trợ dán nhãn riêng theo yêu cầu.',
      pt: 'Sim. Oferecemos serviços OEM / ODM com tamanhos, materiais, embalagens personalizados e private labeling.',
    },
  },
  {
    q: {
      zh: '产品有哪些认证？',
      en: 'What certifications do your products have?',
      vi: 'Các sản phẩm của bạn có những chứng nhận nào?',
      pt: 'Quais certificações seus produtos possuem?',
    },
    a: {
      zh: '集团淋膜无纺布生产通过 ISO 9001:2015 认证（证书号 40626Q00109R001，山东鹏旭环保材料有限公司，有效期至 2029 年 6 月）。其他检测可配合第三方机构进行。',
      en: 'The Pengxu group laminated nonwoven production is ISO 9001:2015 certified (Certificate No. 40626Q00109R001, Shandong Pengxu Environmental Protection Materials Co., Ltd., valid to June 2029). Other testing can be arranged through third-party laboratories.',
      vi: 'Sản xuất vải không dệt cán màng của tập đoàn đạt ISO 9001:2015 (chứng chỉ số 40626Q00109R001, hiệu lực đến tháng 6/2029). Các kiểm nghiệm khác có thể thực hiện qua phòng lab bên thứ ba.',
      pt: 'A produção de não tecido laminado do nosso grupo é certificada ISO 9001:2015 (certificado nº 40626Q00109R001, válido até junho de 2029). Outros ensaios podem ser realizados por laboratórios terceiros.',
    },
  },
  {
    q: {
      zh: '典型交期是多久？',
      en: 'What is the typical lead time?',
      vi: 'Thời gian giao hàng điển hình là bao lâu?',
      pt: 'Qual é o prazo de entrega típico?',
    },
    a: {
      zh: '现货 1–3 个工作日发货，标准生产 7–15 个工作日，定制颜色、印刷或淋膜 15–25 个工作日。',
      en: 'Stock items ship in 1–3 working days; standard production takes 7–15 working days, and custom colour, printing or lamination takes 15–25 working days.',
      vi: 'Hàng có sẵn giao trong 1–3 ngày làm việc; sản xuất tiêu chuẩn 7–15 ngày làm việc, màu/ in/ cán màng tùy chỉnh 15–25 ngày làm việc.',
      pt: 'Itens em estoque são enviados em 1–3 dias úteis; a produção padrão leva 7–15 dias úteis e cor, impressão ou laminação personalizadas levam 15–25 dias úteis.',
    },
  },
];

// 英文产品页专属 FAQ（按 slug）。其他语种继续使用上方 PRODUCT_FAQ 通用问答。
// 页面可见问答与 FAQPage JSON-LD 共用同一份数据，保证一致。
const EN_MOQ = {
  question: 'What is your minimum order quantity (MOQ)?',
  answer:
    'Minimum order depends on colour: white and black from 1 ton, blue from 2 tons, and other colours from 3 tons, per specification.',
};
const EN_LEAD_TIME = {
  question: 'What is the typical lead time?',
  answer:
    'Stock items ship in 1–3 working days; standard production takes 7–15 working days, and custom colour, printing or lamination takes 15–25 working days.',
};

export const EN_PRODUCT_FAQ: Record<string, { question: string; answer: string }[]> = {
  'spunbond-non-woven-fabric': [
    EN_MOQ,
    {
      question: 'What GSM and slit widths can you supply?',
      answer:
        'Spunbond rolls are available from 10 to 200 GSM, in slit/custom widths from 50 to 3,200 mm. Send your target GSM and width and we will match the roll format to your converting line.',
    },
    {
      question: 'Which functional treatments are available?',
      answer:
        'Hydrophilic, hydrophobic (water-repellent), anti-static, anti-alcohol and flame-retardant treatments can be added on request. Tell us the end use — for example a diaper topsheet or a sanitary napkin backsheet — so the finish matches the application.',
    },
    {
      question: 'Can we get sample rolls for converter trials?',
      answer:
        'Yes. Standard GSM/width samples of 1–2 m are free, with freight collect; the sample freight is refunded after you place an order. Share the GSM, width, colour and treatment you plan to run.',
    },
    EN_LEAD_TIME,
  ],
  'laminated-nonwoven-fabric': [
    EN_MOQ,
    {
      question: 'What construction ranges do you offer?',
      answer:
        'PE-laminated nonwoven is built on a 15–60 GSM base fabric with a 10–30 GSM PE film. Microporous breathable film is available where vapor transmission is required.',
    },
    {
      question: 'Is it suitable for hygiene backsheets and underpads?',
      answer:
        'Yes. Laminated nonwoven is used as the waterproof backsheet layer in diapers and sanitary napkins and as the barrier layer in medical care pads and underpads.',
    },
    {
      question: 'What certification covers your laminated production?',
      answer:
        "The Pengxu group laminated nonwoven production is certified to ISO 9001:2015 (Certificate No. 40626Q00109R001, valid to June 2029). The certification scope covers laminated nonwoven production.",
    },
    EN_LEAD_TIME,
  ],
  'sms-nonwoven-fabric': [
    EN_MOQ,
    {
      question: 'What is SMS nonwoven used for?',
      answer:
        'SMS combines spunbond outer layers with a meltblown barrier layer and is used for medical and protective products such as surgical gowns, isolation apparel, drapes and procedure packs.',
    },
    {
      question: 'What GSM and widths are available?',
      answer:
        'SMS rolls are supplied from 20 to 60 GSM (SSMMS 25 to 70 GSM), in slit/custom widths from 50 to 3,200 mm according to converter requirements.',
    },
    {
      question: 'How is barrier performance confirmed?',
      answer:
        'Tell us the destination market and the required barrier level. Performance is confirmed against the approved sample and the test method required by that market before production.',
    },
    EN_LEAD_TIME,
  ],
};
