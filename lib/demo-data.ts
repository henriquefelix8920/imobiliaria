export type Purpose = "venda" | "aluguel";

export type Property = {
  id: string;
  slug: string;
  title: string;
  purpose: Purpose;
  price: number;
  type: string;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  area: number;
  fullAddress: string;
  neighborhood: string;
  city: string;
  state: string;
  description: string;
  image: string;
  images: string[];
  featured?: boolean;
  status: "publicado" | "rascunho" | "vendido" | "alugado";
};

export const demoCompany = {
  name: "Horizonte Imóveis",
  tagline: "Seu próximo capítulo começa aqui.",
  whatsapp: "5534999990000", // Número fictício de demonstração. Trocar no cadastro da imobiliária.
  email: "contato@horizonteimoveis.com.br",
  address: "Av. Brasília, 840 · Centro · Frutal/MG",
  primaryColor: "#173f35",
  accentColor: "#d8a85c",
  heroTitle: "O lugar certo para chamar de seu.",
  heroSubtitle: "Imóveis selecionados para cada fase da sua vida."
};

export const demoProperties: Property[] = [
  {
    id: "imv-001",
    slug: "casa-contemporanea-jardim-das-acacias",
    title: "Casa contemporânea com área gourmet",
    purpose: "venda",
    price: 685000,
    type: "Casa",
    bedrooms: 3,
    bathrooms: 3,
    parking: 2,
    area: 186,
    fullAddress: "Rua das Acácias, 214, Jardim das Acácias, Frutal - MG, 38200-000",
    neighborhood: "Jardim das Acácias",
    city: "Frutal",
    state: "MG",
    description: "Uma casa ampla e iluminada, com sala integrada, cozinha planejada e uma área gourmet pensada para receber a família e os amigos.",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85"
    ],
    featured: true,
    status: "publicado"
  },
  {
    id: "imv-002",
    slug: "apartamento-arejado-centro",
    title: "Apartamento arejado no Centro",
    purpose: "venda",
    price: 390000,
    type: "Apartamento",
    bedrooms: 2,
    bathrooms: 2,
    parking: 1,
    area: 94,
    fullAddress: "Rua Quinze de Novembro, 510, Centro, Frutal - MG, 38200-000",
    neighborhood: "Centro",
    city: "Frutal",
    state: "MG",
    description: "Apartamento com ambientes bem distribuídos, varanda, boa iluminação natural e fácil acesso a comércio e serviços.",
    image: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"
    ],
    featured: true,
    status: "publicado"
  },
  {
    id: "imv-003",
    slug: "sobrado-moderno-parque-dos-laranjais",
    title: "Sobrado moderno com varanda",
    purpose: "venda",
    price: 820000,
    type: "Sobrado",
    bedrooms: 4,
    bathrooms: 4,
    parking: 2,
    area: 228,
    fullAddress: "Alameda dos Laranjais, 88, Parque dos Laranjais, Frutal - MG, 38200-000",
    neighborhood: "Parque dos Laranjais",
    city: "Frutal",
    state: "MG",
    description: "Sobrado com suíte, varanda ampla e acabamentos contemporâneos. Ideal para quem valoriza espaço e conforto.",
    image: "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=85"
    ],
    status: "publicado"
  },
  {
    id: "imv-004",
    slug: "casa-terrea-vila-america",
    title: "Casa térrea com quintal amplo",
    purpose: "aluguel",
    price: 2600,
    type: "Casa",
    bedrooms: 3,
    bathrooms: 2,
    parking: 2,
    area: 142,
    fullAddress: "Rua dos Girassóis, 75, Vila América, Frutal - MG, 38200-000",
    neighborhood: "Vila América",
    city: "Frutal",
    state: "MG",
    description: "Casa térrea com quintal, cozinha espaçosa e cômodos bem ventilados. Uma ótima opção para morar com tranquilidade.",
    image: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"
    ],
    status: "publicado"
  },
  {
    id: "imv-005",
    slug: "apartamento-com-varanda-jardim-brasil",
    title: "Apartamento com varanda e lazer",
    purpose: "aluguel",
    price: 2100,
    type: "Apartamento",
    bedrooms: 2,
    bathrooms: 2,
    parking: 1,
    area: 78,
    fullAddress: "Avenida Rio de Janeiro, 1200, Jardim Brasil, Frutal - MG, 38200-000",
    neighborhood: "Jardim Brasil",
    city: "Frutal",
    state: "MG",
    description: "Apartamento funcional, com varanda, elevador e área de lazer no condomínio. Perto de serviços essenciais.",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85"
    ],
    status: "publicado"
  },
  {
    id: "imv-006",
    slug: "terreno-plano-residencial-ipanema",
    title: "Terreno plano em bairro residencial",
    purpose: "venda",
    price: 175000,
    type: "Terreno",
    bedrooms: 0,
    bathrooms: 0,
    parking: 0,
    area: 300,
    fullAddress: "Rua Ipê Amarelo, 0, Residencial Ipanema, Frutal - MG, 38200-000",
    neighborhood: "Residencial Ipanema",
    city: "Frutal",
    state: "MG",
    description: "Terreno plano com ótima metragem em região residencial em desenvolvimento.",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85",
    images: [
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85"
    ],
    status: "publicado"
  }
];

export function formatCurrency(value: number, purpose: Purpose) {
  const formatted = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0
  }).format(value);
  return purpose === "aluguel" ? formatted + "/mês" : formatted;
}

export function getWhatsAppLink(phone: string, property: Property) {
  const message = "Olá! Tenho interesse no imóvel " + property.title + " (código " + property.id + "). Poderia me passar mais informações? Endereço: " + property.fullAddress;
  return "https://wa.me/" + phone.replace(/\D/g, "") + "?text=" + encodeURIComponent(message);
}