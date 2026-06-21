/* ============================================================
   MODUS CREATIVE — Sistema Operacional
   script.js — Lógica principal do sistema
   MVP v1.0 — Dados simulados em localStorage
   Preparado para futura migração a React + backend
   ============================================================ */

'use strict';


/* ============================================================
   CAMADA DE CONFIGURAÇÃO / BACKEND READY
   ------------------------------------------------------------
   Hoje o sistema usa localStorage para funcionar sozinho.
   Quando o backend estiver pronto, troque APP_CONFIG.useBackend
   para true e substitua os métodos de persistência centralizados.
   ============================================================ */
const APP_CONFIG = {
  useBackend: true,
  apiBaseUrl: window.location.protocol === 'file:' ? 'http://localhost:3000/api' : `${window.location.origin}/api`,
  tokenKey: 'mc_auth_token'
};

const STORAGE_KEYS = {
  state: 'mc_state',
  user: 'mc_user',
  dashboardLayout: 'mc_dash_layout',
  salesPeriod: 'mc_sales_period',
  salesStart: 'mc_sales_start',
  salesEnd: 'mc_sales_end'
};

const API_ENDPOINTS = {
  auth: '/auth/login',
  me: '/auth/me',
  settings: '/settings',
  revenues: '/revenues',
  products: '/products',
  clients: '/clients',
  traffic: '/traffic',
  creatives: '/creatives',
  websites: '/websites',
  employees: '/users',
  goals: '/goals',
  comments: '/comments',
  refunds: '/refunds',
  timeClock: '/time-clock',
  tasks: '/tasks',
  activityLogs: '/activity-logs'
};

const LocalStore = {
  get(key, fallback = '') {
    try {
      const value = localStorage.getItem(key);
      return value ?? fallback;
    } catch (error) {
      console.warn('Falha ao ler localStorage:', key, error);
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn('Falha ao salvar localStorage:', key, error);
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('Falha ao remover localStorage:', key, error);
    }
  },

  getJson(key, fallback = null) {
    const value = this.get(key, '');
    if (!value) return fallback;

    try {
      return JSON.parse(value);
    } catch (error) {
      console.warn('JSON inválido no localStorage:', key, error);
      return fallback;
    }
  },

  setJson(key, value) {
    this.set(key, JSON.stringify(value));
  }
};

const SessionStore = {
  getJson(key, fallback = null) {
    try {
      const value = sessionStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn('Falha ao ler sessionStorage:', key, error);
      return fallback;
    }
  },

  setJson(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn('Falha ao salvar sessionStorage:', key, error);
    }
  },

  remove(key) {
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.warn('Falha ao remover sessionStorage:', key, error);
    }
  }
};

