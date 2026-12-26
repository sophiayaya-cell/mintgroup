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
      zh: '通常为一个 20 尺集装箱起订，首次试样订单数量可协商。具体视产品规格而定。',
      en: 'Typically one 20ft container as the minimum; the first trial order quantity is negotiable depending on the product specification.',
      vi: 'Thông thường tối thiểu là một container 20 feet; số lượng cho đơn hàng mẫu thử đầu tiên có thể thương lượng. Cụ thể tùy thuộc vào quy cách sản phẩm.',
      pt: 'Normalmente o mínimo é um contêiner de 20 pés; a quantidade do primeiro pedido de teste pode ser negociada conforme a especificação do produto.',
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
      zh: '请告知目标市场和产品用途，我们会在报价前确认当前有效的质量管理文件、检测报告及适用认证。',
      en: 'Tell us the destination market and intended application. We will confirm the currently valid quality-management documents, test reports and applicable certifications before quotation.',
      vi: 'Vui lòng cho biết thị trường đích và mục đích sử dụng. Chúng tôi sẽ xác nhận tài liệu quản lý chất lượng, báo cáo kiểm nghiệm và chứng nhận áp dụng trước khi báo giá.',
      pt: 'Informe o mercado de destino e a aplicação. Confirmaremos os documentos válidos de gestão da qualidade, laudos de ensaio e certificações aplicáveis antes da cotação.',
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
      zh: '通常在订单确认并收到定金后 15–30 天内发货，具体视订单量与定制要求而定。',
      en: 'Usually 15–30 days after order confirmation and deposit, depending on order volume and customization.',
      vi: 'Thường là 15–30 ngày sau khi xác nhận đơn hàng và nhận tiền cọc, tùy thuộc vào số lượng và yêu cầu tùy chỉnh.',
      pt: 'Normalmente 15–30 dias após a confirmação do pedido e o depósito, dependendo do volume e da personalização.',
    },
  },
];

// 英文产品页专属 FAQ（按 slug）。其他语种继续使用上方 PRODUCT_FAQ 通用问答。
// 页面可见问答与 FAQPage JSON-LD 共用同一份数据，保证一致。
const EN_MOQ = {
  question: 'What is your minimum order quantity (MOQ)?',
  answer:
    'Typically one 20ft container as the minimum; the first trial order quantity is negotiable depending on the product specification.',
};
const EN_LEAD_TIME = {
  question: 'What is the typical lead time?',
  answer:
    'Usually 15–30 days after order confirmation and deposit, depending on order volume and customization.',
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
        'Yes. Sample rolls are available for converter trials before a production order. Share the GSM, width, color and treatment you plan to run.',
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
        "Our group's laminated nonwoven production is certified to ISO 9001:2015 (Certificate No. 40626Q00109R001, valid to June 2029). The certification scope covers laminated nonwoven production.",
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
