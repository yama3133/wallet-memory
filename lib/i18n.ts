export type Locale = "ja" | "en" | "zh" | "ko" | "fr" | "de" | "es" | "pt" | "ar";

export const LOCALES: { code: Locale; label: string; dir: "ltr" | "rtl" }[] = [
  { code: "ja", label: "日本語", dir: "ltr" },
  { code: "en", label: "English", dir: "ltr" },
  { code: "zh", label: "中文", dir: "ltr" },
  { code: "ko", label: "한국어", dir: "ltr" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "de", label: "Deutsch", dir: "ltr" },
  { code: "es", label: "Español", dir: "ltr" },
  { code: "pt", label: "Português", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
];

export const DEFAULT_LOCALE: Locale = "en";

export interface Dict {
  appTitle: string;
  appSubtitle: string;
  dropStatusHeading: string;
  pendingApprovalsHeading: string;
  recentDecisionsHeading: string;
  dropFallback: string;
  inStock: string;
  purchaseNote: string;
  humanApprovalRequired: string;
  expiresIn: (s: number) => string;
  agentReasoning: string;
  approve: string;
  approving: string;
  reject: string;
  rejecting: string;
  loading: string;
  noApprovals: string;
  memoryHeading: string;
  decisionsTableLabel: string;
  noDecisions: string;
  embeddedTag: string;
  embeddedTooltip: string;
  language: string;
  outcome: Record<string, string>;
}

export const DICTIONARIES: Record<Locale, Dict> = {
  ja: {
    appTitle: "wallet-memory",
    appSubtitle: "財布を持つ購入エージェント。判断はCockroachDBに記憶される。",
    dropStatusHeading: "ドロップ在庫",
    pendingApprovalsHeading: "承認待ち",
    recentDecisionsHeading: "直近の判断",
    dropFallback: "限定ドロップ",
    inStock: "在庫あり",
    purchaseNote: "購入はこのページからではなく、人間が承認した後にエージェントだけが行います。",
    humanApprovalRequired: "人間の承認が必要",
    expiresIn: (s) => `残り${s}秒`,
    agentReasoning: "エージェントの理由",
    approve: "承認",
    approving: "承認中…",
    reject: "拒否",
    rejecting: "拒否中…",
    loading: "読み込み中…",
    noApprovals: "承認待ちはありません。エージェントに在庫確認を頼むとここに表示されます。",
    memoryHeading: "エージェントの記憶(CockroachDB)",
    decisionsTableLabel: "decisionsテーブル",
    noDecisions: "まだ記録された判断はありません。",
    embeddedTag: "埋め込み済み",
    embeddedTooltip: "ベクトル埋め込みがあり、想起の対象になります",
    language: "言語",
    outcome: {
      confirmed: "確定",
      sold_out: "売り切れ",
      rejected: "拒否",
      expired: "期限切れ",
      error: "エラー",
    },
  },
  en: {
    appTitle: "wallet-memory",
    appSubtitle: "A wallet-holding purchase agent that remembers its decisions in CockroachDB.",
    dropStatusHeading: "Drop status",
    pendingApprovalsHeading: "Pending approvals",
    recentDecisionsHeading: "Recent decisions",
    dropFallback: "Limited drop",
    inStock: "in stock",
    purchaseNote:
      "Purchases are made only by the agent, after a human approves each one — not from this page.",
    humanApprovalRequired: "Human approval required",
    expiresIn: (s) => `expires in ${s}s`,
    agentReasoning: "Agent's reasoning",
    approve: "Approve",
    approving: "Approving…",
    reject: "Reject",
    rejecting: "Rejecting…",
    loading: "Loading…",
    noApprovals: "No pending approvals. Ask the agent to check the drop and it will show up here.",
    memoryHeading: "Agentic memory (CockroachDB)",
    decisionsTableLabel: "decisions table",
    noDecisions: "No decisions recorded yet.",
    embeddedTag: "embedded",
    embeddedTooltip: "Has a vector embedding, recallable",
    language: "Language",
    outcome: {
      confirmed: "confirmed",
      sold_out: "sold out",
      rejected: "rejected",
      expired: "expired",
      error: "error",
    },
  },
  zh: {
    appTitle: "wallet-memory",
    appSubtitle: "持有钱包的采购代理，判断记录在 CockroachDB 中。",
    dropStatusHeading: "库存状态",
    pendingApprovalsHeading: "待审批",
    recentDecisionsHeading: "最近的判断",
    dropFallback: "限量发售",
    inStock: "件库存",
    purchaseNote: "购买只能由代理在人工批准后执行——不能从此页面直接购买。",
    humanApprovalRequired: "需要人工批准",
    expiresIn: (s) => `剩余 ${s} 秒`,
    agentReasoning: "代理的理由",
    approve: "批准",
    approving: "批准中…",
    reject: "拒绝",
    rejecting: "拒绝中…",
    loading: "加载中…",
    noApprovals: "当前没有待审批项。请代理查看库存后会显示在这里。",
    memoryHeading: "代理记忆 (CockroachDB)",
    decisionsTableLabel: "decisions 表",
    noDecisions: "尚未记录任何判断。",
    embeddedTag: "已嵌入",
    embeddedTooltip: "拥有向量嵌入，可被检索",
    language: "语言",
    outcome: {
      confirmed: "已确认",
      sold_out: "已售罄",
      rejected: "已拒绝",
      expired: "已过期",
      error: "错误",
    },
  },
  ko: {
    appTitle: "wallet-memory",
    appSubtitle: "지갑을 가진 구매 에이전트. 판단은 CockroachDB에 기록됩니다.",
    dropStatusHeading: "드롭 재고",
    pendingApprovalsHeading: "승인 대기",
    recentDecisionsHeading: "최근 판단",
    dropFallback: "한정 드롭",
    inStock: "재고",
    purchaseNote: "구매는 이 페이지가 아니라, 사람이 승인한 후 에이전트만 수행합니다.",
    humanApprovalRequired: "사람의 승인 필요",
    expiresIn: (s) => `${s}초 남음`,
    agentReasoning: "에이전트의 이유",
    approve: "승인",
    approving: "승인 중…",
    reject: "거부",
    rejecting: "거부 중…",
    loading: "불러오는 중…",
    noApprovals: "현재 승인 대기 중인 항목이 없습니다. 에이전트에게 재고 확인을 요청하면 여기에 표시됩니다.",
    memoryHeading: "에이전트 기억 (CockroachDB)",
    decisionsTableLabel: "decisions 테이블",
    noDecisions: "아직 기록된 판단이 없습니다.",
    embeddedTag: "임베딩됨",
    embeddedTooltip: "벡터 임베딩이 있어 회상 대상이 됩니다",
    language: "언어",
    outcome: {
      confirmed: "확정",
      sold_out: "품절",
      rejected: "거부됨",
      expired: "만료됨",
      error: "오류",
    },
  },
  fr: {
    appTitle: "wallet-memory",
    appSubtitle:
      "Un agent d'achat détenteur d'un portefeuille qui mémorise ses décisions dans CockroachDB.",
    dropStatusHeading: "État du stock",
    pendingApprovalsHeading: "Approbations en attente",
    recentDecisionsHeading: "Décisions récentes",
    dropFallback: "Drop limité",
    inStock: "en stock",
    purchaseNote:
      "Les achats ne sont effectués que par l'agent, après approbation humaine — jamais depuis cette page.",
    humanApprovalRequired: "Approbation humaine requise",
    expiresIn: (s) => `expire dans ${s}s`,
    agentReasoning: "Raisonnement de l'agent",
    approve: "Approuver",
    approving: "Approbation…",
    reject: "Refuser",
    rejecting: "Refus…",
    loading: "Chargement…",
    noApprovals:
      "Aucune approbation en attente. Demandez à l'agent de vérifier le stock et elle apparaîtra ici.",
    memoryHeading: "Mémoire de l'agent (CockroachDB)",
    decisionsTableLabel: "table decisions",
    noDecisions: "Aucune décision enregistrée pour le moment.",
    embeddedTag: "vectorisé",
    embeddedTooltip: "Possède un embedding vectoriel, peut être rappelé",
    language: "Langue",
    outcome: {
      confirmed: "confirmé",
      sold_out: "épuisé",
      rejected: "refusé",
      expired: "expiré",
      error: "erreur",
    },
  },
  de: {
    appTitle: "wallet-memory",
    appSubtitle:
      "Ein Kaufagent mit eigener Wallet, der seine Entscheidungen in CockroachDB speichert.",
    dropStatusHeading: "Bestandsstatus",
    pendingApprovalsHeading: "Ausstehende Freigaben",
    recentDecisionsHeading: "Letzte Entscheidungen",
    dropFallback: "Limitierter Drop",
    inStock: "auf Lager",
    purchaseNote:
      "Käufe werden ausschließlich vom Agenten getätigt, nachdem ein Mensch zugestimmt hat — nicht über diese Seite.",
    humanApprovalRequired: "Menschliche Freigabe erforderlich",
    expiresIn: (s) => `läuft in ${s}s ab`,
    agentReasoning: "Begründung des Agenten",
    approve: "Freigeben",
    approving: "Wird freigegeben…",
    reject: "Ablehnen",
    rejecting: "Wird abgelehnt…",
    loading: "Wird geladen…",
    noApprovals:
      "Keine ausstehenden Freigaben. Bitten Sie den Agenten, den Bestand zu prüfen — sie erscheint dann hier.",
    memoryHeading: "Agenten-Gedächtnis (CockroachDB)",
    decisionsTableLabel: "decisions-Tabelle",
    noDecisions: "Noch keine Entscheidungen aufgezeichnet.",
    embeddedTag: "eingebettet",
    embeddedTooltip: "Hat ein Vektor-Embedding und kann abgerufen werden",
    language: "Sprache",
    outcome: {
      confirmed: "bestätigt",
      sold_out: "ausverkauft",
      rejected: "abgelehnt",
      expired: "abgelaufen",
      error: "Fehler",
    },
  },
  es: {
    appTitle: "wallet-memory",
    appSubtitle: "Un agente de compra con billetera propia que recuerda sus decisiones en CockroachDB.",
    dropStatusHeading: "Estado del stock",
    pendingApprovalsHeading: "Aprobaciones pendientes",
    recentDecisionsHeading: "Decisiones recientes",
    dropFallback: "Lanzamiento limitado",
    inStock: "en stock",
    purchaseNote:
      "Las compras las realiza únicamente el agente, tras la aprobación humana — nunca desde esta página.",
    humanApprovalRequired: "Se requiere aprobación humana",
    expiresIn: (s) => `expira en ${s}s`,
    agentReasoning: "Razonamiento del agente",
    approve: "Aprobar",
    approving: "Aprobando…",
    reject: "Rechazar",
    rejecting: "Rechazando…",
    loading: "Cargando…",
    noApprovals:
      "No hay aprobaciones pendientes. Pide al agente que revise el stock y aparecerá aquí.",
    memoryHeading: "Memoria del agente (CockroachDB)",
    decisionsTableLabel: "tabla decisions",
    noDecisions: "Aún no se han registrado decisiones.",
    embeddedTag: "vectorizado",
    embeddedTooltip: "Tiene un embedding vectorial y puede recordarse",
    language: "Idioma",
    outcome: {
      confirmed: "confirmado",
      sold_out: "agotado",
      rejected: "rechazado",
      expired: "expirado",
      error: "error",
    },
  },
  pt: {
    appTitle: "wallet-memory",
    appSubtitle: "Um agente de compras com carteira própria que memoriza suas decisões no CockroachDB.",
    dropStatusHeading: "Status do estoque",
    pendingApprovalsHeading: "Aprovações pendentes",
    recentDecisionsHeading: "Decisões recentes",
    dropFallback: "Lançamento limitado",
    inStock: "em estoque",
    purchaseNote:
      "As compras são feitas apenas pelo agente, após a aprovação humana — nunca por esta página.",
    humanApprovalRequired: "Aprovação humana necessária",
    expiresIn: (s) => `expira em ${s}s`,
    agentReasoning: "Raciocínio do agente",
    approve: "Aprovar",
    approving: "Aprovando…",
    reject: "Rejeitar",
    rejecting: "Rejeitando…",
    loading: "Carregando…",
    noApprovals:
      "Nenhuma aprovação pendente. Peça ao agente para verificar o estoque e ela aparecerá aqui.",
    memoryHeading: "Memória do agente (CockroachDB)",
    decisionsTableLabel: "tabela decisions",
    noDecisions: "Nenhuma decisão registrada ainda.",
    embeddedTag: "vetorizado",
    embeddedTooltip: "Possui um embedding vetorial e pode ser relembrado",
    language: "Idioma",
    outcome: {
      confirmed: "confirmado",
      sold_out: "esgotado",
      rejected: "rejeitado",
      expired: "expirado",
      error: "erro",
    },
  },
  ar: {
    appTitle: "wallet-memory",
    appSubtitle: "وكيل شراء يملك محفظة خاصة ويحفظ قراراته في CockroachDB.",
    dropStatusHeading: "حالة المخزون",
    pendingApprovalsHeading: "موافقات قيد الانتظار",
    recentDecisionsHeading: "القرارات الأخيرة",
    dropFallback: "إصدار محدود",
    inStock: "متوفر",
    purchaseNote: "تتم عمليات الشراء فقط بواسطة الوكيل، بعد موافقة إنسان — وليس من هذه الصفحة.",
    humanApprovalRequired: "تلزم موافقة بشرية",
    expiresIn: (s) => `تنتهي خلال ${s} ثانية`,
    agentReasoning: "تفسير الوكيل",
    approve: "موافقة",
    approving: "جارٍ الموافقة…",
    reject: "رفض",
    rejecting: "جارٍ الرفض…",
    loading: "جارٍ التحميل…",
    noApprovals: "لا توجد موافقات قيد الانتظار. اطلب من الوكيل التحقق من المخزون وستظهر هنا.",
    memoryHeading: "ذاكرة الوكيل (CockroachDB)",
    decisionsTableLabel: "جدول decisions",
    noDecisions: "لم يتم تسجيل أي قرارات بعد.",
    embeddedTag: "مضمَّن",
    embeddedTooltip: "يحتوي على تضمين متجهي (embedding) ويمكن استرجاعه",
    language: "اللغة",
    outcome: {
      confirmed: "مؤكد",
      sold_out: "نفدت الكمية",
      rejected: "مرفوض",
      expired: "منتهي الصلاحية",
      error: "خطأ",
    },
  },
};

export function getDir(locale: Locale): "ltr" | "rtl" {
  return LOCALES.find((l) => l.code === locale)?.dir ?? "ltr";
}
