
// Formatters centralizados para tipos de evento e categorias de fornecedor

// Format currency value
export const formatCurrency = (value: string | number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value));
};

// Get event type name by ID
export const getEventTypeName = (id: string) => {
  const eventTypes: Record<string, string> = {
    "birthday": "Aniversário",
    "monthversary": "Mesversário",
    "friends": "Encontro de amigos",
    "babyshower": "Chá de bebê",
    "breakfast": "Café da Manhã",
    "kitchenparty": "Chá de cozinha"
  };
  
  return eventTypes[id] || id;
};

// Get category name by ID (centralized for all supplier categories)
export const getCategoryName = (categoryId: string): string => {
  const categories: Record<string, string> = {
    buffet: "Salgados",
    doces: "Doces",
    decoracao: "Decoração",
    descartaveis: "Descartáveis"
  };
  
  return categories[categoryId] || categoryId;
};

// Get category icon by ID
export const getCategoryIcon = (categoryId: string): string => {
  const categoryIcons: Record<string, string> = {
    buffet: "🥩",
    doces: "🍰",
    decoracao: "🎈",
    descartaveis: "🍽️"
  };
  
  return categoryIcons[categoryId] || "📋";
};
