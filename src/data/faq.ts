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
