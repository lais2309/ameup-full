
export interface EventType {
  id: string;
  name: string;
  icon: string;
}

export const eventTypes = [
  {
    id: "birthday",
    name: "Aniversário",
    icon: "🎂"
  },
  {
    id: "monthversary",
    name: "Mesversário",
    icon: "🎈"
  },
  {
    id: "friends",
    name: "Encontro de amigos",
    icon: "👥"
  },
  {
    id: "babyshower",
    name: "Chá de bebê",
    icon: "👶"
  },
  {
    id: "breakfast",
    name: "Café da Manhã", 
    icon: "☕"
  },
  {
    id: "kitchenparty",
    name: "Chá de cozinha",
    icon: "🍽️"
  }
];

// Categorias padronizadas baseadas nas categorias reais do banco de dados
export const categories = [
  {
    id: "salgados",
    label: "Salgados"
  },
  {
    id: "doces",
    label: "Doces"
  },
  {
    id: "decoracao",
    label: "Decoração"
  },
  {
    id: "descartaveis",
    label: "Descartáveis"
  }
];

export const suggestedOptions = [
  "Tradicional",
  "Vegetariano",
  "Vegano",
  "Sem Glúten",
  "Sem Lactose",
  "Internacional"
];

export const userRoles = [
  "Noivo/Noiva",
  "Aniversariante",
  "Pai/Mãe",
  "Amigo(a)",
  "Profissional"
];
