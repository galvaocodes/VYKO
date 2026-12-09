import type { QuestionnaireSteps } from "./Questionnaire";

export const activityGoals = ["Criar uma rotina", "Ganhar força", "Ganhar massa muscular", "Melhorar condicionamento", "Acompanhar o peso"];
export const experience = ["Estou começando", "Já treino há algum tempo", "Treino regularmente"];
export const restrictionChoices = ["Nenhuma conhecida", "Tenho limitação ou orientação profissional", "Prefiro não informar"];
export const trainingSteps: QuestionnaireSteps = [
  { title: "Objetivo e experiência", description: "Vamos usar essas respostas para destacar fichas relevantes.", fields: [
    { key: "goal", label: "Qual é seu objetivo principal?", options: activityGoals },
    { key: "experience", label: "Como é sua experiência com treino?", options: experience },
  ] },
  { title: "Sua semana", description: "Organize o painel de acordo com o tempo e o espaço que tem.", fields: [
    { key: "place", label: "Onde costuma treinar?", options: ["Academia", "Em casa", "Nos dois"] },
    { key: "days", label: "Quantos dias por semana você tem disponíveis?", options: ["1 dia", "2 dias", "3 dias", "4 ou mais dias"] },
    { key: "time", label: "Quanto tempo costuma ter por sessão?", options: ["Até 15 minutos", "De 15 a 30 minutos", "Mais de 30 minutos"] },
  ] },
  { title: "Medidas e cuidados", description: "As medidas servem como referência do seu histórico. A resposta sobre limitações ajusta os atalhos do painel.", fields: [
    { key: "height", label: "Altura", unit: "cm", minimum: 50, maximum: 260, optional: true },
    { key: "weight", label: "Peso atual", unit: "kg", minimum: 1, maximum: 650, optional: true },
    { key: "restriction", label: "Você tem alguma limitação, lesão ou orientação que afete o treino?", options: restrictionChoices },
  ] },
];

export const foodGoals = ["Organizar minhas refeições", "Acompanhar meu peso", "Manter o peso", "Reduzir o peso", "Aumentar o peso", "Ter mais constância", "Seguir meu plano nutricional"];
export const nutritionSteps: QuestionnaireSteps = [
  { title: "Seu objetivo", description: "Escolha o que você quer acompanhar primeiro.", fields: [
    { key: "goal", label: "Qual é seu objetivo principal?", options: foodGoals },
    { key: "rhythm", label: "Como prefere organizar suas refeições?", options: ["Planejar com antecedência", "Registrar no dia", "Usar as duas formas"] },
  ] },
  { title: "Sua rotina alimentar", description: "O painel pode destacar um próximo registro útil para seu dia.", fields: [
    { key: "schedule", label: "Como são os horários das suas refeições?", options: ["Horários regulares", "Mudam durante a semana", "Trabalho em turnos"] },
    { key: "source", label: "Como a maioria das refeições é preparada?", options: ["Cozinho em casa", "Como fora com frequência", "Alterno entre as duas opções"] },
    { key: "barrier", label: "O que mais dificulta a sua organização?", options: ["Falta de tempo", "Planejar compras e refeições", "Lembrar de registrar", "Outro motivo"] },
  ] },
  { title: "Medidas e preferências", description: "O peso inicial pode entrar na trajetória. Restrições ficam como referência para você.", fields: [
    { key: "height", label: "Altura", unit: "cm", minimum: 50, maximum: 260, optional: true },
    { key: "weight", label: "Peso atual", unit: "kg", minimum: 1, maximum: 650, optional: true },
    { key: "restriction", label: "Você tem restrições alimentares ou segue orientações profissionais?", options: restrictionChoices },
    { key: "pattern", label: "Você segue algum padrão alimentar?", options: ["Sem preferência", "Vegetariano", "Vegano", "Outro"], optional: true },
  ] },
];