async function apiRequest(endpoint, options = {}) {
  const token = LocalStore.get(APP_CONFIG.tokenKey, '');

  const response = await fetch(`${APP_CONFIG.apiBaseUrl}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    const raw = await response.text().catch(() => '');
    let message = raw || `Erro HTTP ${response.status}`;
    try {
      const parsed = JSON.parse(raw);
      message = parsed.message || parsed.error || message;
    } catch (_) {}
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  if (response.status === 204) return null;
  return response.json();
}

async function syncStateWithBackend() {
  if (!APP_CONFIG.useBackend) return;

  const [products, creatives, websites, tasks, employees] = await Promise.all([
    apiRequest(API_ENDPOINTS.products).catch(() => null),
    apiRequest(API_ENDPOINTS.creatives).catch(() => null),
    apiRequest(API_ENDPOINTS.websites).catch(() => null),
    apiRequest(API_ENDPOINTS.tasks).catch(() => null),
    apiRequest(API_ENDPOINTS.employees).catch(() => null)
  ]);

  if (Array.isArray(products)) state.products = products.map(mapApiProduct);
  if (Array.isArray(creatives)) state.creatives = creatives.map(mapApiCreative);
  if (Array.isArray(websites)) state.websites = websites.map(mapApiWebsite);
  if (Array.isArray(tasks)) state.tasks = tasks.map(mapApiTask);
  if (Array.isArray(employees)) state.employees = employees.map(mapApiEmployee);
}

function mapApiProduct(product) {
  return {
    id: stableNumericId(product.id),
    name: product.name,
    niche: product.niche || 'Operação',
    price: 10,
    status: mapWorkStatus(product.status),
    salesPage: product.salesPage || '',
    checkout: product.checkout || '',
    delivery: product.driveUrl || '',
    responsible: product.responsible?.fullName || 'Ruan Miguel Moraes',
    obs: product.notionUrl ? `Notion: ${product.notionUrl}` : ''
  };
}

function mapApiCreative(item) {
  return {
    id: stableNumericId(item.id),
    product: item.product?.name || item.title || 'Produto',
    type: mapCreativeType(item.type),
    format: item.type === 'VIDEO' ? '9:16 Vertical' : '1080x1350',
    quantity: 1,
    link: item.driveUrl || '',
    responsible: item.responsible?.fullName || '',
    status: mapWorkStatus(item.status, 'creative'),
    obs: item.title || '',
    date: item.createdAt ? item.createdAt.slice(0, 10) : ''
  };
}

function mapApiWebsite(item) {
  return {
    id: stableNumericId(item.id),
    product: item.product?.name || item.title || 'Produto',
    pagina: item.url || '',
    checkout: item.checkoutUrl || '',
    entrega: item.deliveryUrl || '',
    statusSite: mapSiteStatus(item.status),
    statusCheckout: 'Funcionando',
    statusEntrega: 'Funcionando',
    problema: '',
    updated: item.updatedAt ? item.updatedAt.slice(0, 10) : getDateBR()
  };
}

function mapApiTask(item) {
  return {
    id: stableNumericId(item.id),
    title: item.title,
    responsible: item.responsible?.fullName || '',
    area: item.product?.name ? 'Produto' : 'Geral',
    dueDate: item.dueDate || '',
    priority: 'Média',
    status: mapWorkStatus(item.status, 'task'),
    product: item.product?.name || '',
    description: item.description || ''
  };
}

function mapApiEmployee(item) {
  return {
    id: stableNumericId(item.id),
    name: item.fullName,
    role: item.role?.name || 'Sócio',
    email: item.email,
    password: '***',
    permission: roleLabel(item.role?.slug),
    status: item.status === 'ACTIVE' ? 'Ativo' : 'Inativo'
  };
}

function stableNumericId(value) {
  const text = String(value || '');
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash) + text.charCodeAt(i);
  return Math.abs(hash);
}

function mapCreativeType(type) {
  return ({ IMAGE: 'Imagem', VIDEO: 'Vídeo', MOCKUP: 'Mockup', BANNER: 'Banner', VSL: 'Vídeo' }[type]) || type || 'Imagem';
}

function mapWorkStatus(status, scope = '') {
  const map = {
    TODO: scope === 'creative' ? 'Pendente' : 'Pendente',
    IN_PROGRESS: scope === 'task' ? 'Em andamento' : 'Em teste',
    REVIEW: scope === 'task' ? 'Em revisão' : 'Em revisão',
    DONE: scope === 'creative' ? 'Aprovado' : 'Concluído'
  };
  return map[status] || status || 'Pendente';
}

function mapSiteStatus(status) {
  return status === 'DONE' || status === 'REVIEW' || status === 'IN_PROGRESS' ? 'Funcionando' : 'Precisa ajustar';
}

function roleLabel(slug) {
  return ({
    owner: 'Líder Superior',
    sites_image: 'Sites e Imagem',
    video_creatives: 'Criativos de Vídeo'
  }[slug]) || 'Visualizador';
}

function initialsFromName(name = '') {
  return name.split(' ').filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'MC';
}

function normalizeUser(apiUser) {
  return {
    id: apiUser.id,
    nome: apiUser.fullName,
    email: apiUser.email,
    initials: initialsFromName(apiUser.fullName),
    role: apiUser.role?.slug || 'viewer',
    label: apiUser.role?.name || 'Usuário',
    permissions: apiUser.permissions || []
  };
}

function hasPermission(module, action = 'canView') {
  if (!currentUser) return false;
  if (currentUser.role === 'owner') return true;
  const permission = (currentUser.permissions || []).find(item => item.module === module);
  return Boolean(permission?.[action]);
}

const PAGE_PERMISSION_MODULE = {
  dashboard: 'dashboard',
  faturamento: 'finance',
  financeiro: 'finance',
  reembolsos: 'refunds',
  produtos: 'products',
  clientes: 'clients',
  trafego: 'traffic',
  criativos: 'creatives',
  sites: 'websites',
  ponto: 'time_clock',
  tarefas: 'tasks',
  funcionarios: 'users',
  metas: 'goals',
  comentarios: 'comments',
  configuracoes: 'settings',
  historico: 'activity_logs'
};

function canViewPage(page) {
  return hasPermission(PAGE_PERMISSION_MODULE[page] || page, 'canView');
}

function applyPermissionsToMenu() {
  document.querySelectorAll('.nav-item[data-page]').forEach(item => {
    const page = item.dataset.page;
    item.classList.toggle('hidden', !canViewPage(page));
  });

  document.querySelectorAll('.nav-section-label').forEach(label => {
    let cursor = label.nextElementSibling;
    let hasVisibleItem = false;
    while (cursor && !cursor.classList.contains('nav-section-label')) {
      if (cursor.classList?.contains('nav-item') && !cursor.classList.contains('hidden') && !cursor.classList.contains('nav-logout')) {
        hasVisibleItem = true;
        break;
      }
      cursor = cursor.nextElementSibling;
    }
    label.classList.toggle('hidden', !hasVisibleItem);
  });
}

function updateUserChrome() {
  const nameEls = document.querySelectorAll('.sidebar-user-name');
  const roleEls = document.querySelectorAll('.sidebar-user-role');
  const avatarEls = document.querySelectorAll('.sidebar-avatar');

  nameEls.forEach(el => { el.textContent = currentUser?.nome || 'Modus Creative'; });
  roleEls.forEach(el => { el.textContent = currentUser?.label || 'Usuário'; });
  avatarEls.forEach(el => { el.textContent = currentUser?.initials || 'MC'; });
}


/* ---- FALLBACK LOCAL PARA DESENVOLVIMENTO SEM API ---- */
const AUTH = {
  email: 'admin@moduscreative.com',
  senha: 'admin123',
  perfis: {
    'admin@moduscreative.com': { nome: 'Lucas Modus', initials: 'LM', role: 'lider', label: 'Líder Superior' }
  }
};

/* ---- DADOS MOCKADOS INICIAIS ---- */
const MOCK = {
  settings: {
    companyName: 'Modus Creative',
    taxPercent: 3,
    accountingCost: 350,
    monthlyGoal: 50000,
    checkoutFee: 2,
    gatewayFee: 1.5,
    reservePercent: 10,
    reinvestPercent: 20
  },
  revenues: [
    { id: 1, date: '2026-06-01', product: '150 Receitas de Tapioca Gourmet', grossRevenue: 3240, unitsSold: 324, trafficCost: 780, extraFees: 95, notes: 'Bom desempenho no criativo principal' },
    { id: 2, date: '2026-06-02', product: 'Dieta dos 21 Dias', grossRevenue: 2160, unitsSold: 216, trafficCost: 520, extraFees: 65, notes: 'ROAS excelente — campanha nova' },
    { id: 3, date: '2026-06-03', product: '150 Receitas de Tapioca Gourmet', grossRevenue: 1820, unitsSold: 182, trafficCost: 460, extraFees: 55, notes: '' },
    { id: 4, date: '2026-06-04', product: 'Fitness em Casa 30 Dias', grossRevenue: 4500, unitsSold: 300, trafficCost: 1200, extraFees: 135, notes: 'Lançamento — resultado acima do esperado' },
    { id: 5, date: '2026-06-05', product: 'Dieta dos 21 Dias', grossRevenue: 1950, unitsSold: 195, trafficCost: 480, extraFees: 58, notes: '' },
    { id: 6, date: '2026-06-06', product: 'Culinária Fitness Pro', grossRevenue: 2700, unitsSold: 180, trafficCost: 640, extraFees: 81, notes: 'Criativo de vídeo vencedor' },
    { id: 7, date: '2026-06-07', product: '150 Receitas de Tapioca Gourmet', grossRevenue: 2100, unitsSold: 210, trafficCost: 510, extraFees: 63, notes: '' },
    { id: 8, date: '2026-06-08', product: 'Fitness em Casa 30 Dias', grossRevenue: 3600, unitsSold: 240, trafficCost: 960, extraFees: 108, notes: 'Fim de semana forte' },
    { id: 9, date: '2026-06-09', product: 'Dieta dos 21 Dias', grossRevenue: 1680, unitsSold: 168, trafficCost: 395, extraFees: 50, notes: '' },
    { id: 10, date: '2026-06-10', product: 'Culinária Fitness Pro', grossRevenue: 3150, unitsSold: 210, trafficCost: 750, extraFees: 94, notes: '' },
    { id: 11, date: '2026-06-11', product: '150 Receitas de Tapioca Gourmet', grossRevenue: 2430, unitsSold: 243, trafficCost: 590, extraFees: 73, notes: 'Criativo de imagem estático' },
    { id: 12, date: '2026-06-12', product: 'Fitness em Casa 30 Dias', grossRevenue: 4200, unitsSold: 280, trafficCost: 1080, extraFees: 126, notes: 'Escalando bem' },
    { id: 13, date: '2026-06-13', product: 'Dieta dos 21 Dias', grossRevenue: 2250, unitsSold: 225, trafficCost: 560, extraFees: 67, notes: 'Hoje — bom início' },
    { id: 14, date: '2026-06-14', product: '150 Receitas de Tapioca Gourmet', grossRevenue: 1390.80, unitsSold: 139, trafficCost: 360, extraFees: 42, notes: 'Domingo com boa retenção' },
    { id: 15, date: '2026-06-15', product: 'Fitness em Casa 30 Dias', grossRevenue: 1900, unitsSold: 127, trafficCost: 510, extraFees: 57, notes: 'Pico de vendas no criativo novo' },
    { id: 16, date: '2026-06-16', product: 'Culinária Fitness Pro', grossRevenue: 1440, unitsSold: 96, trafficCost: 390, extraFees: 43, notes: 'Campanha mantendo estabilidade' },
    { id: 17, date: '2026-06-17', product: 'Dieta dos 21 Dias', grossRevenue: 820, unitsSold: 82, trafficCost: 260, extraFees: 25, notes: 'Queda no criativo antigo' },
    { id: 18, date: '2026-06-18', product: '150 Receitas de Tapioca Gourmet', grossRevenue: 670, unitsSold: 67, trafficCost: 190, extraFees: 20, notes: 'Hoje — monitorar até o fim do dia' }
  ],
  products: [
    { id: 1, name: '150 Receitas de Tapioca Gourmet', niche: 'Culinária', price: 10.00, status: 'Escalando', salesPage: 'https://tapioca.modus.com', checkout: 'https://pay.tapioca.modus.com', delivery: 'https://entrega.tapioca.modus.com', responsible: 'Lucas Modus', obs: 'Produto campeão de vendas' },
    { id: 2, name: 'Dieta dos 21 Dias', niche: 'Saúde', price: 10.00, status: 'Ativo', salesPage: 'https://dieta21.modus.com', checkout: 'https://pay.dieta21.modus.com', delivery: 'https://entrega.dieta21.modus.com', responsible: 'Lucas Modus', obs: '' },
    { id: 3, name: 'Fitness em Casa 30 Dias', niche: 'Fitness', price: 15.00, status: 'Ativo', salesPage: 'https://fitness30.modus.com', checkout: 'https://pay.fitness30.modus.com', delivery: 'https://entrega.fitness30.modus.com', responsible: 'Lucas Modus', obs: 'Recém lançado' },
    { id: 4, name: 'Culinária Fitness Pro', niche: 'Culinária', price: 15.00, status: 'Ativo', salesPage: 'https://culfit.modus.com', checkout: 'https://pay.culfit.modus.com', delivery: 'https://entrega.culfit.modus.com', responsible: 'Lucas Modus', obs: '' },
    { id: 5, name: 'Guia Completo de Jejum', niche: 'Saúde', price: 9.90, status: 'Em criação', salesPage: '', checkout: '', delivery: '', responsible: 'Lucas Modus', obs: 'Previsto para lançar em julho' }
  ],
  clients: [
    { id: 1, name: 'Ana Ferreira', email: 'ana@email.com', phone: '(81) 99001-1234', product: '150 Receitas de Tapioca Gourmet', value: 10.00, date: '2026-06-13', status: 'Novo', obs: '' },
    { id: 2, name: 'Bruno Santana', email: 'bruno@email.com', phone: '(11) 98765-4321', product: 'Fitness em Casa 30 Dias', value: 15.00, date: '2026-06-12', status: 'Ativo', obs: '' },
    { id: 3, name: 'Carla Mendes', email: 'carla@email.com', phone: '(21) 97654-3210', product: 'Dieta dos 21 Dias', value: 10.00, date: '2026-06-11', status: 'Problema na entrega', obs: 'Relatou não receber o e-mail de acesso' },
    { id: 4, name: 'Diego Lima', email: 'diego@email.com', phone: '(85) 96543-2109', product: 'Culinária Fitness Pro', value: 15.00, date: '2026-06-10', status: 'Reembolso solicitado', obs: 'Alega que produto não funcionou' },
    { id: 5, name: 'Elisa Costa', email: 'elisa@email.com', phone: '(51) 95432-1098', product: '150 Receitas de Tapioca Gourmet', value: 10.00, date: '2026-06-09', status: 'Ativo', obs: '' },
    { id: 6, name: 'Fábio Alves', email: 'fabio@email.com', phone: '(41) 94321-0987', product: 'Fitness em Casa 30 Dias', value: 15.00, date: '2026-06-08', status: 'Resolvido', obs: '' }
  ],
  traffic: [
    { id: 1, date: '2026-06-13', product: '150 Receitas de Tapioca Gourmet', platform: 'Facebook Ads', campaign: 'Criativo VSL #3', invested: 180, revenue: 720, result: 'Positivo', obs: 'ROAS 4x — escalando' },
    { id: 2, date: '2026-06-13', product: 'Fitness em Casa 30 Dias', platform: 'Facebook Ads', campaign: 'Imagem Estática #7', invested: 240, revenue: 900, result: 'Positivo', obs: '' },
    { id: 3, date: '2026-06-12', product: 'Dieta dos 21 Dias', platform: 'Google Ads', campaign: 'Search BR — Dieta', invested: 120, revenue: 360, result: 'Neutro', obs: 'CPC alto' },
    { id: 4, date: '2026-06-11', product: 'Culinária Fitness Pro', platform: 'TikTok Ads', campaign: 'Video UGC #2', invested: 200, revenue: 750, result: 'Positivo', obs: '' },
    { id: 5, date: '2026-06-10', product: '150 Receitas de Tapioca Gourmet', platform: 'Facebook Ads', campaign: 'Reengajamento', invested: 90, revenue: 180, result: 'Neutro', obs: '' }
  ],
  creatives: [
    { id: 1, product: '150 Receitas de Tapioca Gourmet', type: 'Vídeo', format: '9:16 Vertical', quantity: 3, link: 'https://drive.google.com', responsible: 'Gustavo M.', status: 'Vencedor', obs: 'VSL principal — melhor CTR' },
    { id: 2, product: 'Fitness em Casa 30 Dias', type: 'Imagem', format: '1080x1080', quantity: 5, link: 'https://drive.google.com', responsible: 'Gustavo M.', status: 'Em teste', obs: '' },
    { id: 3, product: 'Dieta dos 21 Dias', type: 'Banner', format: '1200x628', quantity: 4, link: 'https://drive.google.com', responsible: 'Gustavo M.', status: 'Aprovado', obs: '' },
    { id: 4, product: 'Culinária Fitness Pro', type: 'Vídeo', format: '16:9', quantity: 2, link: 'https://drive.google.com', responsible: 'Gustavo M.', status: 'Produzido', obs: 'Aguardando aprovação' },
    { id: 5, product: 'Guia Completo de Jejum', type: 'Mockup', format: '1200x900', quantity: 1, link: '', responsible: 'Gustavo M.', status: 'Pendente', obs: '' }
  ],
  websites: [
    { id: 1, product: '150 Receitas de Tapioca Gourmet', pagina: 'https://tapioca.modus.com', checkout: 'https://pay.tapioca.modus.com', entrega: 'https://entrega.tapioca.modus.com', statusSite: 'Funcionando', statusCheckout: 'Funcionando', statusEntrega: 'Funcionando', problema: '', updated: '2026-06-12' },
    { id: 2, product: 'Fitness em Casa 30 Dias', pagina: 'https://fitness30.modus.com', checkout: 'https://pay.fitness30.modus.com', entrega: 'https://entrega.fitness30.modus.com', statusSite: 'Funcionando', statusCheckout: 'Precisa ajustar', statusEntrega: 'Funcionando', problema: 'Checkout com bug no mobile — Safari', updated: '2026-06-13' },
    { id: 3, product: 'Dieta dos 21 Dias', pagina: 'https://dieta21.modus.com', checkout: 'https://pay.dieta21.modus.com', entrega: 'https://entrega.dieta21.modus.com', statusSite: 'Em manutenção', statusCheckout: 'Funcionando', statusEntrega: 'Funcionando', problema: 'Atualização de layout em andamento', updated: '2026-06-11' },
    { id: 4, product: 'Culinária Fitness Pro', pagina: 'https://culfit.modus.com', checkout: 'https://pay.culfit.modus.com', entrega: 'https://entrega.culfit.modus.com', statusSite: 'Funcionando', statusCheckout: 'Funcionando', statusEntrega: 'Funcionando', problema: '', updated: '2026-06-10' }
  ],
  employees: [
    { id: 1, name: 'Lucas Modus', role: 'Sócio / Gestor de Tráfego', email: 'admin@moduscreative.com', password: '***', permission: 'Líder Superior', status: 'Ativo' },
    { id: 2, name: 'Rafael Sites', role: 'Sócio / Dev & Entregáveis', email: 'rafael@moduscreative.com', password: '***', permission: 'Sites e Entregáveis', status: 'Ativo' },
    { id: 3, name: 'Gustavo Mídias', role: 'Sócio / Designer & Criativos', email: 'gustavo@moduscreative.com', password: '***', permission: 'Criativos', status: 'Ativo' }
  ],
  goals: [
    { id: 1, type: 'Faturamento mensal', value: 50000, period: 'Junho 2026', product: '', startDate: '2026-06-01', endDate: '2026-06-30', status: 'Ativa' },
    { id: 2, type: 'ROAS', value: 3.5, period: 'Junho 2026', product: '', startDate: '2026-06-01', endDate: '2026-06-30', status: 'Ativa' },
    { id: 3, type: 'Criativos', value: 30, period: 'Junho 2026', product: '', startDate: '2026-06-01', endDate: '2026-06-30', status: 'Ativa' },
    { id: 4, type: 'Meta por produto', value: 20000, period: 'Junho 2026', product: '150 Receitas de Tapioca Gourmet', startDate: '2026-06-01', endDate: '2026-06-30', status: 'Ativa' }
  ],
  comments: [
    { id: 1, date: '2026-06-13', author: 'Lucas Modus', initials: 'LM', area: 'Tráfego', text: 'O criativo VSL #3 da Tapioca está com ROAS 4x. Precisamos produzir variações similares urgente.', priority: 'Alta' },
    { id: 2, date: '2026-06-12', author: 'Rafael Sites', initials: 'RS', area: 'Sites', text: 'Checkout do Fitness em Casa está com bug no Safari mobile. Já estou investigando — deve resolver hoje.', priority: 'Urgente' },
    { id: 3, date: '2026-06-11', author: 'Gustavo Mídias', initials: 'GM', area: 'Criativos', text: 'Finalizei os 4 banners da Dieta dos 21 Dias. Prontos para aprovação e subir no ads.', priority: 'Média' },
    { id: 4, date: '2026-06-10', author: 'Lucas Modus', initials: 'LM', area: 'Financeiro', text: 'Junho já com R$ 33K no dia 10. Ritmo excelente. Se mantiver, batemos a meta com folga.', priority: 'Baixa' }
  ],
  refunds: [
    { id: 1, date: '2026-06-10', client: 'Diego Lima', product: 'Culinária Fitness Pro', value: 15, reason: 'Produto não era o que esperava', status: 'Reembolsado', responsible: 'Lucas Modus', obs: 'Reembolso feito para evitar chargeback.' },
    { id: 2, date: '2026-06-12', client: 'Carla Mendes', product: 'Dieta dos 21 Dias', value: 10, reason: 'Não recebeu o produto', status: 'Em análise', responsible: 'Rafael Sites', obs: 'Verificar entrega automática antes de aprovar.' },
    { id: 3, date: '2026-06-13', client: 'Ana Ferreira', product: '150 Receitas de Tapioca Gourmet', value: 10, reason: 'Duplicidade de compra', status: 'Aprovado', responsible: 'Lucas Modus', obs: 'Cliente comprou duas vezes.' }
  ],
  timeClock: [
    { id: 1, employeeId: 2, employeeName: 'Rafael Sites', date: '2026-06-13', startTime: '08:58', endTime: '17:36', breaks: [{ start: '12:04', end: '13:02', reason: 'Almoço' }], totalWorkedMinutes: 460, status: 'Aprovado', notes: 'Ajustes no checkout mobile.' },
    { id: 2, employeeId: 3, employeeName: 'Gustavo Mídias', date: '2026-06-13', startTime: '09:14', endTime: '18:02', breaks: [{ start: '12:30', end: '13:20', reason: 'Almoço' }], totalWorkedMinutes: 478, status: 'Aprovado', notes: 'Produção de criativos novos para Tapioca.' }
  ],
  activeClock: null,
  clockAdjustments: [
    { id: 1, employeeName: 'Gustavo Mídias', date: '2026-06-12', startTime: '09:00', endTime: '18:00', reason: 'Esqueci de encerrar o ponto no horário correto.', status: 'Pendente', requestedAt: new Date(Date.now() - 7200000).toISOString() }
  ],
  tasks: [
    { id: 1, title: 'Criar 5 variações do criativo vencedor de Tapioca', responsible: 'Gustavo Mídias', area: 'Criativos', dueDate: '2026-06-18', priority: 'Alta', status: 'Em andamento', product: '150 Receitas de Tapioca Gourmet', description: 'Manter a mesma pegada do criativo VSL #3 e testar novas headlines.' },
    { id: 2, title: 'Revisar checkout mobile do Fitness em Casa', responsible: 'Rafael Sites', area: 'Sites', dueDate: '2026-06-18', priority: 'Urgente', status: 'Em revisão', product: 'Fitness em Casa 30 Dias', description: 'Bug no Safari precisa ser validado antes de escalar.' },
    { id: 3, title: 'Analisar reembolsos da Dieta dos 21 Dias', responsible: 'Lucas Modus', area: 'Financeiro', dueDate: '2026-06-19', priority: 'Média', status: 'Pendente', product: 'Dieta dos 21 Dias', description: 'Verificar se problema está na entrega ou na expectativa da copy.' },
    { id: 4, title: 'Subir nova página do Guia Completo de Jejum', responsible: 'Rafael Sites', area: 'Produto', dueDate: '2026-06-22', priority: 'Média', status: 'Pendente', product: 'Guia Completo de Jejum', description: 'Preparar estrutura para validação inicial.' }
  ],
  activityLogs: [
    { id: 1, action: 'Login realizado', detail: 'Acesso via admin@moduscreative.com', type: 'blue', time: new Date().toISOString() },
    { id: 2, action: 'Faturamento lançado', detail: 'R$ 2.250 — Dieta dos 21 Dias', type: 'green', time: new Date(Date.now() - 3600000).toISOString() },
    { id: 3, action: 'Produto cadastrado', detail: 'Guia Completo de Jejum', type: 'blue', time: new Date(Date.now() - 7200000).toISOString() },
    { id: 4, action: 'Meta criada', detail: 'Faturamento mensal — R$ 50.000', type: 'yellow', time: new Date(Date.now() - 86400000).toISOString() },
    { id: 5, action: 'Site atualizado', detail: 'Fitness em Casa — checkout com problema', type: 'red', time: new Date(Date.now() - 172800000).toISOString() }
  ]
};

/* ---- ESTADO DA APLICAÇÃO ---- */
let state = {};
let currentUser = null;
let currentPage = 'dashboard';
let editingId = null;
let dashLayout = {};
let clockInterval = null;
let pendingClockAction = null;

// Filtro do gráfico principal de vendas.
// Depois, no backend, isso vira query por período.
let salesChartFilter = {
  type: LocalStore.get(STORAGE_KEYS.salesPeriod, 'week') || 'week',
  start: LocalStore.get(STORAGE_KEYS.salesStart, '') || '',
  end: LocalStore.get(STORAGE_KEYS.salesEnd, '') || ''
};

/* ============================================================
   INICIALIZAÇÃO
   ============================================================ */
async function init() {
  loadState();
  updateTopbarDate();
  setInterval(updateTopbarDate, 60000);

  if (APP_CONFIG.useBackend) {
    const token = LocalStore.get(APP_CONFIG.tokenKey, '');
    if (!token) {
      drawLoginChart();
      return;
    }

    try {
      currentUser = normalizeUser(await apiRequest(API_ENDPOINTS.me));
      SessionStore.setJson(STORAGE_KEYS.user, currentUser);
      await showApp();
      return;
    } catch (error) {
      LocalStore.remove(APP_CONFIG.tokenKey);
      SessionStore.remove(STORAGE_KEYS.user);
      console.warn('Sessão expirada:', error);
    }
  } else {
    const savedUser = SessionStore.getJson(STORAGE_KEYS.user);
    if (savedUser) {
      currentUser = savedUser;
      showApp();
      return;
    }
  }

  drawLoginChart();
}

/* ---- Carrega estado do localStorage ---- */
function loadState() {
  const saved = LocalStore.getJson(STORAGE_KEYS.state);
  if (saved) {
    state = saved;
    // Garante que todos os campos existem
    state.settings = { ...MOCK.settings, ...state.settings };
    if (!state.revenues) state.revenues = [...MOCK.revenues];
    if (!state.products) state.products = [...MOCK.products];
    if (!state.clients) state.clients = [...MOCK.clients];
    if (!state.traffic) state.traffic = [...MOCK.traffic];
    if (!state.creatives) state.creatives = [...MOCK.creatives];
    if (!state.websites) state.websites = [...MOCK.websites];
    if (!state.employees) state.employees = [...MOCK.employees];
    if (!state.goals) state.goals = [...MOCK.goals];
    if (!state.comments) state.comments = [...MOCK.comments];
    if (!state.refunds) state.refunds = [...MOCK.refunds];
    if (!state.timeClock) state.timeClock = [...MOCK.timeClock];
    if (!Object.prototype.hasOwnProperty.call(state, 'activeClock')) state.activeClock = MOCK.activeClock;
    if (!state.clockAdjustments) state.clockAdjustments = [...MOCK.clockAdjustments];
    if (!state.tasks) state.tasks = [...MOCK.tasks];
    if (!state.activityLogs) state.activityLogs = [...MOCK.activityLogs];
  } else {
    state = JSON.parse(JSON.stringify(MOCK));
  }

  const savedLayout = LocalStore.getJson(STORAGE_KEYS.dashboardLayout, {});
  dashLayout = savedLayout || {};
}

/* ---- Salva estado no localStorage ---- */
function saveState() {
  LocalStore.setJson(STORAGE_KEYS.state, state);
}

/* ---- Atualiza data na topbar ---- */
function updateTopbarDate() {
  const el = document.getElementById('topbar-date');
  if (!el) return;
  const now = new Date();
  const opts = { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' };
  el.textContent = now.toLocaleDateString('pt-BR', opts);
}

/* ============================================================
   LOGIN
   ============================================================ */
async function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const senha = document.getElementById('login-password').value;
  const err = document.getElementById('login-error');
  const btn = document.querySelector('.btn-login');

  if (APP_CONFIG.useBackend) {
    try {
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Entrando...';
      }

      const response = await apiRequest(API_ENDPOINTS.auth, {
        method: 'POST',
        body: JSON.stringify({ email, password: senha })
      });

      LocalStore.set(APP_CONFIG.tokenKey, response.accessToken);
      currentUser = normalizeUser(response.user);
      SessionStore.setJson(STORAGE_KEYS.user, currentUser);
      err.classList.add('hidden');
      logActivity('Login realizado', `Acesso via ${email}`, 'blue');
      await showApp();
    } catch (error) {
      err.textContent = error.message || 'E-mail ou senha inválidos.';
      err.classList.remove('hidden');
      document.getElementById('login-password').value = '';
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Entrar no sistema';
      }
    }
    return;
  }

  if (email === AUTH.email && senha === AUTH.senha) {
    err.classList.add('hidden');
    currentUser = AUTH.perfis[email];
    SessionStore.setJson(STORAGE_KEYS.user, currentUser);
    logActivity('Login realizado', `Acesso via ${email}`, 'blue');
    showApp();
  } else {
    err.classList.remove('hidden');
    document.getElementById('login-password').value = '';
  }
}

// Permitir login com Enter
document.addEventListener('DOMContentLoaded', () => {
  init();
  document.getElementById('login-password')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('login-email')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-password').focus();
  });
});

function handleLogout() {
  SessionStore.remove(STORAGE_KEYS.user);
  LocalStore.remove(APP_CONFIG.tokenKey);
  currentUser = null;
  document.getElementById('app').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
  drawLoginChart();
}

function togglePassword() {
  const inp = document.getElementById('login-password');
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

/* ============================================================
   NAVEGAÇÃO
   ============================================================ */
async function showApp() {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  updateUserChrome();
  applyPermissionsToMenu();
  await syncStateWithBackend().catch(error => {
    console.warn('Falha ao sincronizar backend:', error);
    showToast('Não consegui sincronizar todos os dados da API.', 'error');
  });
  navigate('dashboard');
  buildProdutosList();
}

function navigate(page) {
  if (!canViewPage(page)) {
    showToast('Você não tem permissão para acessar essa área.', 'error');
    page = 'dashboard';
  }

  // Remove active de todos
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.page').forEach(el => el.classList.add('hidden'));

  // Ativa o menu
  const navEl = document.querySelector(`[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');

  // Mostra a página
  const pageEl = document.getElementById(`page-${page}`);
  if (pageEl) pageEl.classList.remove('hidden');

  // Breadcrumb
  const labels = {
    dashboard: 'Dashboard', faturamento: 'Faturamento', financeiro: 'Financeiro', reembolsos: 'Reembolsos',
    produtos: 'Produtos', clientes: 'Clientes', trafego: 'Tráfego Pago',
    criativos: 'Criativos', sites: 'Sites e Entregáveis', ponto: 'Ponto', tarefas: 'Tarefas', funcionarios: 'Funcionários',
    metas: 'Metas', comentarios: 'Comentários', configuracoes: 'Configurações', historico: 'Histórico'
  };
  document.getElementById('topbar-breadcrumb').textContent = labels[page] || page;

  currentPage = page;

  // Fecha sidebar mobile
  document.getElementById('sidebar').classList.remove('mobile-open');

  // Renderiza a página
  renderPage(page);
}

function renderPage(page) {
  switch (page) {
    case 'dashboard':     renderDashboard(); break;
    case 'faturamento':   renderFaturamento(); break;
    case 'financeiro':    renderFinanceiro(); break;
    case 'reembolsos':    renderReembolsos(); break;
    case 'produtos':      renderProdutos(); break;
    case 'clientes':      renderClientes(); break;
    case 'trafego':       renderTrafego(); break;
    case 'criativos':     renderCriativos(); break;
    case 'sites':         renderSites(); break;
    case 'ponto':         renderPonto(); break;
    case 'tarefas':       renderTarefas(); break;
    case 'funcionarios':  renderFuncionarios(); break;
    case 'metas':         renderMetas(); break;
    case 'comentarios':   renderComentarios(); break;
    case 'configuracoes': renderConfiguracoes(); break;
    case 'historico':     renderHistorico(); break;
  }
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (window.innerWidth <= 820) {
    sidebar.classList.toggle('mobile-open');
  } else {
    sidebar.classList.toggle('collapsed');
  }
}

/* ============================================================
   CÁLCULOS
   ============================================================ */
function calcRevenue(r, settings) {
  const tax = r.grossRevenue * (settings.taxPercent / 100);
  const profit = r.grossRevenue - r.trafficCost - tax - r.extraFees;
  const roas = r.trafficCost > 0 ? r.grossRevenue / r.trafficCost : 0;
  const margin = r.grossRevenue > 0 ? (profit / r.grossRevenue) * 100 : 0;
  const ticket = r.unitsSold > 0 ? r.grossRevenue / r.unitsSold : 0;
  return { tax, profit, roas, margin, ticket };
}

function getMonthRevenues() {
  const now = new Date();
  const m = now.getMonth();
  const y = now.getFullYear();
  return state.revenues.filter(r => {
    const d = new Date(r.date);
    return d.getMonth() === m && d.getFullYear() === y;
  });
}

function getTodayRevenues() {
  const today = new Date().toISOString().split('T')[0];
  return state.revenues.filter(r => r.date === today);
}

function aggregateRevenues(revs) {
  const s = state.settings;
  return revs.reduce((acc, r) => {
    const c = calcRevenue(r, s);
    acc.gross += r.grossRevenue;
    acc.units += r.unitsSold;
    acc.traffic += r.trafficCost;
    acc.fees += r.extraFees;
    acc.tax += c.tax;
    acc.profit += c.profit;
    return acc;
  }, { gross: 0, units: 0, traffic: 0, fees: 0, tax: 0, profit: 0 });
}


function getMonthRefunds() {
  const now = new Date();
  const m = now.getMonth();
  const y = now.getFullYear();
  return (state.refunds || []).filter(r => {
    const d = new Date(r.date);
    return d.getMonth() === m && d.getFullYear() === y;
  });
}

function aggregateRefunds(refs) {
  return refs.reduce((acc, r) => {
    acc.value += Number(r.value) || 0;
    acc.count += 1;
    if (['Solicitado', 'Em análise', 'Aprovado'].includes(r.status)) acc.pending += 1;
    acc.byProduct[r.product] = (acc.byProduct[r.product] || 0) + (Number(r.value) || 0);
    return acc;
  }, { value: 0, count: 0, pending: 0, byProduct: {} });
}

function getDateBR(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function minutesToHHMM(totalMinutes) {
  const min = Math.max(0, Math.floor(totalMinutes || 0));
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}min`;
}

function secondsToClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getTimeHHMM(date = new Date()) {
  return new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function getCurrentEmployeeName() {
  return currentUser?.nome || 'Lucas Modus';
}

function getCurrentEmployeeId() {
  const employee = (state.employees || []).find(e => e.email === currentUser?.email || e.name === getCurrentEmployeeName());
  return employee?.id || 1;
}

function getClockWorkedMs(clock = state.activeClock) {
  if (!clock) return 0;
  const now = Date.now();
  const start = new Date(clock.startedAt).getTime();
  let pausedMs = (clock.breaks || []).reduce((acc, b) => {
    const bStart = new Date(b.startAt).getTime();
    const bEnd = b.endAt ? new Date(b.endAt).getTime() : now;
    return acc + Math.max(0, bEnd - bStart);
  }, 0);
  return Math.max(0, now - start - pausedMs);
}

function getClockBreakMinutes(clockRecord) {
  return (clockRecord.breaks || []).reduce((acc, b) => {
    if (b.start && b.end) {
      const date = clockRecord.date || getDateBR();
      const start = new Date(`${date}T${b.start}:00`).getTime();
      const end = new Date(`${date}T${b.end}:00`).getTime();
      return acc + Math.max(0, Math.round((end - start) / 60000));
    }
    if (b.startAt && b.endAt) {
      return acc + Math.max(0, Math.round((new Date(b.endAt) - new Date(b.startAt)) / 60000));
    }
    return acc;
  }, 0);
}

/* ============================================================
   DASHBOARD
   ============================================================ */
const KPI_DEFINITIONS = [
  { key: 'fat-hoje',    label: 'Faturamento Hoje',       color: 'blue',   icon: 'trending-up' },
  { key: 'fat-mes',     label: 'Faturamento do Mês',     color: 'blue',   icon: 'dollar' },
  { key: 'lucro',       label: 'Lucro Líquido (mês)',    color: 'green',  icon: 'check-circle' },
  { key: 'unidades',    label: 'Unidades Vendidas',      color: 'cyan',   icon: 'package' },
  { key: 'meta-pct',    label: 'Meta Atingida',          color: 'yellow', icon: 'target' },
  { key: 'falta-meta',  label: 'Falta para a Meta',      color: 'red',    icon: 'alert' },
  { key: 'trafego',     label: 'Gasto com Tráfego',      color: 'orange', icon: 'globe' },
  { key: 'roas',        label: 'ROAS',                   color: 'cyan',   icon: 'bar-chart' },
  { key: 'imposto',     label: 'Imposto Estimado',       color: 'red',    icon: 'percent' },
  { key: 'prod-ativos', label: 'Produtos Ativos',        color: 'purple', icon: 'layers' },
  { key: 'criativos',   label: 'Criativos no Mês',       color: 'purple', icon: 'star' },
  { key: 'sites-prob',  label: 'Sites com Problema',     color: 'red',    icon: 'alert-triangle' },
  { key: 'entregaveis', label: 'Entregáveis Pendentes',  color: 'yellow', icon: 'clock' },
  { key: 'reembolsos',  label: 'Reembolsos do Mês',     color: 'red',    icon: 'refund' },
  { key: 'ponto-ativo', label: 'Ponto Agora',           color: 'green',  icon: 'clock' },
  { key: 'tasks-pend',  label: 'Tarefas Pendentes',     color: 'yellow', icon: 'checklist' }
];

function renderDashboard() {
  const monthRevs = getMonthRevenues();
  const todayRevs = getTodayRevenues();
  const agg = aggregateRevenues(monthRevs);
  const todayAgg = aggregateRevenues(todayRevs);
  const s = state.settings;

  const metaPct = s.monthlyGoal > 0 ? Math.min((agg.gross / s.monthlyGoal) * 100, 999) : 0;
  const faltaMeta = Math.max(s.monthlyGoal - agg.gross, 0);
  const roas = agg.traffic > 0 ? agg.gross / agg.traffic : 0;
  const prodAtivos = state.products.filter(p => ['Ativo', 'Escalando'].includes(p.status)).length;
  const criativosMes = state.creatives.length;
  const sitesProblema = state.websites.filter(w => ['Precisa ajustar', 'Em manutenção', 'Fora do ar'].includes(w.statusSite) || ['Precisa ajustar', 'Em manutenção', 'Fora do ar'].includes(w.statusCheckout)).length;
  const entregPendente = state.websites.filter(w => ['Precisa ajustar', 'Fora do ar'].includes(w.statusEntrega)).length;
  const refundAgg = aggregateRefunds(getMonthRefunds());
  const pontoAtivo = state.activeClock ? 'Ativo' : 'Fechado';
  const tasksPend = (state.tasks || []).filter(t => !['Concluído', 'Cancelado'].includes(t.status)).length;

  const kpiValues = {
    'fat-hoje':    { val: fmt(todayAgg.gross), change: '+12%', dir: 'up' },
    'fat-mes':     { val: fmt(agg.gross), change: '+8%', dir: 'up' },
    'lucro':       { val: fmt(agg.profit), change: agg.profit > 0 ? '+5%' : '-3%', dir: agg.profit > 0 ? 'up' : 'down' },
    'unidades':    { val: agg.units.toLocaleString('pt-BR'), change: '+15%', dir: 'up' },
    'meta-pct':    { val: metaPct.toFixed(1) + '%', change: '+2.4%', dir: 'up' },
    'falta-meta':  { val: fmt(faltaMeta), change: '', dir: 'neutral' },
    'trafego':     { val: fmt(agg.traffic), change: '+18%', dir: 'up' },
    'roas':        { val: roas.toFixed(2) + 'x', change: '+0.3x', dir: 'up' },
    'imposto':     { val: fmt(agg.tax), change: '', dir: 'neutral' },
    'prod-ativos': { val: prodAtivos, change: '', dir: 'neutral' },
    'criativos':   { val: criativosMes, change: '+3', dir: 'up' },
    'sites-prob':  { val: sitesProblema, change: '', dir: sitesProblema > 0 ? 'down' : 'neutral' },
    'entregaveis': { val: entregPendente, change: '', dir: entregPendente > 0 ? 'down' : 'neutral' },
    'reembolsos':  { val: fmt(refundAgg.value), change: refundAgg.pending ? `${refundAgg.pending} pend.` : '', dir: refundAgg.value > 0 ? 'down' : 'neutral' },
    'ponto-ativo': { val: pontoAtivo, change: state.activeClock ? 'rodando' : '', dir: state.activeClock ? 'up' : 'neutral' },
    'tasks-pend':  { val: tasksPend, change: tasksPend ? 'em aberto' : '', dir: tasksPend ? 'down' : 'neutral' }
  };

  // Renderiza KPIs
  const grid = document.getElementById('kpi-grid');
  const visible = getOrderedKpis().filter(k => dashLayout[k.key] !== false);
  grid.innerHTML = visible.map((k, i) => {
    const v = kpiValues[k.key];
    return `
      <div class="kpi-card ${k.color}" style="animation-delay:${i * 0.04}s">
        <div class="widget-controls">
          <button class="widget-ctrl-btn" onclick="moveWidget('${k.key}',-1)" title="Subir">▲</button>
          <button class="widget-ctrl-btn" onclick="moveWidget('${k.key}',1)" title="Descer">▼</button>
        </div>
        <div class="kpi-top">
          <span class="kpi-label">${k.label}</span>
          <div class="kpi-icon ${k.color}">${svgIcon(k.icon)}</div>
        </div>
        <div class="kpi-value">${v.val}</div>
        ${v.change ? `<span class="kpi-change ${v.dir}">${v.dir === 'up' ? '▲' : v.dir === 'down' ? '▼' : '–'} ${v.change}</span>` : ''}
      </div>
    `;
  }).join('');

  // Meta ring
  document.getElementById('meta-atual').textContent = fmt(agg.gross);
  document.getElementById('meta-total').textContent = fmt(s.monthlyGoal);
  document.getElementById('meta-falta').textContent = fmt(faltaMeta);
  document.getElementById('meta-ring-center').querySelector('.meta-ring-pct').textContent = metaPct.toFixed(0) + '%';
  document.getElementById('meta-subtitle-dash').textContent = `${metaPct.toFixed(1)}% atingido`;

  // Atividade
  renderActivityDash();

  // Gráficos (renderizados com delay para garantir que os canvas estão visíveis)
  requestAnimationFrame(() => {
    drawRevenueChart();
    drawMetaRing(metaPct);
    drawCostChart(agg);
  });
}

function renderActivityDash() {
  const list = document.getElementById('activity-list-dash');
  const logs = [...state.activityLogs].reverse().slice(0, 8);
  list.innerHTML = logs.map(l => `
    <div class="activity-item">
      <div class="activity-dot ${l.type}"></div>
      <div class="activity-content">
        <div class="activity-action">${l.action}</div>
        <div class="activity-time">${l.detail} · ${timeAgo(l.time)}</div>
      </div>
    </div>
  `).join('') || '<p style="color:var(--gray2);font-size:.82rem;padding:.5rem">Sem atividade recente.</p>';
}

/* ============================================================
   GRÁFICOS (Canvas API — sem bibliotecas externas)
   ============================================================ */

/* Gráfico de linha — Vendas por período */
function setSalesPeriod(type) {
  salesChartFilter.type = type;

  if (type !== 'custom') {
    salesChartFilter.start = '';
    salesChartFilter.end = '';
    LocalStore.remove(STORAGE_KEYS.salesStart);
    LocalStore.remove(STORAGE_KEYS.salesEnd);
  }

  LocalStore.set(STORAGE_KEYS.salesPeriod, type);
  updateSalesPeriodUI();
  drawRevenueChart();
}

function toggleSalesCustomRange() {
  salesChartFilter.type = 'custom';
  LocalStore.set(STORAGE_KEYS.salesPeriod, 'custom');

  const wrap = document.getElementById('sales-custom-range');
  if (wrap) wrap.classList.remove('hidden');

  const range = getSalesRange('week');
  const startInput = document.getElementById('sales-date-start');
  const endInput = document.getElementById('sales-date-end');

  if (startInput && !startInput.value) startInput.value = salesChartFilter.start || range.start;
  if (endInput && !endInput.value) endInput.value = salesChartFilter.end || range.end;

  applySalesCustomRange(false);
  updateSalesPeriodUI();
}

function applySalesCustomRange(redraw = true) {
  const start = document.getElementById('sales-date-start')?.value || '';
  const end = document.getElementById('sales-date-end')?.value || '';

  salesChartFilter.type = 'custom';
  salesChartFilter.start = start;
  salesChartFilter.end = end;

  LocalStore.set(STORAGE_KEYS.salesPeriod, 'custom');
  if (start) LocalStore.set(STORAGE_KEYS.salesStart, start);
  if (end) LocalStore.set(STORAGE_KEYS.salesEnd, end);

  updateSalesPeriodUI();
  if (redraw) drawRevenueChart();
}

function updateSalesPeriodUI() {
  document.querySelectorAll('[data-period]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.period === salesChartFilter.type);
  });

  const customWrap = document.getElementById('sales-custom-range');
  if (customWrap) customWrap.classList.toggle('hidden', salesChartFilter.type !== 'custom');

  const startInput = document.getElementById('sales-date-start');
  const endInput = document.getElementById('sales-date-end');
  if (startInput) startInput.value = salesChartFilter.start || '';
  if (endInput) endInput.value = salesChartFilter.end || '';
}

function addDays(date, amount) {
  const d = new Date(date);
  d.setDate(d.getDate() + amount);
  return d;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function toInputDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseInputDate(dateStr, fallback = new Date()) {
  if (!dateStr) return new Date(fallback);
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getSalesRange(type = salesChartFilter.type) {
  const today = startOfDay(new Date());

  if (type === 'today') {
    return { start: toInputDate(today), end: toInputDate(today), label: 'Hoje' };
  }

  if (type === 'yesterday') {
    const y = addDays(today, -1);
    return { start: toInputDate(y), end: toInputDate(y), label: 'Ontem' };
  }

  if (type === 'week') {
    return { start: toInputDate(addDays(today, -6)), end: toInputDate(today), label: 'Últimos 7 dias' };
  }

  if (type === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return { start: toInputDate(start), end: toInputDate(today), label: 'Mês atual' };
  }

  if (type === 'year') {
    const start = new Date(today.getFullYear(), 0, 1);
    return { start: toInputDate(start), end: toInputDate(today), label: 'Ano atual' };
  }

  if (type === 'custom') {
    const start = salesChartFilter.start || toInputDate(addDays(today, -6));
    const end = salesChartFilter.end || toInputDate(today);
    return { start, end, label: 'Período personalizado' };
  }

  return { start: '', end: '', label: 'Todo o histórico' };
}

function getSalesRowsForRange(range) {
  return [...(state.revenues || [])].filter(r => {
    if (!range.start && !range.end) return true;
    const date = parseInputDate(r.date);
    const start = startOfDay(parseInputDate(range.start));
    const end = endOfDay(parseInputDate(range.end));
    return date >= start && date <= end;
  }).sort((a, b) => a.date.localeCompare(b.date));
}

function getPreviousSalesRows(range) {
  if (!range.start || !range.end) return [];

  const start = parseInputDate(range.start);
  const end = parseInputDate(range.end);
  const days = Math.max(1, Math.round((end - start) / 86400000) + 1);
  const prevEnd = addDays(start, -1);
  const prevStart = addDays(prevEnd, -(days - 1));

  return getSalesRowsForRange({ start: toInputDate(prevStart), end: toInputDate(prevEnd) });
}

function buildSalesChartSeries() {
  const range = getSalesRange();
  const rows = getSalesRowsForRange(range);
  const byKey = {};

  const start = range.start ? parseInputDate(range.start) : null;
  const end = range.end ? parseInputDate(range.end) : null;
  const days = start && end ? Math.max(1, Math.round((end - start) / 86400000) + 1) : rows.length;
  const groupByMonth = salesChartFilter.type === 'year' || days > 70;

  if (groupByMonth) {
    rows.forEach(r => {
      const d = parseInputDate(r.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!byKey[key]) {
        byKey[key] = {
          key,
          label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
          revenue: 0,
          units: 0
        };
      }
      byKey[key].revenue += Number(r.grossRevenue) || 0;
      byKey[key].units += Number(r.unitsSold) || 0;
    });

    return Object.values(byKey).sort((a, b) => a.key.localeCompare(b.key));
  }

  if (start && end) {
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
      const key = toInputDate(d);
      byKey[key] = {
        key,
        label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        revenue: 0,
        units: 0
      };
    }
  }

  rows.forEach(r => {
    if (!byKey[r.date]) {
      const d = parseInputDate(r.date);
      byKey[r.date] = {
        key: r.date,
        label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        revenue: 0,
        units: 0
      };
    }
    byKey[r.date].revenue += Number(r.grossRevenue) || 0;
    byKey[r.date].units += Number(r.unitsSold) || 0;
  });

  return Object.values(byKey).sort((a, b) => a.key.localeCompare(b.key));
}

function calculateSalesTrend(currentTotal, range) {
  const previousRows = getPreviousSalesRows(range);
  const previousTotal = previousRows.reduce((sum, r) => sum + (Number(r.grossRevenue) || 0), 0);

  if (!previousTotal && !currentTotal) return { value: 0, dir: 'neutral' };
  if (!previousTotal && currentTotal) return { value: 100, dir: 'up' };

  const pct = ((currentTotal - previousTotal) / previousTotal) * 100;
  return { value: pct, dir: pct >= 0 ? 'up' : 'down' };
}

function drawRevenueChart() {
  const canvas = document.getElementById('revenue-chart');
  if (!canvas) return;

  updateSalesPeriodUI();

  const wrap = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const w = Math.max(320, wrap.clientWidth || 520);
  const h = 280;

  canvas.width = w * window.devicePixelRatio;
  canvas.height = h * window.devicePixelRatio;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);

  const series = buildSalesChartSeries();
  const range = getSalesRange();
  const rows = getSalesRowsForRange(range);
  const total = rows.reduce((sum, r) => sum + (Number(r.grossRevenue) || 0), 0);
  const trend = calculateSalesTrend(total, range);

  const totalEl = document.getElementById('sales-chart-total');
  const trendEl = document.getElementById('sales-chart-trend');
  const subtitleEl = document.getElementById('sales-chart-subtitle');

  if (totalEl) totalEl.textContent = fmt(total);
  if (subtitleEl) {
    subtitleEl.textContent = salesChartFilter.type === 'all'
      ? 'Receita de todo o histórico'
      : `Receita no período selecionado • ${fmtDate(range.start)} até ${fmtDate(range.end)}`;
  }

  if (trendEl) {
    const isDown = trend.dir === 'down';
    const isUp = trend.dir === 'up';
    trendEl.className = `sales-trend-pill ${isUp ? 'up' : isDown ? 'down' : 'neutral'}`;
    trendEl.innerHTML = `
      ${isDown
        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"></polyline><polyline points="16 17 22 17 22 11"></polyline></svg>'
        : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>'
      }
      ${trend.value > 0 ? '+' : ''}${trend.value.toFixed(1)}%
    `;
  }

  ctx.clearRect(0, 0, w, h);

  const padTop = 10;
  const padBot = 30;
  const padL = 45;
  const padR = 10;
  const chartW = w - padL - padR;
  const chartH = h - padTop - padBot;

  const values = series.length ? series.map(d => d.revenue) : [0];
  const maxData = Math.max(1, ...values);
  const stepBase = maxData <= 500 ? 100 : maxData <= 2500 ? 500 : maxData <= 10000 ? 1000 : 5000;
  const maxVal = Math.ceil(maxData / stepBase) * stepBase;

  function toX(i) {
    if (series.length <= 1) return padL + chartW / 2;
    return padL + (i / (series.length - 1)) * chartW;
  }

  function toY(v) {
    return padTop + chartH - (v / maxVal) * chartH;
  }

  // Eixo Y + grid minimalista.
  ctx.lineWidth = 1;
  ctx.font = '12px DM Sans, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= 4; i++) {
    const y = padTop + (chartH / 4) * i;
    const val = maxVal - (maxVal / 4) * i;

    ctx.strokeStyle = i === 4 ? 'rgba(30,41,59,0.36)' : 'rgba(30,41,59,0.10)';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(formatAxisValue(val), padL - 10, y);
  }

  if (!series.length) {
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.font = '13px DM Sans, sans-serif';
    ctx.fillText('Sem vendas para o período selecionado.', w / 2, h / 2);
    return;
  }

  // Área preenchida.
  const area = new Path2D();
  area.moveTo(toX(0), toY(series[0].revenue));

  for (let i = 1; i < series.length; i++) {
    const prevX = toX(i - 1);
    const currX = toX(i);
    const cpx = (prevX + currX) / 2;
    area.bezierCurveTo(cpx, toY(series[i - 1].revenue), cpx, toY(series[i].revenue), currX, toY(series[i].revenue));
  }

  area.lineTo(toX(series.length - 1), padTop + chartH);
  area.lineTo(toX(0), padTop + chartH);
  area.closePath();

  const fillGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
  fillGrad.addColorStop(0.05, 'rgba(59,130,246,0.34)');
  fillGrad.addColorStop(0.95, 'rgba(59,130,246,0.00)');
  ctx.fillStyle = fillGrad;
  ctx.fill(area);

  // Linha suave.
  const line = new Path2D();
  line.moveTo(toX(0), toY(series[0].revenue));

  for (let i = 1; i < series.length; i++) {
    const prevX = toX(i - 1);
    const currX = toX(i);
    const cpx = (prevX + currX) / 2;
    line.bezierCurveTo(cpx, toY(series[i - 1].revenue), cpx, toY(series[i].revenue), currX, toY(series[i].revenue));
  }

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke(line);

  // Labels do eixo X.
  const maxLabels = w < 620 ? 4 : 7;
  const jump = Math.max(1, Math.ceil(series.length / maxLabels));

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px DM Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  series.forEach((d, i) => {
    if (i % jump === 0 || i === series.length - 1) {
      ctx.fillText(d.label, toX(i), h - 20);
    }
  });

  // Tooltip simples no canvas.
  canvas.onmousemove = e => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let closest = 0;
    let distance = Infinity;

    series.forEach((d, i) => {
      const dx = Math.abs(toX(i) - x);
      if (dx < distance) {
        distance = dx;
        closest = i;
      }
    });

    const point = series[closest];
    const px = toX(closest);
    const py = toY(point.revenue);

    drawRevenueChartFrame(ctx, w, h, series, maxVal, padTop, padBot, padL, padR, closest);

    const tooltip = document.getElementById('sales-chart-tooltip');
    if (tooltip) {
      tooltip.classList.remove('hidden');
      tooltip.style.left = Math.min(Math.max(px + 12, 55), w - 155) + 'px';
      tooltip.style.top = Math.max(py - 42, 10) + 'px';
      tooltip.innerHTML = `<strong>${point.label}</strong><span>${fmt(point.revenue)}</span>`;
    }
  };

  canvas.onmouseleave = () => {
    const tooltip = document.getElementById('sales-chart-tooltip');
    if (tooltip) tooltip.classList.add('hidden');
    drawRevenueChart();
  };
}

function drawRevenueChartFrame(ctx, w, h, series, maxVal, padTop, padBot, padL, padR, activeIndex) {
  ctx.clearRect(0, 0, w, h);

  const chartW = w - padL - padR;
  const chartH = h - padTop - padBot;

  function toX(i) {
    if (series.length <= 1) return padL + chartW / 2;
    return padL + (i / (series.length - 1)) * chartW;
  }

  function toY(v) {
    return padTop + chartH - (v / maxVal) * chartH;
  }

  ctx.font = '12px DM Sans, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= 4; i++) {
    const y = padTop + (chartH / 4) * i;
    const val = maxVal - (maxVal / 4) * i;
    ctx.strokeStyle = i === 4 ? 'rgba(30,41,59,0.36)' : 'rgba(30,41,59,0.10)';
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(formatAxisValue(val), padL - 10, y);
  }

  const area = new Path2D();
  area.moveTo(toX(0), toY(series[0].revenue));
  for (let i = 1; i < series.length; i++) {
    const cpx = (toX(i - 1) + toX(i)) / 2;
    area.bezierCurveTo(cpx, toY(series[i - 1].revenue), cpx, toY(series[i].revenue), toX(i), toY(series[i].revenue));
  }
  area.lineTo(toX(series.length - 1), padTop + chartH);
  area.lineTo(toX(0), padTop + chartH);
  area.closePath();

  const fillGrad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
  fillGrad.addColorStop(0.05, 'rgba(59,130,246,0.34)');
  fillGrad.addColorStop(0.95, 'rgba(59,130,246,0.00)');
  ctx.fillStyle = fillGrad;
  ctx.fill(area);

  ctx.beginPath();
  ctx.moveTo(toX(0), toY(series[0].revenue));
  for (let i = 1; i < series.length; i++) {
    const cpx = (toX(i - 1) + toX(i)) / 2;
    ctx.bezierCurveTo(cpx, toY(series[i - 1].revenue), cpx, toY(series[i].revenue), toX(i), toY(series[i].revenue));
  }
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  const maxLabels = w < 620 ? 4 : 7;
  const jump = Math.max(1, Math.ceil(series.length / maxLabels));
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px DM Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  series.forEach((d, i) => {
    if (i % jump === 0 || i === series.length - 1) ctx.fillText(d.label, toX(i), h - 20);
  });

  const active = series[activeIndex];
  if (active) {
    const x = toX(activeIndex);
    const y = toY(active.revenue);

    ctx.strokeStyle = 'rgba(59,130,246,.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, padTop);
    ctx.lineTo(x, padTop + chartH);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = '#0f1624';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function formatAxisValue(value) {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1).replace('.', ',') + 'M';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace('.', ',') + 'k';
  return Math.round(n).toLocaleString('pt-BR');
}

/* Gráfico de rosca — Meta */
function drawMetaRing(pct) {
  const canvas = document.getElementById('meta-ring-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = 160;
  canvas.width = size; canvas.height = size;
  const cx = size / 2, cy = size / 2, r = 64, lw = 14;

  ctx.clearRect(0, 0, size, size);

  // Fundo
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = lw;
  ctx.stroke();

  // Preenchimento
  const angle = (Math.min(pct, 100) / 100) * Math.PI * 2;
  const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  grad.addColorStop(0, '#2563eb');
  grad.addColorStop(1, '#38bdf8');
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + angle);
  ctx.strokeStyle = grad;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
}

/* Gráfico de barras — Distribuição de custos */
function drawCostChart(agg) {
  const canvas = document.getElementById('cost-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.parentElement.clientWidth - 44;
  canvas.width = w; canvas.height = 160;

  const s = state.settings;
  const categories = [
    { label: 'Tráfego', value: agg.traffic, color: '#2563eb' },
    { label: 'Imposto', value: agg.tax, color: '#ef4444' },
    { label: 'Taxas', value: agg.fees, color: '#f97316' },
    { label: 'Contabilidade', value: s.accountingCost, color: '#a855f7' },
    { label: 'Lucro', value: agg.profit, color: '#22c55e' }
  ];

  ctx.clearRect(0, 0, w, canvas.height);
  const maxVal = Math.max(...categories.map(c => c.value)) * 1.1;
  const barW = Math.floor((w - 40) / categories.length) - 10;
  const padTop = 10, padBot = 28;
  const chartH = canvas.height - padTop - padBot;

  categories.forEach((c, i) => {
    const x = 20 + i * (barW + 10);
    const barH = maxVal > 0 ? (c.value / maxVal) * chartH : 0;
    const y = padTop + chartH - barH;

    const grad = ctx.createLinearGradient(0, y, 0, y + barH);
    grad.addColorStop(0, c.color);
    grad.addColorStop(1, c.color + '66');

    const radius = 4;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + barW - radius, y);
    ctx.quadraticCurveTo(x + barW, y, x + barW, y + radius);
    ctx.lineTo(x + barW, y + barH);
    ctx.lineTo(x, y + barH);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, x + barW / 2, canvas.height - 8);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 9px DM Sans, sans-serif';
    ctx.fillText(fmtShort(c.value), x + barW / 2, y - 4);
  });
}

/* Gráfico decorativo de login */
function drawLoginChart() {
  const canvas = document.getElementById('login-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  const fakeData = [1800, 2400, 2100, 3200, 2800, 3600, 4100, 3700, 4400, 4200, 4800, 5100, 4900, 5400];
  ctx.clearRect(0, 0, w, h);

  const padTop = 10, padBot = 10, padL = 10, padR = 10;
  const cW = w - padL - padR, cH = h - padTop - padBot;
  const max = Math.max(...fakeData) * 1.1;

  function toX(i) { return padL + (i / (fakeData.length - 1)) * cW; }
  function toY(v) { return padTop + cH - (v / max) * cH; }

  // Fill gradient
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(fakeData[0]));
  for (let i = 1; i < fakeData.length; i++) {
    const cpx = (toX(i - 1) + toX(i)) / 2;
    ctx.bezierCurveTo(cpx, toY(fakeData[i - 1]), cpx, toY(fakeData[i]), toX(i), toY(fakeData[i]));
  }
  const grad = ctx.createLinearGradient(0, padTop, 0, h);
  grad.addColorStop(0, 'rgba(37,99,235,0.3)');
  grad.addColorStop(1, 'rgba(37,99,235,0.02)');
  ctx.lineTo(toX(fakeData.length - 1), h);
  ctx.lineTo(toX(0), h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(fakeData[0]));
  for (let i = 1; i < fakeData.length; i++) {
    const cpx = (toX(i - 1) + toX(i)) / 2;
    ctx.bezierCurveTo(cpx, toY(fakeData[i - 1]), cpx, toY(fakeData[i]), toX(i), toY(fakeData[i]));
  }
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/* ============================================================
   FATURAMENTO
   ============================================================ */
function renderFaturamento() {
  buildFatFiltros();
  renderFatTabela();
}

function buildFatFiltros() {
  const sel = document.getElementById('filter-fat-produto');
  const prods = [...new Set(state.revenues.map(r => r.product))].sort();
  sel.innerHTML = '<option value="">Todos os produtos</option>' +
    prods.map(p => `<option>${p}</option>`).join('');
}

function renderFatTabela() {
  const tbody = document.getElementById('fat-tbody');
  let revs = [...state.revenues];

  const filtProd = document.getElementById('filter-fat-produto')?.value;
  const filtIni  = document.getElementById('filter-fat-data-ini')?.value;
  const filtFim  = document.getElementById('filter-fat-data-fim')?.value;

  if (filtProd) revs = revs.filter(r => r.product === filtProd);
  if (filtIni)  revs = revs.filter(r => r.date >= filtIni);
  if (filtFim)  revs = revs.filter(r => r.date <= filtFim);

  revs.sort((a, b) => b.date.localeCompare(a.date));

  if (!revs.length) {
    tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;color:var(--gray2);padding:2rem">Nenhum lançamento encontrado.</td></tr>`;
    return;
  }

  const s = state.settings;
  tbody.innerHTML = revs.map(r => {
    const c = calcRevenue(r, s);
    return `
      <tr>
        <td><span style="color:var(--gray2);font-size:.75rem">#${r.id}</span></td>
        <td>${fmtDate(r.date)}</td>
        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis">${r.product}</td>
        <td>${fmt(r.grossRevenue)}</td>
        <td>${r.unitsSold}</td>
        <td>${fmt(r.trafficCost)}</td>
        <td style="color:var(--red)">${fmt(c.tax)}</td>
        <td style="color:${c.profit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(c.profit)}</td>
        <td>${c.roas.toFixed(2)}x</td>
        <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis;color:var(--gray)">${r.notes || '—'}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" onclick="editFaturamento(${r.id})" title="Editar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon danger" onclick="deleteFaturamento(${r.id})" title="Excluir">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function clearFatFilters() {
  document.getElementById('filter-fat-produto').value = '';
  document.getElementById('filter-fat-data-ini').value = '';
  document.getElementById('filter-fat-data-fim').value = '';
  renderFatTabela();
}

function calcPreview() {
  const bruto = parseFloat(document.getElementById('fat-bruto')?.value) || 0;
  const trafego = parseFloat(document.getElementById('fat-trafego')?.value) || 0;
  const taxas = parseFloat(document.getElementById('fat-taxas')?.value) || 0;
  const s = state.settings;
  const imposto = bruto * (s.taxPercent / 100);
  const lucro = bruto - trafego - imposto - taxas;
  const roas = trafego > 0 ? bruto / trafego : 0;

  document.getElementById('mp-imposto').textContent = fmt(imposto);
  document.getElementById('mp-lucro').textContent = fmt(lucro);
  document.getElementById('mp-roas').textContent = roas.toFixed(2) + 'x';
}

function saveFaturamento() {
  const data    = document.getElementById('fat-data').value;
  const product = document.getElementById('fat-produto').value.trim();
  const gross   = parseFloat(document.getElementById('fat-bruto').value) || 0;
  const units   = parseInt(document.getElementById('fat-unidades').value) || 0;
  const traffic = parseFloat(document.getElementById('fat-trafego').value) || 0;
  const fees    = parseFloat(document.getElementById('fat-taxas').value) || 0;
  const notes   = document.getElementById('fat-obs').value.trim();
  const eid     = document.getElementById('fat-edit-id').value;

  if (!data || !product || !gross) {
    showToast('Preencha os campos obrigatórios.', 'error');
    return;
  }

  if (eid) {
    const idx = state.revenues.findIndex(r => r.id === parseInt(eid));
    if (idx > -1) {
      state.revenues[idx] = { ...state.revenues[idx], date: data, product, grossRevenue: gross, unitsSold: units, trafficCost: traffic, extraFees: fees, notes };
      logActivity('Faturamento editado', `${fmt(gross)} — ${product}`, 'yellow');
    }
  } else {
    const newId = Math.max(0, ...state.revenues.map(r => r.id)) + 1;
    state.revenues.push({ id: newId, date: data, product, grossRevenue: gross, unitsSold: units, trafficCost: traffic, extraFees: fees, notes });
    logActivity('Faturamento lançado', `${fmt(gross)} — ${product}`, 'green');
  }

  saveState();
  closeModal('modal-fat');
  showToast('Faturamento salvo!');
  buildProdutosList();
  renderFaturamento();
}

function editFaturamento(id) {
  const r = state.revenues.find(r => r.id === id);
  if (!r) return;
  document.getElementById('fat-edit-id').value = id;
  document.getElementById('fat-data').value = r.date;
  document.getElementById('fat-produto').value = r.product;
  document.getElementById('fat-bruto').value = r.grossRevenue;
  document.getElementById('fat-unidades').value = r.unitsSold;
  document.getElementById('fat-trafego').value = r.trafficCost;
  document.getElementById('fat-taxas').value = r.extraFees;
  document.getElementById('fat-obs').value = r.notes || '';
  document.getElementById('modal-fat-title').textContent = 'Editar Faturamento';
  calcPreview();
  openModal('modal-fat');
}

function deleteFaturamento(id) {
  if (!confirm('Deseja excluir este lançamento?')) return;
  const r = state.revenues.find(r => r.id === id);
  state.revenues = state.revenues.filter(r => r.id !== id);
  logActivity('Faturamento excluído', r ? `${fmt(r.grossRevenue)} — ${r.product}` : `#${id}`, 'red');
  saveState();
  showToast('Lançamento excluído.', 'error');
  renderFaturamento();
}

/* ============================================================
   FINANCEIRO
   ============================================================ */
function renderFinanceiro() {
  const s = state.settings;
  const revs = [...state.revenues].sort((a, b) => b.date.localeCompare(a.date));
  const agg = aggregateRevenues(revs);
  const refundsAgg = aggregateRefunds(state.refunds || []);
  const lucroReal = agg.profit - refundsAgg.value - (Number(s.accountingCost) || 0);
  const ticket = agg.units > 0 ? agg.gross / agg.units : 0;
  const roas = agg.traffic > 0 ? agg.gross / agg.traffic : 0;
  const margin = agg.gross > 0 ? (lucroReal / agg.gross) * 100 : 0;

  document.getElementById('fin-summary').innerHTML = [
    { label: 'Total faturado', value: fmt(agg.gross), cls: '' },
    { label: 'Unidades vendidas', value: agg.units.toLocaleString('pt-BR'), cls: '' },
    { label: 'Lucro real', value: fmt(lucroReal), cls: lucroReal >= 0 ? 'green' : 'red' },
    { label: 'Reembolsos', value: fmt(refundsAgg.value), cls: refundsAgg.value > 0 ? 'red' : '' },
    { label: 'Imposto total', value: fmt(agg.tax), cls: 'red' },
    { label: 'Tráfego total', value: fmt(agg.traffic), cls: '' },
    { label: 'Taxas totais', value: fmt(agg.fees), cls: '' },
    { label: 'Contabilidade', value: fmt(s.accountingCost), cls: '' },
    { label: 'Ticket médio', value: fmt(ticket), cls: '' },
    { label: 'ROAS geral', value: roas.toFixed(2) + 'x', cls: '' },
    { label: 'Margem líquida', value: margin.toFixed(1) + '%', cls: margin >= 0 ? 'green' : 'red' }
  ].map(c => `
    <div class="fin-sum-card">
      <div class="fin-sum-label">${c.label}</div>
      <div class="fin-sum-value ${c.cls}">${c.value}</div>
    </div>
  `).join('');

  document.getElementById('fin-tbody').innerHTML = revs.map(r => {
    const c = calcRevenue(r, s);
    return `
      <tr>
        <td style="color:var(--gray2);font-size:.75rem">#${r.id}</td>
        <td>${fmtDate(r.date)}</td>
        <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.product)}</td>
        <td>${fmt(r.grossRevenue)}</td>
        <td>${r.unitsSold}</td>
        <td>${fmt(r.trafficCost)}</td>
        <td style="color:var(--red)">${fmt(c.tax)}</td>
        <td>${fmt(r.extraFees)}</td>
        <td style="color:${c.profit >= 0 ? 'var(--green)' : 'var(--red)'}">${fmt(c.profit)}</td>
        <td style="color:${c.margin >= 0 ? 'var(--green)' : 'var(--red)'}">${c.margin.toFixed(1)}%</td>
        <td style="color:var(--gray);max-width:120px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.notes || '—')}</td>
      </tr>
    `;
  }).join('') || `<tr><td colspan="11" style="text-align:center;color:var(--gray2);padding:2rem">Nenhum dado disponível.</td></tr>`;
}

function exportCSV() {
  const s = state.settings;
  const headers = ['ID','Data','Produto','Faturamento','Unidades','Trafego','Imposto','Taxas','Lucro','Margem','Obs'];
  const rows = state.revenues.map(r => {
    const c = calcRevenue(r, s);
    return [r.id, r.date, `"${r.product}"`, r.grossRevenue.toFixed(2), r.unitsSold,
            r.trafficCost.toFixed(2), c.tax.toFixed(2), r.extraFees.toFixed(2),
            c.profit.toFixed(2), c.margin.toFixed(1), `"${r.notes || ''}"`].join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'modus-creative-financeiro.csv';
  link.click();
  showToast('CSV exportado com sucesso!');
  logActivity('CSV exportado', 'Relatório financeiro completo', 'blue');
}

/* ============================================================
   PRODUTOS
   ============================================================ */
function renderProdutos() {
  const grid = document.getElementById('produtos-grid');
  if (!state.products.length) {
    grid.innerHTML = emptyState('Nenhum produto cadastrado ainda.', 'package');
    return;
  }
  grid.innerHTML = state.products.map(p => {
    const badge = statusBadge(p.status, 'produto');
    return `
      <div class="entity-card">
        <div class="entity-card-header">
          <div>
            <div class="entity-card-title">${p.name}</div>
            <div style="font-size:.75rem;color:var(--gray);margin-top:.2rem">${p.niche}</div>
          </div>
          ${badge}
        </div>
        <div class="entity-card-meta">
          <div class="entity-meta-row"><span class="entity-meta-label">Preço</span><span class="entity-meta-value">${fmt(p.price)}</span></div>
          <div class="entity-meta-row"><span class="entity-meta-label">Responsável</span><span class="entity-meta-value">${p.responsible || '—'}</span></div>
          ${p.obs ? `<div style="font-size:.75rem;color:var(--gray);margin-top:.2rem">${p.obs}</div>` : ''}
        </div>
        <div class="entity-card-footer">
          <div style="display:flex;gap:.5rem;flex-wrap:wrap">
            ${p.salesPage ? `<a href="${p.salesPage}" target="_blank" style="font-size:.72rem;color:var(--blue-l)">Página ↗</a>` : ''}
            ${p.checkout ? `<a href="${p.checkout}" target="_blank" style="font-size:.72rem;color:var(--blue-l)">Checkout ↗</a>` : ''}
          </div>
          <div class="table-actions">
            <button class="btn-icon" onclick="editProduto(${p.id})" title="Editar">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon danger" onclick="deleteProduto(${p.id})" title="Excluir">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function saveProduto() {
  const eid = document.getElementById('prod-edit-id').value;
  const obj = {
    name: document.getElementById('prod-nome').value.trim(),
    niche: document.getElementById('prod-nicho').value.trim(),
    price: parseFloat(document.getElementById('prod-preco').value) || 0,
    status: document.getElementById('prod-status').value,
    salesPage: document.getElementById('prod-pagina').value.trim(),
    checkout: document.getElementById('prod-checkout').value.trim(),
    delivery: document.getElementById('prod-entrega').value.trim(),
    responsible: document.getElementById('prod-responsavel').value.trim(),
    obs: document.getElementById('prod-obs').value.trim()
  };
  if (!obj.name) { showToast('Nome é obrigatório.', 'error'); return; }
  if (eid) {
    const idx = state.products.findIndex(p => p.id === parseInt(eid));
    if (idx > -1) state.products[idx] = { ...state.products[idx], ...obj };
  } else {
    obj.id = Math.max(0, ...state.products.map(p => p.id)) + 1;
    state.products.push(obj);
    logActivity('Produto cadastrado', obj.name, 'blue');
  }
  saveState();
  buildProdutosList();
  closeModal('modal-produto');
  showToast('Produto salvo!');
  renderProdutos();
}

function editProduto(id) {
  const p = state.products.find(p => p.id === id);
  if (!p) return;
  document.getElementById('prod-edit-id').value = id;
  document.getElementById('prod-nome').value = p.name;
  document.getElementById('prod-nicho').value = p.niche;
  document.getElementById('prod-preco').value = p.price;
  document.getElementById('prod-status').value = p.status;
  document.getElementById('prod-pagina').value = p.salesPage;
  document.getElementById('prod-checkout').value = p.checkout;
  document.getElementById('prod-entrega').value = p.delivery;
  document.getElementById('prod-responsavel').value = p.responsible;
  document.getElementById('prod-obs').value = p.obs;
  openModal('modal-produto');
}

function deleteProduto(id) {
  if (!confirm('Deseja excluir este produto?')) return;
  const p = state.products.find(p => p.id === id);
  state.products = state.products.filter(p => p.id !== id);
  logActivity('Produto excluído', p?.name || `#${id}`, 'red');
  saveState();
  buildProdutosList();
  showToast('Produto excluído.', 'error');
  renderProdutos();
}

/* ============================================================
   CLIENTES
   ============================================================ */
function renderClientes() {
  const tbody = document.getElementById('clientes-tbody');
  let clients = [...state.clients];
  const nome = document.getElementById('filter-cliente-nome')?.value.toLowerCase() || '';
  const status = document.getElementById('filter-cliente-status')?.value || '';
  if (nome) clients = clients.filter(c => c.name.toLowerCase().includes(nome) || c.email.toLowerCase().includes(nome));
  if (status) clients = clients.filter(c => c.status === status);

  if (!clients.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--gray2);padding:2rem">Nenhum cliente encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = clients.map(c => {
    const badge = statusBadge(c.status, 'cliente');
    return `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:.65rem">
            <div class="entity-avatar ${['Ativo','Novo'].includes(c.status) ? 'blue' : 'orange'}" style="width:32px;height:32px;font-size:.65rem">${c.name.charAt(0)}</div>
            <div>
              <div style="font-weight:500">${c.name}</div>
              ${c.phone ? `<div style="font-size:.72rem;color:var(--gray2)">${c.phone}</div>` : ''}
            </div>
          </div>
        </td>
        <td style="color:var(--gray)">${c.email}</td>
        <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis">${c.product}</td>
        <td>${fmt(c.value)}</td>
        <td>${fmtDate(c.date)}</td>
        <td>${badge}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" onclick="editCliente(${c.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon danger" onclick="deleteCliente(${c.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function saveCliente() {
  const eid = document.getElementById('cli-edit-id').value;
  const obj = {
    name: document.getElementById('cli-nome').value.trim(),
    email: document.getElementById('cli-email').value.trim(),
    phone: document.getElementById('cli-telefone').value.trim(),
    product: document.getElementById('cli-produto').value.trim(),
    value: parseFloat(document.getElementById('cli-valor').value) || 0,
    date: document.getElementById('cli-data').value,
    status: document.getElementById('cli-status').value,
    obs: document.getElementById('cli-obs').value.trim()
  };
  if (!obj.name) { showToast('Nome é obrigatório.', 'error'); return; }
  if (eid) {
    const idx = state.clients.findIndex(c => c.id === parseInt(eid));
    if (idx > -1) state.clients[idx] = { ...state.clients[idx], ...obj };
  } else {
    obj.id = Math.max(0, ...state.clients.map(c => c.id)) + 1;
    state.clients.push(obj);
    logActivity('Cliente cadastrado', obj.name, 'green');
  }
  saveState();
  closeModal('modal-cliente');
  showToast('Cliente salvo!');
  renderClientes();
}

function editCliente(id) {
  const c = state.clients.find(c => c.id === id);
  if (!c) return;
  document.getElementById('cli-edit-id').value = id;
  document.getElementById('cli-nome').value = c.name;
  document.getElementById('cli-email').value = c.email;
  document.getElementById('cli-telefone').value = c.phone;
  document.getElementById('cli-produto').value = c.product;
  document.getElementById('cli-valor').value = c.value;
  document.getElementById('cli-data').value = c.date;
  document.getElementById('cli-status').value = c.status;
  document.getElementById('cli-obs').value = c.obs;
  openModal('modal-cliente');
}

function deleteCliente(id) {
  if (!confirm('Deseja excluir este cliente?')) return;
  state.clients = state.clients.filter(c => c.id !== id);
  saveState();
  showToast('Cliente removido.', 'error');
  renderClientes();
}

/* ============================================================
   TRÁFEGO
   ============================================================ */
function renderTrafego() {
  const trafs = [...state.traffic].sort((a, b) => b.date.localeCompare(a.date));
  const totalInvest = trafs.reduce((s, t) => s + t.invested, 0);
  const totalRec    = trafs.reduce((s, t) => s + t.revenue, 0);
  const totalROAS   = totalInvest > 0 ? totalRec / totalInvest : 0;
  const totalROI    = totalInvest > 0 ? ((totalRec - totalInvest) / totalInvest) * 100 : 0;

  document.getElementById('trafego-kpis').innerHTML = [
    { label: 'Investimento total', val: fmt(totalInvest), color: 'blue' },
    { label: 'Receita atribuída', val: fmt(totalRec), color: 'green' },
    { label: 'ROAS', val: totalROAS.toFixed(2) + 'x', color: 'cyan' },
    { label: 'ROI', val: totalROI.toFixed(1) + '%', color: totalROI >= 0 ? 'green' : 'red' }
  ].map(k => `
    <div class="kpi-card ${k.color}">
      <div class="kpi-top"><span class="kpi-label">${k.label}</span></div>
      <div class="kpi-value">${k.val}</div>
    </div>
  `).join('');

  document.getElementById('trafego-tbody').innerHTML = trafs.map(t => {
    const roas = t.invested > 0 ? t.revenue / t.invested : 0;
    const roi = t.invested > 0 ? ((t.revenue - t.invested) / t.invested) * 100 : 0;
    const resBadge = statusBadge(t.result, 'resultado');
    return `
      <tr>
        <td>${fmtDate(t.date)}</td>
        <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis">${t.product}</td>
        <td>${t.platform}</td>
        <td style="max-width:140px;overflow:hidden;text-overflow:ellipsis">${t.campaign}</td>
        <td>${fmt(t.invested)}</td>
        <td>${fmt(t.revenue)}</td>
        <td style="color:${roas >= 3 ? 'var(--green)' : roas >= 2 ? 'var(--yellow)' : 'var(--red)'}">${roas.toFixed(2)}x</td>
        <td style="color:${roi >= 0 ? 'var(--green)' : 'var(--red)'}">${roi.toFixed(1)}%</td>
        <td>${resBadge}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" onclick="editTrafego(${t.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon danger" onclick="deleteTrafego(${t.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('') || `<tr><td colspan="10" style="text-align:center;color:var(--gray2);padding:2rem">Nenhuma campanha registrada.</td></tr>`;
}

function saveTrafego() {
  const eid = document.getElementById('traf-edit-id').value;
  const obj = {
    date: document.getElementById('traf-data').value,
    product: document.getElementById('traf-produto').value.trim(),
    platform: document.getElementById('traf-plataforma').value,
    campaign: document.getElementById('traf-campanha').value.trim(),
    invested: parseFloat(document.getElementById('traf-investido').value) || 0,
    revenue: parseFloat(document.getElementById('traf-receita').value) || 0,
    result: document.getElementById('traf-resultado').value,
    obs: document.getElementById('traf-obs').value.trim()
  };
  if (eid) {
    const idx = state.traffic.findIndex(t => t.id === parseInt(eid));
    if (idx > -1) state.traffic[idx] = { ...state.traffic[idx], ...obj };
  } else {
    obj.id = Math.max(0, ...state.traffic.map(t => t.id)) + 1;
    state.traffic.push(obj);
    logActivity('Campanha registrada', `${obj.platform} — ${obj.campaign || obj.product}`, 'blue');
  }
  saveState();
  closeModal('modal-trafego');
  showToast('Campanha salva!');
  renderTrafego();
}

function editTrafego(id) {
  const t = state.traffic.find(t => t.id === id);
  if (!t) return;
  document.getElementById('traf-edit-id').value = id;
  document.getElementById('traf-data').value = t.date;
  document.getElementById('traf-produto').value = t.product;
  document.getElementById('traf-plataforma').value = t.platform;
  document.getElementById('traf-campanha').value = t.campaign;
  document.getElementById('traf-investido').value = t.invested;
  document.getElementById('traf-receita').value = t.revenue;
  document.getElementById('traf-resultado').value = t.result;
  document.getElementById('traf-obs').value = t.obs;
  openModal('modal-trafego');
}

function deleteTrafego(id) {
  if (!confirm('Excluir campanha?')) return;
  state.traffic = state.traffic.filter(t => t.id !== id);
  saveState();
  showToast('Campanha excluída.', 'error');
  renderTrafego();
}

/* ============================================================
   CRIATIVOS
   ============================================================ */
function renderCriativos() {
  const today = new Date().toISOString().split('T')[0];
  const mes = new Date().getMonth();
  const ano = new Date().getFullYear();
  const visibleCreatives = getVisibleCreatives();

  const feitos = visibleCreatives.filter(c => {
    if (!c.date) return false;
    const d = new Date(c.date);
    return d.getMonth() === mes && d.getFullYear() === ano;
  }).length;
  const emTeste = visibleCreatives.filter(c => c.status === 'Em teste').length;
  const vencedores = visibleCreatives.filter(c => c.status === 'Vencedor').length;
  const total = visibleCreatives.length;

  document.getElementById('criativos-kpis').innerHTML = [
    { label: 'Total criativos', val: total, color: 'blue' },
    { label: 'Em teste', val: emTeste, color: 'yellow' },
    { label: 'Vencedores', val: vencedores, color: 'green' },
    { label: 'Pendentes', val: visibleCreatives.filter(c => c.status === 'Pendente').length, color: 'red' }
  ].map(k => `
    <div class="kpi-card ${k.color}">
      <div class="kpi-top"><span class="kpi-label">${k.label}</span></div>
      <div class="kpi-value">${k.val}</div>
    </div>
  `).join('');

  const grid = document.getElementById('criativos-grid');
  if (!visibleCreatives.length) {
    grid.innerHTML = emptyState('Nenhum criativo cadastrado.', 'star');
    return;
  }

  grid.innerHTML = visibleCreatives.map(c => {
    const badge = statusBadge(c.status, 'criativo');
    const typeBadge = `<span class="badge gray">${c.type}</span>`;
    return `
      <div class="entity-card">
        <div class="entity-card-header">
          <div>
            <div class="entity-card-title">${c.product}</div>
            <div style="font-size:.72rem;color:var(--gray);margin-top:.2rem">${c.format} · ${c.quantity} un.</div>
          </div>
          ${badge}
        </div>
        <div class="entity-card-meta">
          <div class="entity-meta-row"><span class="entity-meta-label">Tipo</span><span class="entity-meta-value">${c.type}</span></div>
          <div class="entity-meta-row"><span class="entity-meta-label">Responsável</span><span class="entity-meta-value">${c.responsible || '—'}</span></div>
          ${c.obs ? `<div style="font-size:.75rem;color:var(--gray);margin-top:.2rem">${c.obs}</div>` : ''}
        </div>
        <div class="entity-card-footer">
          ${c.link ? `<a href="${c.link}" target="_blank" style="font-size:.72rem;color:var(--blue-l)">Ver arquivo ↗</a>` : '<span></span>'}
          <div class="table-actions">
            <button class="btn-icon" onclick="editCriativo(${c.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon danger" onclick="deleteCriativo(${c.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function getVisibleCreatives() {
  const creatives = state.creatives || [];
  if (currentUser?.role === 'owner') return creatives;
  if (currentUser?.role === 'sites_image') return creatives.filter(c => ['Imagem', 'Mockup', 'Banner'].includes(c.type));
  if (currentUser?.role === 'video_creatives') return creatives.filter(c => c.type === 'Vídeo');
  return [];
}

function saveCriativo() {
  const eid = document.getElementById('cri-edit-id').value;
  const obj = {
    product: document.getElementById('cri-produto').value.trim(),
    type: document.getElementById('cri-tipo').value,
    format: document.getElementById('cri-formato').value.trim(),
    quantity: parseInt(document.getElementById('cri-quantidade').value) || 1,
    link: document.getElementById('cri-link').value.trim(),
    responsible: document.getElementById('cri-responsavel').value.trim(),
    status: document.getElementById('cri-status').value,
    obs: document.getElementById('cri-obs').value.trim(),
    date: new Date().toISOString().split('T')[0]
  };
  if (eid) {
    const idx = state.creatives.findIndex(c => c.id === parseInt(eid));
    if (idx > -1) state.creatives[idx] = { ...state.creatives[idx], ...obj };
  } else {
    obj.id = Math.max(0, ...state.creatives.map(c => c.id)) + 1;
    state.creatives.push(obj);
    logActivity('Criativo adicionado', `${obj.type} — ${obj.product}`, 'purple');
  }
  saveState();
  closeModal('modal-criativo');
  showToast('Criativo salvo!');
  renderCriativos();
}

function editCriativo(id) {
  const c = state.creatives.find(c => c.id === id);
  if (!c) return;
  document.getElementById('cri-edit-id').value = id;
  document.getElementById('cri-produto').value = c.product;
  document.getElementById('cri-tipo').value = c.type;
  document.getElementById('cri-formato').value = c.format;
  document.getElementById('cri-quantidade').value = c.quantity;
  document.getElementById('cri-link').value = c.link;
  document.getElementById('cri-responsavel').value = c.responsible;
  document.getElementById('cri-status').value = c.status;
  document.getElementById('cri-obs').value = c.obs;
  openModal('modal-criativo');
}

function deleteCriativo(id) {
  if (!confirm('Excluir criativo?')) return;
  state.creatives = state.creatives.filter(c => c.id !== id);
  saveState();
  showToast('Criativo excluído.', 'error');
  renderCriativos();
}

/* ============================================================
   SITES & ENTREGÁVEIS
   ============================================================ */
function renderSites() {
  const alertsBar = document.getElementById('sites-alerts');
  const problemas = state.websites.filter(w =>
    ['Fora do ar', 'Em manutenção', 'Precisa ajustar'].includes(w.statusSite) ||
    ['Fora do ar', 'Precisa ajustar'].includes(w.statusCheckout) ||
    ['Fora do ar', 'Precisa ajustar'].includes(w.statusEntrega)
  );

  alertsBar.innerHTML = problemas.length ? problemas.map(w => `
    <div class="alert-chip">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      ${w.product} — ${w.problema || 'Verificar'}
    </div>
  `).join('') : '';

  document.getElementById('sites-tbody').innerHTML = state.websites.map(w => `
    <tr>
      <td style="font-weight:500">${w.product}</td>
      <td>${w.pagina ? `<a href="${w.pagina}" target="_blank" style="color:var(--blue-l);font-size:.78rem">Link ↗</a>` : '—'}</td>
      <td>${w.checkout ? `<a href="${w.checkout}" target="_blank" style="color:var(--blue-l);font-size:.78rem">Link ↗</a>` : '—'}</td>
      <td>${w.entrega ? `<a href="${w.entrega}" target="_blank" style="color:var(--blue-l);font-size:.78rem">Link ↗</a>` : '—'}</td>
      <td>${statusBadge(w.statusSite, 'site')}</td>
      <td>${statusBadge(w.statusCheckout, 'site')}</td>
      <td>${statusBadge(w.statusEntrega, 'site')}</td>
      <td style="color:var(--gray2);font-size:.78rem">${fmtDate(w.updated)}</td>
      <td>
        <div class="table-actions">
          <button class="btn-icon" onclick="editSite(${w.id})">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button class="btn-icon danger" onclick="deleteSite(${w.id})">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="9" style="text-align:center;color:var(--gray2);padding:2rem">Nenhum site cadastrado.</td></tr>`;
}

function saveSite() {
  const eid = document.getElementById('site-edit-id').value;
  const obj = {
    product: document.getElementById('site-produto').value.trim(),
    pagina: document.getElementById('site-pagina').value.trim(),
    checkout: document.getElementById('site-checkout').value.trim(),
    entrega: document.getElementById('site-entrega').value.trim(),
    statusSite: document.getElementById('site-status-site').value,
    statusCheckout: document.getElementById('site-status-checkout').value,
    statusEntrega: document.getElementById('site-status-entrega').value,
    problema: document.getElementById('site-problema').value.trim(),
    updated: new Date().toISOString().split('T')[0]
  };
  if (eid) {
    const idx = state.websites.findIndex(w => w.id === parseInt(eid));
    if (idx > -1) state.websites[idx] = { ...state.websites[idx], ...obj };
    logActivity('Site atualizado', obj.product, 'blue');
  } else {
    obj.id = Math.max(0, ...state.websites.map(w => w.id)) + 1;
    state.websites.push(obj);
    logActivity('Site cadastrado', obj.product, 'blue');
  }
  saveState();
  closeModal('modal-site');
  showToast('Site salvo!');
  renderSites();
}

function editSite(id) {
  const w = state.websites.find(w => w.id === id);
  if (!w) return;
  document.getElementById('site-edit-id').value = id;
  document.getElementById('site-produto').value = w.product;
  document.getElementById('site-pagina').value = w.pagina;
  document.getElementById('site-checkout').value = w.checkout;
  document.getElementById('site-entrega').value = w.entrega;
  document.getElementById('site-status-site').value = w.statusSite;
  document.getElementById('site-status-checkout').value = w.statusCheckout;
  document.getElementById('site-status-entrega').value = w.statusEntrega;
  document.getElementById('site-problema').value = w.problema;
  openModal('modal-site');
}

function deleteSite(id) {
  if (!confirm('Excluir site?')) return;
  state.websites = state.websites.filter(w => w.id !== id);
  saveState();
  showToast('Registro excluído.', 'error');
  renderSites();
}

/* ============================================================
   FUNCIONÁRIOS
   ============================================================ */
function renderFuncionarios() {
  const grid = document.getElementById('funcionarios-grid');
  if (!state.employees.length) {
    grid.innerHTML = emptyState('Nenhum funcionário cadastrado.', 'user');
    return;
  }
  const avatarColors = { 'Líder Superior': 'blue', 'Sites e Entregáveis': 'purple', 'Criativos': 'orange', 'Visualizador': 'green' };
  grid.innerHTML = state.employees.map(e => {
    const color = avatarColors[e.permission] || 'blue';
    const statusBdg = statusBadge(e.status, 'func');
    const permBdg = `<span class="badge blue">${e.permission}</span>`;
    return `
      <div class="entity-card">
        <div class="entity-card-header">
          <div style="display:flex;align-items:center;gap:.75rem">
            <div class="entity-avatar ${color}">${e.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
            <div>
              <div class="entity-card-title">${e.name}</div>
              <div style="font-size:.75rem;color:var(--gray);margin-top:.1rem">${e.role}</div>
            </div>
          </div>
          ${statusBdg}
        </div>
        <div class="entity-card-meta">
          <div class="entity-meta-row"><span class="entity-meta-label">E-mail</span><span class="entity-meta-value" style="font-size:.78rem">${e.email}</span></div>
          <div class="entity-meta-row"><span class="entity-meta-label">Permissão</span>${permBdg}</div>
        </div>
        <div class="entity-card-footer">
          <span style="font-size:.7rem;color:var(--gray2)">Senha: ••••••</span>
          <div class="table-actions">
            <button class="btn-icon" onclick="editFuncionario(${e.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
            </button>
            <button class="btn-icon danger" onclick="deleteFuncionario(${e.id})">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function saveFuncionario() {
  const eid = document.getElementById('func-edit-id').value;
  const obj = {
    name: document.getElementById('func-nome').value.trim(),
    role: document.getElementById('func-funcao').value.trim(),
    email: document.getElementById('func-email').value.trim(),
    password: document.getElementById('func-senha').value || '***', // Em produção: NUNCA salvar senha em texto puro
    permission: document.getElementById('func-permissao').value,
    status: document.getElementById('func-status').value
  };
  if (!obj.name) { showToast('Nome é obrigatório.', 'error'); return; }
  if (eid) {
    const idx = state.employees.findIndex(e => e.id === parseInt(eid));
    if (idx > -1) state.employees[idx] = { ...state.employees[idx], ...obj };
  } else {
    obj.id = Math.max(0, ...state.employees.map(e => e.id)) + 1;
    state.employees.push(obj);
    logActivity('Funcionário cadastrado', obj.name, 'blue');
  }
  saveState();
  closeModal('modal-funcionario');
  showToast('Funcionário salvo!');
  renderFuncionarios();
}

function editFuncionario(id) {
  const e = state.employees.find(e => e.id === id);
  if (!e) return;
  document.getElementById('func-edit-id').value = id;
  document.getElementById('func-nome').value = e.name;
  document.getElementById('func-funcao').value = e.role;
  document.getElementById('func-email').value = e.email;
  document.getElementById('func-senha').value = '';
  document.getElementById('func-permissao').value = e.permission;
  document.getElementById('func-status').value = e.status;
  openModal('modal-funcionario');
}

function deleteFuncionario(id) {
  if (!confirm('Excluir funcionário?')) return;
  state.employees = state.employees.filter(e => e.id !== id);
  saveState();
  showToast('Funcionário removido.', 'error');
  renderFuncionarios();
}

/* ============================================================
   METAS
   ============================================================ */
function renderMetas() {
  const grid = document.getElementById('metas-grid');
  const s = state.settings;
  const monthRevs = getMonthRevenues();
  const agg = aggregateRevenues(monthRevs);

  if (!state.goals.length) {
    grid.innerHTML = emptyState('Nenhuma meta cadastrada.', 'target');
    return;
  }

  grid.innerHTML = state.goals.map(m => {
    let current = 0;
    if (m.type === 'Faturamento mensal') current = agg.gross;
    else if (m.type === 'Lucro mensal') current = agg.profit;
    else if (m.type === 'ROAS') current = agg.traffic > 0 ? agg.gross / agg.traffic : 0;
    else if (m.type === 'Criativos') current = state.creatives.length;

    const pct = m.value > 0 ? Math.min((current / m.value) * 100, 100) : 0;
    const badge = statusBadge(m.status, 'meta');
    const isMonetary = ['Faturamento mensal', 'Lucro mensal', 'Meta por produto', 'Tráfego'].includes(m.type);

    return `
      <div class="meta-card">
        <div class="meta-card-header">
          <div>
            <div class="meta-card-title">${m.type}</div>
            <div class="meta-card-period">${m.period}${m.product ? ` · ${m.product}` : ''}</div>
          </div>
          ${badge}
        </div>
        <div class="meta-progress-bar">
          <div class="meta-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="meta-numbers">
          <div><div class="meta-num-label">Atual</div><div class="meta-num-val">${isMonetary ? fmt(current) : current.toFixed(2)}</div></div>
          <div><div class="meta-num-label">Meta</div><div class="meta-num-val">${isMonetary ? fmt(m.value) : m.value}</div></div>
          <div><div class="meta-num-label">Progresso</div><div class="meta-num-val" style="color:${pct >= 100 ? 'var(--green)' : pct >= 70 ? 'var(--yellow)' : 'var(--red)'}">${pct.toFixed(1)}%</div></div>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:.75rem;gap:.5rem">
          <button class="btn-icon" onclick="editMeta(${m.id})">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button class="btn-icon danger" onclick="deleteMeta(${m.id})">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function saveMeta() {
  const eid = document.getElementById('meta-edit-id').value;
  const obj = {
    type: document.getElementById('meta-tipo').value,
    value: parseFloat(document.getElementById('meta-valor').value) || 0,
    period: document.getElementById('meta-periodo').value.trim(),
    product: document.getElementById('meta-produto').value.trim(),
    startDate: document.getElementById('meta-ini').value,
    endDate: document.getElementById('meta-fim').value,
    status: document.getElementById('meta-status').value
  };
  if (eid) {
    const idx = state.goals.findIndex(g => g.id === parseInt(eid));
    if (idx > -1) state.goals[idx] = { ...state.goals[idx], ...obj };
  } else {
    obj.id = Math.max(0, ...state.goals.map(g => g.id)) + 1;
    state.goals.push(obj);
    logActivity('Meta criada', `${obj.type} — ${obj.period}`, 'yellow');
  }
  saveState();
  closeModal('modal-meta');
  showToast('Meta salva!');
  renderMetas();
}

function editMeta(id) {
  const m = state.goals.find(g => g.id === id);
  if (!m) return;
  document.getElementById('meta-edit-id').value = id;
  document.getElementById('meta-tipo').value = m.type;
  document.getElementById('meta-valor').value = m.value;
  document.getElementById('meta-periodo').value = m.period;
  document.getElementById('meta-produto').value = m.product;
  document.getElementById('meta-ini').value = m.startDate;
  document.getElementById('meta-fim').value = m.endDate;
  document.getElementById('meta-status').value = m.status;
  openModal('modal-meta');
}

function deleteMeta(id) {
  if (!confirm('Excluir meta?')) return;
  state.goals = state.goals.filter(g => g.id !== id);
  saveState();
  showToast('Meta excluída.', 'error');
  renderMetas();
}

/* ============================================================
   COMENTÁRIOS
   ============================================================ */
function renderComentarios() {
  const grid = document.getElementById('comments-grid');
  const prioClass = { 'Baixa': 'prio-baixa', 'Média': 'prio-media', 'Alta': 'prio-alta', 'Urgente': 'prio-urgente' };
  const prioBadge = { 'Baixa': 'gray', 'Média': 'blue', 'Alta': 'yellow', 'Urgente': 'red' };

  if (!state.comments.length) {
    grid.innerHTML = emptyState('Nenhum comentário registrado.', 'message');
    return;
  }

  const sorted = [...state.comments].reverse();
  grid.innerHTML = sorted.map(c => `
    <div class="comment-card ${prioClass[c.priority] || ''}">
      <div class="comment-header">
        <div class="comment-author">
          <div class="comment-author-avatar">${c.initials || c.author.charAt(0)}</div>
          <div>
            <div class="comment-author-name">${c.author}</div>
            <div class="comment-author-time">${fmtDate(c.date)}</div>
          </div>
        </div>
        <span class="badge ${prioBadge[c.priority] || 'gray'}">${c.priority}</span>
      </div>
      <div class="comment-text">${c.text}</div>
      <div class="comment-footer">
        <span class="badge gray">${c.area}</span>
        <button class="btn-icon danger" onclick="deleteComentario(${c.id})">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        </button>
      </div>
    </div>
  `).join('');
}

function saveComentario() {
  const texto = document.getElementById('com-texto').value.trim();
  if (!texto) { showToast('Escreva o comentário.', 'error'); return; }
  const obj = {
    id: Math.max(0, ...state.comments.map(c => c.id)) + 1,
    date: new Date().toISOString().split('T')[0],
    author: currentUser?.nome || 'Usuário',
    initials: currentUser?.initials || 'U',
    area: document.getElementById('com-area').value,
    text: texto,
    priority: document.getElementById('com-prioridade').value
  };
  state.comments.push(obj);
  logActivity('Comentário publicado', `${obj.area} — ${obj.priority}`, 'blue');
  saveState();
  closeModal('modal-comentario');
  showToast('Comentário publicado!');
  renderComentarios();
}

function deleteComentario(id) {
  if (!confirm('Excluir comentário?')) return;
  state.comments = state.comments.filter(c => c.id !== id);
  saveState();
  showToast('Comentário excluído.', 'error');
  renderComentarios();
}

/* ============================================================
   CONFIGURAÇÕES
   ============================================================ */

/* ============================================================
   REEMBOLSOS
   ============================================================ */
function renderReembolsos() {
  const refunds = [...(state.refunds || [])].sort((a, b) => b.date.localeCompare(a.date));
  const monthAgg = aggregateRefunds(getMonthRefunds());
  const totalAgg = aggregateRefunds(refunds);
  const monthGross = aggregateRevenues(getMonthRevenues()).gross;
  const taxa = monthGross > 0 ? (monthAgg.value / monthGross) * 100 : 0;
  const topProduct = Object.entries(monthAgg.byProduct).sort((a,b) => b[1] - a[1])[0];
  const avg = totalAgg.count ? totalAgg.value / totalAgg.count : 0;

  document.getElementById('refund-summary').innerHTML = [
    { label: 'Reembolsado no mês', value: fmt(monthAgg.value), cls: monthAgg.value > 0 ? 'red' : '' },
    { label: 'Qtd. de reembolsos', value: monthAgg.count, cls: '' },
    { label: 'Ticket médio', value: fmt(avg), cls: '' },
    { label: 'Pendentes', value: monthAgg.pending, cls: monthAgg.pending ? 'yellow' : 'green' },
    { label: 'Taxa de reembolso', value: taxa.toFixed(2) + '%', cls: taxa > 5 ? 'red' : '' },
    { label: 'Produto crítico', value: topProduct ? topProduct[0] : '—', cls: '' }
  ].map(c => `
    <div class="fin-sum-card">
      <div class="fin-sum-label">${c.label}</div>
      <div class="fin-sum-value ${c.cls}">${c.value}</div>
    </div>
  `).join('');

  document.getElementById('refunds-tbody').innerHTML = refunds.map(r => `
    <tr>
      <td style="color:var(--gray2);font-size:.75rem">#${r.id}</td>
      <td>${fmtDate(r.date)}</td>
      <td>${escapeHtml(r.client || '—')}</td>
      <td style="max-width:170px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.product || '—')}</td>
      <td style="color:var(--red)">${fmt(r.value)}</td>
      <td>${escapeHtml(r.reason || '—')}</td>
      <td>${statusBadge(r.status)}</td>
      <td>${escapeHtml(r.responsible || '—')}</td>
      <td style="color:var(--gray);max-width:120px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.obs || '—')}</td>
      <td>
        <div class="table-actions">
          <button class="btn-icon" onclick="editRefund(${r.id})">${svgIcon('edit')}</button>
          <button class="btn-icon danger" onclick="deleteRefund(${r.id})">${svgIcon('trash')}</button>
        </div>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="10" style="text-align:center;color:var(--gray2);padding:2rem">Nenhum reembolso registrado.</td></tr>`;
}

function saveRefund() {
  const id = document.getElementById('refund-edit-id').value;
  const date = document.getElementById('refund-data').value;
  const value = parseFloat(document.getElementById('refund-valor').value) || 0;
  const client = document.getElementById('refund-cliente').value.trim();
  const product = document.getElementById('refund-produto').value.trim();
  const reason = document.getElementById('refund-motivo').value;
  const status = document.getElementById('refund-status').value;
  const responsible = document.getElementById('refund-responsavel').value.trim() || getCurrentEmployeeName();
  const obs = document.getElementById('refund-obs').value.trim();

  if (!date || !value) {
    showToast('Informe data e valor do reembolso.', 'error');
    return;
  }

  if (id) {
    const idx = state.refunds.findIndex(r => r.id === parseInt(id));
    if (idx > -1) {
      state.refunds[idx] = { ...state.refunds[idx], date, client, product, value, reason, status, responsible, obs };
      logActivity('Reembolso editado', `${fmt(value)} — ${client || product || 'sem cliente'}`, 'yellow');
    }
  } else {
    const newId = Math.max(0, ...(state.refunds || []).map(r => r.id)) + 1;
    state.refunds.push({ id: newId, date, client, product, value, reason, status, responsible, obs });
    logActivity('Reembolso registrado', `${fmt(value)} — ${client || product || 'sem cliente'}`, 'red');
  }

  saveState();
  closeModal('modal-reembolso');
  showToast('Reembolso salvo!');
  renderReembolsos();
}

function editRefund(id) {
  const r = state.refunds.find(x => x.id === id);
  if (!r) return;
  document.getElementById('modal-reembolso-title').textContent = 'Editar Reembolso';
  setIfExists('refund-edit-id', r.id);
  setIfExists('refund-data', r.date);
  setIfExists('refund-valor', r.value);
  setIfExists('refund-cliente', r.client);
  setIfExists('refund-produto', r.product);
  setIfExists('refund-motivo', r.reason);
  setIfExists('refund-status', r.status);
  setIfExists('refund-responsavel', r.responsible);
  setIfExists('refund-obs', r.obs);
  openModal('modal-reembolso');
}

function deleteRefund(id) {
  const r = state.refunds.find(x => x.id === id);
  if (!r) return;
  if (!confirm(`Excluir reembolso de ${fmt(r.value)}?`)) return;
  state.refunds = state.refunds.filter(x => x.id !== id);
  saveState();
  logActivity('Reembolso excluído', `${fmt(r.value)} — ${r.client || r.product || 'sem cliente'}`, 'red');
  showToast('Reembolso excluído.');
  renderReembolsos();
}

/* ============================================================
   PONTO
   ============================================================ */
function renderPonto() {
  if (clockInterval) clearInterval(clockInterval);
  updateClockUI();
  clockInterval = setInterval(updateClockUI, 1000);
}

function updateClockUI() {
  const today = getDateBR();
  const active = state.activeClock;
  const statusBadge = document.getElementById('clock-status-badge');
  const timer = document.getElementById('clock-timer');
  const subtitle = document.getElementById('clock-subtitle');
  const label = document.getElementById('clock-today-label');
  const circle = document.getElementById('clock-circle');

  if (label) label.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

  let workedSeconds = 0;
  if (active) workedSeconds = Math.floor(getClockWorkedMs(active) / 1000);
  timer.textContent = secondsToClock(workedSeconds);

  const isPaused = active?.status === 'paused';
  const status = !active ? 'Fora de expediente' : isPaused ? 'Em pausa' : 'Ponto em andamento';
  statusBadge.textContent = status;
  statusBadge.className = `ponto-status ${!active ? 'off' : isPaused ? 'pause' : 'on'}`;
  circle.className = `clock-circle ${!active ? '' : isPaused ? 'paused' : 'running'}`;
  subtitle.textContent = !active ? 'Horas de hoje' : isPaused ? 'Ponto pausado' : 'Horas em andamento';

  document.getElementById('btn-clock-start').classList.toggle('hidden', !!active);
  document.getElementById('btn-clock-pause').classList.toggle('hidden', !active || isPaused);
  document.getElementById('btn-clock-resume').classList.toggle('hidden', !active || !isPaused);
  document.getElementById('btn-clock-end').classList.toggle('hidden', !active);

  const todayRecord = (state.timeClock || []).find(r => r.date === today && r.employeeName === getCurrentEmployeeName());
  const breakMinutes = active ? Math.round((active.breaks || []).reduce((acc,b) => {
    const end = b.endAt ? new Date(b.endAt).getTime() : Date.now();
    return acc + Math.max(0, end - new Date(b.startAt).getTime());
  }, 0) / 60000) : getClockBreakMinutes(todayRecord || {});

  const totalMin = active ? Math.floor(workedSeconds / 60) : (todayRecord?.totalWorkedMinutes || 0);
  document.getElementById('clock-today-summary').innerHTML = [
    { label: 'Entrada', value: active ? getTimeHHMM(active.startedAt) : (todayRecord?.startTime || '--:--') },
    { label: 'Saída', value: todayRecord?.endTime || '--:--' },
    { label: 'Pausas', value: minutesToHHMM(breakMinutes) },
    { label: 'Total', value: minutesToHHMM(totalMin) }
  ].map(i => `<div class="ponto-mini"><span>${i.label}</span><strong>${i.value}</strong></div>`).join('');

  renderTeamClock();
  renderClockHistory();
  renderClockAdjustments();
}

function askClockConfirm(title, text, callback, showNote = false) {
  pendingClockAction = callback;
  document.getElementById('clock-confirm-title').textContent = title;
  document.getElementById('clock-confirm-text').textContent = text;
  document.getElementById('clock-confirm-note').value = '';
  document.getElementById('clock-note-wrap').classList.toggle('hidden', !showNote);
  document.getElementById('clock-confirm-action').onclick = () => {
    const note = document.getElementById('clock-confirm-note').value.trim();
    closeModal('modal-clock-confirm');
    if (typeof pendingClockAction === 'function') pendingClockAction(note);
    pendingClockAction = null;
  };
  openModal('modal-clock-confirm');
}

function askStartClock() {
  askClockConfirm('Iniciar ponto', `Tem certeza que deseja iniciar seu ponto agora? Horário: ${getTimeHHMM()}`, startClock);
}

function askEndClock() {
  askClockConfirm('Encerrar ponto', `Tem certeza que deseja encerrar seu ponto? Tempo atual: ${secondsToClock(Math.floor(getClockWorkedMs() / 1000))}`, endClock, true);
}

function askPauseClock() {
  askClockConfirm('Pausar ponto', 'Deseja iniciar uma pausa agora?', pauseClock);
}

function askResumeClock() {
  askClockConfirm('Retomar ponto', 'Deseja encerrar a pausa e retomar sua jornada?', resumeClock);
}

function startClock() {
  if (state.activeClock) return showToast('Já existe um ponto em andamento.', 'error');
  state.activeClock = {
    employeeId: getCurrentEmployeeId(),
    employeeName: getCurrentEmployeeName(),
    startedAt: new Date().toISOString(),
    status: 'running',
    breaks: []
  };
  saveState();
  logActivity('Ponto iniciado', `${state.activeClock.employeeName} iniciou às ${getTimeHHMM(state.activeClock.startedAt)}`, 'green');
  showToast('Ponto iniciado!');
  updateClockUI();
}

function pauseClock() {
  if (!state.activeClock || state.activeClock.status === 'paused') return;
  state.activeClock.status = 'paused';
  state.activeClock.breaks.push({ startAt: new Date().toISOString(), reason: 'Pausa' });
  saveState();
  logActivity('Ponto pausado', `${state.activeClock.employeeName} iniciou pausa às ${getTimeHHMM()}`, 'yellow');
  showToast('Pausa iniciada.');
  updateClockUI();
}

function resumeClock() {
  if (!state.activeClock || state.activeClock.status !== 'paused') return;
  const last = [...state.activeClock.breaks].reverse().find(b => !b.endAt);
  if (last) last.endAt = new Date().toISOString();
  state.activeClock.status = 'running';
  saveState();
  logActivity('Ponto retomado', `${state.activeClock.employeeName} retomou às ${getTimeHHMM()}`, 'green');
  showToast('Ponto retomado.');
  updateClockUI();
}

function endClock(note = '') {
  const clock = state.activeClock;
  if (!clock) return;
  if (clock.status === 'paused') {
    const last = [...clock.breaks].reverse().find(b => !b.endAt);
    if (last) last.endAt = new Date().toISOString();
  }
  const startDate = new Date(clock.startedAt);
  const now = new Date();
  const breaks = (clock.breaks || []).map(b => ({
    start: getTimeHHMM(b.startAt),
    end: b.endAt ? getTimeHHMM(b.endAt) : getTimeHHMM(now),
    reason: b.reason || 'Pausa'
  }));
  const totalWorkedMinutes = Math.floor(getClockWorkedMs(clock) / 60000);
  const newId = Math.max(0, ...(state.timeClock || []).map(r => r.id)) + 1;
  state.timeClock.push({
    id: newId,
    employeeId: clock.employeeId,
    employeeName: clock.employeeName,
    date: getDateBR(startDate),
    startTime: getTimeHHMM(startDate),
    endTime: getTimeHHMM(now),
    breaks,
    totalWorkedMinutes,
    status: 'Ponto encerrado',
    notes: note
  });
  state.activeClock = null;
  saveState();
  logActivity('Ponto encerrado', `${clock.employeeName} registrou ${minutesToHHMM(totalWorkedMinutes)}`, 'blue');
  showToast('Ponto encerrado!');
  updateClockUI();
}

function renderTeamClock() {
  const active = state.activeClock;
  const employees = state.employees || [];
  const html = employees.slice(0, 5).map(emp => {
    const isActive = active && active.employeeId === emp.id;
    const isPaused = isActive && active.status === 'paused';
    return `<div class="team-clock-item">
      <div class="team-clock-avatar">${emp.name.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase()}</div>
      <div class="team-clock-info">
        <strong>${escapeHtml(emp.name)}</strong>
        <span>${isActive ? (isPaused ? 'Em pausa' : 'Trabalhando agora') : 'Fora de expediente'}</span>
      </div>
      <span class="team-clock-pill ${isActive ? (isPaused ? 'pause' : 'on') : 'off'}">${isActive ? (isPaused ? 'Pausa' : 'Online') : 'Off'}</span>
    </div>`;
  }).join('');
  const el = document.getElementById('team-clock-grid');
  if (el) el.innerHTML = html || emptyState('Nenhum funcionário cadastrado.', 'clock');
}

function renderClockHistory() {
  const rows = [...(state.timeClock || [])].sort((a,b) => b.date.localeCompare(a.date) || b.id - a.id);
  const tbody = document.getElementById('clock-history-tbody');
  if (!tbody) return;
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td>${fmtDate(r.date)}</td>
      <td>${escapeHtml(r.employeeName)}</td>
      <td>${r.startTime || '--:--'}</td>
      <td>${r.endTime || '--:--'}</td>
      <td>${minutesToHHMM(getClockBreakMinutes(r))}</td>
      <td style="color:var(--green)">${minutesToHHMM(r.totalWorkedMinutes)}</td>
      <td>${statusBadge(r.status)}</td>
      <td style="color:var(--gray);max-width:120px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.notes || '—')}</td>
      <td><button class="btn-icon" onclick="approveClock(${r.id})" title="Aprovar">${svgIcon('check-circle')}</button></td>
    </tr>
  `).join('') || `<tr><td colspan="9" style="text-align:center;color:var(--gray2);padding:2rem">Nenhum ponto registrado.</td></tr>`;
}

function approveClock(id) {
  const r = state.timeClock.find(x => x.id === id);
  if (!r) return;
  r.status = 'Aprovado';
  saveState();
  logActivity('Ponto aprovado', `${r.employeeName} — ${fmtDate(r.date)}`, 'green');
  showToast('Ponto aprovado.');
  renderPonto();
}

function saveClockAdjustment() {
  const employeeName = document.getElementById('adjust-employee').value.trim() || getCurrentEmployeeName();
  const date = document.getElementById('adjust-date').value;
  const startTime = document.getElementById('adjust-start').value;
  const endTime = document.getElementById('adjust-end').value;
  const reason = document.getElementById('adjust-reason').value.trim();
  if (!date || !reason) return showToast('Informe data e motivo do ajuste.', 'error');
  const newId = Math.max(0, ...(state.clockAdjustments || []).map(a => a.id)) + 1;
  state.clockAdjustments.push({ id: newId, employeeName, date, startTime, endTime, reason, status: 'Pendente', requestedAt: new Date().toISOString() });
  saveState();
  closeModal('modal-ajuste-ponto');
  logActivity('Ajuste de ponto solicitado', `${employeeName} — ${fmtDate(date)}`, 'yellow');
  showToast('Ajuste enviado.');
  renderPonto();
}

function renderClockAdjustments() {
  const el = document.getElementById('clock-adjustments-list');
  if (!el) return;
  const list = [...(state.clockAdjustments || [])].sort((a,b) => b.id - a.id);
  el.innerHTML = list.map(a => `
    <div class="adjust-card">
      <div class="adjust-top">
        <strong>${escapeHtml(a.employeeName)}</strong>
        ${statusBadge(a.status)}
      </div>
      <p>${fmtDate(a.date)} • ${a.startTime || '--:--'} até ${a.endTime || '--:--'}</p>
      <span>${escapeHtml(a.reason)}</span>
      <div class="adjust-actions">
        <button class="btn-secondary btn-sm" onclick="resolveClockAdjustment(${a.id},'Aprovado')">Aprovar</button>
        <button class="btn-ghost btn-sm" onclick="resolveClockAdjustment(${a.id},'Recusado')">Recusar</button>
      </div>
    </div>
  `).join('') || emptyState('Nenhum ajuste pendente.', 'clock');
}

function resolveClockAdjustment(id, status) {
  const a = state.clockAdjustments.find(x => x.id === id);
  if (!a) return;
  a.status = status;
  saveState();
  logActivity(`Ajuste de ponto ${status.toLowerCase()}`, `${a.employeeName} — ${fmtDate(a.date)}`, status === 'Aprovado' ? 'green' : 'red');
  showToast(`Ajuste ${status.toLowerCase()}.`);
  renderPonto();
}

/* ============================================================
   TAREFAS
   ============================================================ */
function renderTarefas() {
  const tasks = getVisibleTasks();
  const abertas = tasks.filter(t => !['Concluído','Cancelado'].includes(t.status)).length;
  const urgentes = tasks.filter(t => t.priority === 'Urgente' && !['Concluído','Cancelado'].includes(t.status)).length;
  const concluidas = tasks.filter(t => t.status === 'Concluído').length;
  const atrasadas = tasks.filter(t => t.status === 'Atrasado' || (t.dueDate && new Date(t.dueDate) < new Date(getDateBR()) && !['Concluído','Cancelado'].includes(t.status))).length;
  document.getElementById('tasks-summary').innerHTML = [
    { label: 'Tarefas abertas', value: abertas, cls: abertas ? 'yellow' : 'green' },
    { label: 'Urgentes', value: urgentes, cls: urgentes ? 'red' : '' },
    { label: 'Concluídas', value: concluidas, cls: 'green' },
    { label: 'Atrasadas', value: atrasadas, cls: atrasadas ? 'red' : '' }
  ].map(c => `<div class="fin-sum-card"><div class="fin-sum-label">${c.label}</div><div class="fin-sum-value ${c.cls}">${c.value}</div></div>`).join('');

  const columns = ['Pendente','Em andamento','Em revisão','Concluído'];
  document.getElementById('tasks-board').innerHTML = columns.map(col => {
    const items = tasks.filter(t => t.status === col);
    return `<div class="task-column">
      <div class="task-column-head"><h3>${col}</h3><span>${items.length}</span></div>
      <div class="task-list">
        ${items.map(t => renderTaskCard(t)).join('') || `<div class="task-empty">Sem tarefas</div>`}
      </div>
    </div>`;
  }).join('');
}

function getVisibleTasks() {
  const tasks = state.tasks || [];
  if (currentUser?.role === 'owner') return tasks;
  return tasks.filter(t => t.responsible === currentUser?.nome || !t.responsible);
}

function renderTaskCard(t) {
  return `<div class="task-card">
    <div class="task-card-top">
      <span class="task-area">${escapeHtml(t.area || 'Geral')}</span>
      <span class="priority-pill ${String(t.priority).toLowerCase().replace('é','e')}">${escapeHtml(t.priority || 'Média')}</span>
    </div>
    <h4>${escapeHtml(t.title)}</h4>
    <p>${escapeHtml(t.description || 'Sem descrição.')}</p>
    <div class="task-meta">
      <span>${escapeHtml(t.responsible || 'Sem responsável')}</span>
      <span>${t.dueDate ? fmtDate(t.dueDate) : 'Sem prazo'}</span>
    </div>
    ${t.product ? `<div class="task-product">${escapeHtml(t.product)}</div>` : ''}
    <div class="task-actions">
      <button class="btn-icon" onclick="editTask(${t.id})">${svgIcon('edit')}</button>
      <button class="btn-icon" onclick="advanceTask(${t.id})">${svgIcon('check-circle')}</button>
      <button class="btn-icon danger" onclick="deleteTask(${t.id})">${svgIcon('trash')}</button>
    </div>
  </div>`;
}

function saveTask() {
  const id = document.getElementById('task-edit-id').value;
  const title = document.getElementById('task-title').value.trim();
  const responsible = document.getElementById('task-responsavel').value.trim();
  const area = document.getElementById('task-area').value;
  const dueDate = document.getElementById('task-prazo').value;
  const priority = document.getElementById('task-prioridade').value;
  const status = document.getElementById('task-status').value;
  const product = document.getElementById('task-produto').value.trim();
  const description = document.getElementById('task-desc').value.trim();
  if (!title) return showToast('Informe o título da tarefa.', 'error');

  if (id) {
    const idx = state.tasks.findIndex(t => t.id === parseInt(id));
    if (idx > -1) {
      state.tasks[idx] = { ...state.tasks[idx], title, responsible, area, dueDate, priority, status, product, description };
      logActivity('Tarefa editada', title, 'yellow');
    }
  } else {
    const newId = Math.max(0, ...(state.tasks || []).map(t => t.id)) + 1;
    state.tasks.push({ id: newId, title, responsible, area, dueDate, priority, status, product, description });
    logActivity('Tarefa criada', title, 'blue');
  }
  saveState();
  closeModal('modal-tarefa');
  showToast('Tarefa salva!');
  renderTarefas();
}

function editTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  document.getElementById('modal-tarefa-title').textContent = 'Editar Tarefa';
  setIfExists('task-edit-id', t.id);
  setIfExists('task-title', t.title);
  setIfExists('task-responsavel', t.responsible);
  setIfExists('task-area', t.area);
  setIfExists('task-prazo', t.dueDate);
  setIfExists('task-prioridade', t.priority);
  setIfExists('task-status', t.status);
  setIfExists('task-produto', t.product);
  setIfExists('task-desc', t.description);
  openModal('modal-tarefa');
}

function advanceTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  const flow = ['Pendente','Em andamento','Em revisão','Concluído'];
  const idx = flow.indexOf(t.status);
  t.status = flow[Math.min(idx + 1, flow.length - 1)] || 'Em andamento';
  saveState();
  logActivity('Status da tarefa atualizado', `${t.title} → ${t.status}`, t.status === 'Concluído' ? 'green' : 'blue');
  showToast('Status atualizado.');
  renderTarefas();
}

function deleteTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  if (!confirm(`Excluir tarefa: ${t.title}?`)) return;
  state.tasks = state.tasks.filter(x => x.id !== id);
  saveState();
  logActivity('Tarefa excluída', t.title, 'red');
  showToast('Tarefa excluída.');
  renderTarefas();
}

function renderConfiguracoes() {
  const s = state.settings;
  document.getElementById('cfg-nome').value = s.companyName;
  document.getElementById('cfg-meta').value = s.monthlyGoal;
  document.getElementById('cfg-imposto').value = s.taxPercent;
  document.getElementById('cfg-contabilidade').value = s.accountingCost;
  document.getElementById('cfg-checkout').value = s.checkoutFee || 2;
  document.getElementById('cfg-gateway').value = s.gatewayFee || 1.5;
  document.getElementById('cfg-reserva').value = s.reservePercent || 10;
  document.getElementById('cfg-reinvest').value = s.reinvestPercent || 20;
}

function saveConfig() {
  state.settings.companyName       = document.getElementById('cfg-nome').value.trim() || 'Modus Creative';
  state.settings.monthlyGoal       = parseFloat(document.getElementById('cfg-meta').value) || 50000;
  state.settings.taxPercent        = parseFloat(document.getElementById('cfg-imposto').value) || 3;
  state.settings.accountingCost    = parseFloat(document.getElementById('cfg-contabilidade').value) || 350;
  state.settings.checkoutFee       = parseFloat(document.getElementById('cfg-checkout').value) || 2;
  state.settings.gatewayFee        = parseFloat(document.getElementById('cfg-gateway').value) || 1.5;
  state.settings.reservePercent    = parseFloat(document.getElementById('cfg-reserva').value) || 10;
  state.settings.reinvestPercent   = parseFloat(document.getElementById('cfg-reinvest').value) || 20;
  saveState();
  logActivity('Configuração alterada', 'Parâmetros do sistema atualizados', 'yellow');
  showToast('Configurações salvas!');
}

/* ============================================================
   HISTÓRICO
   ============================================================ */
function renderHistorico() {
  const timeline = document.getElementById('timeline');
  const logs = [...state.activityLogs].reverse();

  if (!logs.length) {
    timeline.innerHTML = emptyState('Nenhuma ação registrada.', 'history');
    return;
  }

  const typeIcons = {
    blue:   '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    green:  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>',
    red:    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    yellow: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    gray:   '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>'
  };

  timeline.innerHTML = logs.map(l => `
    <div class="timeline-item">
      <div class="timeline-dot ${l.type}">${typeIcons[l.type] || typeIcons.gray}</div>
      <div class="timeline-content">
        <div class="timeline-action">${l.action}</div>
        <div class="timeline-detail">${l.detail}</div>
        <div class="timeline-time">${timeAgoFull(l.time)}</div>
      </div>
    </div>
  `).join('');
}


function clearHistory() {
  if (!confirm('Limpar todo o histórico de atividades?')) return;
  state.activityLogs = [];
  saveState();
  showToast('Histórico limpo.', 'error');
  renderHistorico();
  renderActivityDash();
}

/* ============================================================
   MODAIS, DASHBOARD EDITÁVEL E UTILITÁRIOS GERAIS
   ============================================================ */

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;

  resetModalIfNew(id);
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  if (id === 'modal-fat') {
    const data = document.getElementById('fat-data');
    if (data && !data.value) data.value = new Date().toISOString().split('T')[0];
    calcPreview();
  }
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.style.overflow = '';

  if (id === 'modal-fat') document.getElementById('modal-fat-title').textContent = 'Lançar Faturamento';
}

function closeModalOutside(event, id) {
  if (event.target && event.target.id === id) closeModal(id);
}

function resetModalIfNew(id) {
  const map = {
    'modal-fat': ['fat-edit-id', 'fat-data', 'fat-produto', 'fat-bruto', 'fat-unidades', 'fat-trafego', 'fat-taxas', 'fat-obs'],
    'modal-produto': ['prod-edit-id', 'prod-nome', 'prod-nicho', 'prod-preco', 'prod-pagina', 'prod-checkout', 'prod-entrega', 'prod-responsavel', 'prod-obs'],
    'modal-cliente': ['cli-edit-id', 'cli-nome', 'cli-email', 'cli-telefone', 'cli-produto', 'cli-valor', 'cli-data', 'cli-obs'],
    'modal-trafego': ['traf-edit-id', 'traf-data', 'traf-produto', 'traf-campanha', 'traf-investido', 'traf-receita', 'traf-obs'],
    'modal-criativo': ['cri-edit-id', 'cri-produto', 'cri-formato', 'cri-quantidade', 'cri-link', 'cri-responsavel', 'cri-obs'],
    'modal-site': ['site-edit-id', 'site-produto', 'site-pagina', 'site-checkout', 'site-entrega', 'site-problema'],
    'modal-funcionario': ['func-edit-id', 'func-nome', 'func-funcao', 'func-email', 'func-senha'],
    'modal-meta': ['meta-edit-id', 'meta-valor', 'meta-periodo', 'meta-produto', 'meta-ini', 'meta-fim'],
    'modal-comentario': ['com-texto'],
    'modal-reembolso': ['refund-edit-id','refund-data','refund-valor','refund-cliente','refund-produto','refund-motivo','refund-status','refund-responsavel','refund-obs'],
    'modal-tarefa': ['task-edit-id','task-title','task-responsavel','task-area','task-prazo','task-prioridade','task-status','task-produto','task-desc'],
    'modal-ajuste-ponto': ['adjust-employee','adjust-date','adjust-start','adjust-end','adjust-reason']
  };

  const editId = document.querySelector(`#${id} input[type="hidden"]`);
  const isEditing = editId && editId.value;
  if (isEditing) return;

  (map[id] || []).forEach(fieldId => {
    const el = document.getElementById(fieldId);
    if (el) el.value = '';
  });

  const today = new Date().toISOString().split('T')[0];
  if (id === 'modal-fat') {
    setIfExists('fat-data', today);
    document.getElementById('modal-fat-title').textContent = 'Lançar Faturamento';
  }
  if (id === 'modal-cliente') setIfExists('cli-data', today);
  if (id === 'modal-trafego') setIfExists('traf-data', today);
  if (id === 'modal-site') {
    ['site-status-site', 'site-status-checkout', 'site-status-entrega'].forEach(k => setIfExists(k, 'Funcionando'));
  }
  if (id === 'modal-funcionario') {
    setIfExists('func-status', 'Ativo');
    setIfExists('func-permissao', 'Visualizador');
  }
  if (id === 'modal-comentario') {
    setIfExists('com-area', 'Geral');
    setIfExists('com-prioridade', 'Baixa');
  }
  if (id === 'modal-reembolso') {
    setIfExists('refund-data', today);
    setIfExists('refund-status', 'Solicitado');
    setIfExists('refund-motivo', 'Não recebeu o produto');
    setIfExists('refund-responsavel', getCurrentEmployeeName());
    document.getElementById('modal-reembolso-title').textContent = 'Registrar Reembolso';
  }
  if (id === 'modal-tarefa') {
    setIfExists('task-status', 'Pendente');
    setIfExists('task-prioridade', 'Média');
    setIfExists('task-area', 'Geral');
    document.getElementById('modal-tarefa-title').textContent = 'Nova Tarefa';
  }
  if (id === 'modal-ajuste-ponto') {
    setIfExists('adjust-date', today);
    setIfExists('adjust-employee', getCurrentEmployeeName());
  }
}

function setIfExists(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value;
}

function openEditDashboard() {
  const list = document.getElementById('dash-edit-list');
  if (!list) return;
  list.innerHTML = getOrderedKpis().map((k, i) => `
    <div class="dash-edit-item">
      <div class="dash-edit-item-name">${k.label}</div>
      <div class="dash-edit-item-controls">
        <button class="btn-icon" onclick="moveWidget('${k.key}',-1)" title="Subir">▲</button>
        <button class="btn-icon" onclick="moveWidget('${k.key}',1)" title="Descer">▼</button>
        <label class="toggle" title="Mostrar/Ocultar">
          <input type="checkbox" data-dash-toggle="${k.key}" ${dashLayout[k.key] !== false ? 'checked' : ''}>
          <span class="toggle-slider"></span>
        </label>
      </div>
    </div>
  `).join('');
  document.getElementById('page-dashboard')?.classList.add('edit-mode');
  openModal('modal-dash-edit');
}

function saveDashLayout() {
  document.querySelectorAll('[data-dash-toggle]').forEach(input => {
    dashLayout[input.dataset.dashToggle] = input.checked;
  });
  LocalStore.setJson(STORAGE_KEYS.dashboardLayout, dashLayout);
  closeModal('modal-dash-edit');
  document.getElementById('page-dashboard')?.classList.remove('edit-mode');
  showToast('Layout do dashboard salvo!');
  renderDashboard();
}

function getOrderedKpis() {
  const order = Array.isArray(dashLayout.order) ? dashLayout.order : KPI_DEFINITIONS.map(k => k.key);
  const byKey = Object.fromEntries(KPI_DEFINITIONS.map(k => [k.key, k]));
  const ordered = order.map(key => byKey[key]).filter(Boolean);
  KPI_DEFINITIONS.forEach(k => { if (!ordered.some(item => item.key === k.key)) ordered.push(k); });
  return ordered;
}

function moveWidget(key, dir) {
  const order = getOrderedKpis().map(k => k.key);
  const idx = order.indexOf(key);
  const next = idx + dir;
  if (idx < 0 || next < 0 || next >= order.length) return;
  [order[idx], order[next]] = [order[next], order[idx]];
  dashLayout.order = order;
  LocalStore.setJson(STORAGE_KEYS.dashboardLayout, dashLayout);
  renderDashboard();
  if (!document.getElementById('modal-dash-edit')?.classList.contains('hidden')) openEditDashboard();
}

function buildProdutosList() {
  const list = document.getElementById('produtos-list');
  if (!list) return;
  const names = [...new Set((state.products || []).map(p => p.name).filter(Boolean))].sort();
  list.innerHTML = names.map(name => `<option value="${escapeHtml(name)}"></option>`).join('');
}

function logActivity(action, detail = '', type = 'blue') {
  if (!state.activityLogs) state.activityLogs = [];
  state.activityLogs.push({
    id: Math.max(0, ...state.activityLogs.map(l => l.id || 0)) + 1,
    action,
    detail,
    type,
    time: new Date().toISOString()
  });
  // Mantém o histórico leve no navegador enquanto estiver em localStorage.
  state.activityLogs = state.activityLogs.slice(-120);
  saveState();
}

function showToast(message, type = 'success') {
  const toast = document.getElementById('toast');
  const msg = document.getElementById('toast-msg');
  if (!toast || !msg) return;
  msg.textContent = message;
  toast.classList.remove('hidden', 'error', 'info');
  if (type === 'error') toast.classList.add('error');
  if (type === 'info') toast.classList.add('info');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function fmt(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function fmtShort(value) {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1000000) return 'R$ ' + (n / 1000000).toFixed(1).replace('.', ',') + 'M';
  if (Math.abs(n) >= 1000) return 'R$ ' + (n / 1000).toFixed(1).replace('.', ',') + 'K';
  return 'R$ ' + Math.round(n).toLocaleString('pt-BR');
}

function fmtDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = y && m && d ? new Date(y, m - 1, d) : new Date(dateStr);
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function timeAgo(iso) {
  const date = new Date(iso);
  const diff = Math.max(0, Date.now() - date.getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min}min atrás`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h atrás`;
  const d = Math.floor(h / 24);
  return `${d}d atrás`;
}

function timeAgoFull(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Data indisponível';
  return `${timeAgo(iso)} · ${date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
}

function statusBadge(value, context = '') {
  const v = String(value || '—');
  let color = 'gray';
  const green = ['Ativo', 'Escalando', 'Funcionando', 'Aprovado', 'Vencedor', 'Produzido', 'Resolvido', 'Positivo', 'Atingida', 'Ativa'];
  const red = ['Fora do ar', 'Recusado', 'Reembolso solicitado', 'Problema na entrega', 'Negativo', 'Não atingida', 'Bloqueado', 'Descartado'];
  const yellow = ['Pendente', 'Precisa ajustar', 'Em manutenção', 'Em criação', 'Em andamento', 'Novo', 'Neutro'];
  const purple = ['Criativos', 'Visualizador'];

  if (green.includes(v)) color = 'green';
  else if (red.includes(v)) color = 'red';
  else if (yellow.includes(v)) color = 'yellow';
  else if (purple.includes(v)) color = 'purple';
  else if (v.includes('Líder') || v.includes('Sites')) color = 'blue';
  else if (context === 'resultado') color = v === 'Positivo' ? 'green' : v === 'Negativo' ? 'red' : 'yellow';

  return `<span class="badge ${color}">${escapeHtml(v)}</span>`;
}

function emptyState(text = 'Nada por aqui ainda.', icon = 'box') {
  return `
    <div class="empty-state">
      ${svgIcon(icon)}
      <p>${escapeHtml(text)}</p>
    </div>
  `;
}

function svgIcon(name) {
  const icons = {
    'trending-up': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
    dollar: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    'check-circle': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    package: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
    target: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    globe: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z"/></svg>',
    'bar-chart': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    percent: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
    layers: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>',
    star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    'alert-triangle': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    refund: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/><path d="M12 7v5l3 2"/></svg>',
    checklist: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    edit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    message: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    history: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="12 8 12 12 14 14"/><path d="M3.05 11a9 9 0 1 0 .5-4.5"/><polyline points="3 3 3 9 9 9"/></svg>',
    box: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>'
  };
  return icons[name] || icons.box;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Redesenha gráficos quando a tela muda de tamanho.
window.addEventListener('resize', () => {
  if (currentPage === 'dashboard' && currentUser) {
    clearTimeout(window.__mcResizeTimer);
    window.__mcResizeTimer = setTimeout(() => {
      drawRevenueChart();
      const agg = aggregateRevenues(getMonthRevenues());
      const pct = state.settings.monthlyGoal > 0 ? (agg.gross / state.settings.monthlyGoal) * 100 : 0;
      drawMetaRing(pct);
      drawCostChart(agg);
    }, 160);
  }
});

// Fecha modal com ESC.
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(modal => closeModal(modal.id));
});
