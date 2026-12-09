export const equipment = [
  { name: "Leg press", machine: "Leg press inclinado", photo: "/wellness/leg-press.jpg", credit: "SlimVirgin · CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Leg_press_(cropped,_flipped).jpg", license: "https://creativecommons.org/licenses/by-sa/3.0/" },
  { name: "Puxada frontal", machine: "Máquina de puxada com braços independentes", photo: "/wellness/pulldown.jpg", credit: "Teddyhtsai · CC0", source: "https://commons.wikimedia.org/wiki/File:Diverging_Lat_Pulldown_Machine.jpg", license: "https://creativecommons.org/publicdomain/zero/1.0/" },
  { name: "Supino sentado", machine: "Máquina de chest press", photo: "/wellness/chest-press.jpg", credit: "Tyler Read / PTPioneer · CC BY 2.0", source: "https://www.ptpioneer.com/", license: "https://creativecommons.org/licenses/by/2.0/" },
  { name: "Caminhada", machine: "Esteira", photo: "/wellness/treadmill.webp", credit: "Wikideas1 · CC0", source: "https://commons.wikimedia.org/wiki/File:Treadmills.webp", license: "https://creativecommons.org/publicdomain/zero/1.0/" },
] as const;

type ModelExercise = { name: string; dose: string; equipmentIndex?: number };
export type WorkoutModel = { name: string; category: string; description: string; items: ModelExercise[] };

const machine = (equipmentIndex: number, dose = "2 séries de 8–12") => ({ name: equipment[equipmentIndex].name, dose, equipmentIndex });
const exercise = (name: string, dose = "Anotar séries e repetições") => ({ name, dose });
const cardio = (name: string, equipmentIndex?: number) => ({ name, dose: "Registrar duração", equipmentIndex });

export const templates: WorkoutModel[] = [
  { name: "Corpo inteiro", category: "Força", description: "Uma ficha de academia com movimentos de pernas, peito e costas.", items: [machine(0), machine(2), machine(1), exercise("Prancha")] },
  { name: "Empurrar · Peito, ombros e tríceps", category: "Força", description: "Organize um dia de movimentos de empurrar.", items: [machine(2), exercise("Desenvolvimento com halteres"), exercise("Elevação lateral"), exercise("Tríceps na polia")] },
  { name: "Puxar · Costas e bíceps", category: "Força", description: "Agrupe puxadas, remadas e exercícios de bíceps.", items: [machine(1), exercise("Remada baixa"), exercise("Rosca com halteres"), exercise("Face pull")] },
  { name: "Pernas e glúteos", category: "Força", description: "Separe uma ficha para registrar o treino de membros inferiores.", items: [machine(0), exercise("Cadeira extensora"), exercise("Mesa flexora"), exercise("Elevação pélvica"), exercise("Panturrilha em pé")] },
  { name: "Parte superior", category: "Força", description: "Peito, costas e ombros na mesma sessão.", items: [machine(2), machine(1), exercise("Remada com halteres"), exercise("Elevação lateral")] },
  { name: "Força sem aparelhos", category: "Em casa", description: "Uma ficha editável de exercícios com o peso do corpo.", items: [exercise("Sentar e levantar"), exercise("Flexão na parede"), exercise("Ponte de glúteos"), exercise("Prancha")] },
  { name: "Mobilidade", category: "Em casa", description: "Registre movimentos de mobilidade que você já pratica.", items: [exercise("Mobilidade de ombros", "Registrar duração"), exercise("Mobilidade de quadril", "Registrar duração"), exercise("Mobilidade de tornozelos", "Registrar duração")] },
  { name: "Faixa elástica", category: "Em casa", description: "Use uma faixa para montar sua própria sessão de resistência.", items: [exercise("Remada com faixa"), exercise("Agachamento com faixa"), exercise("Abertura com faixa")] },
  ...[
    ["Esteira", "Caminhada na esteira", 3],
    ["Caminhada ao ar livre", "Caminhada ao ar livre"], ["Bicicleta ergométrica", "Pedalada na bike ergométrica"],
    ["Elíptico", "Sessão no elíptico"], ["Remo ergométrico", "Sessão no remo ergométrico"],
    ["Simulador de escada", "Sessão no simulador de escada"],
  ].map(([name, movement, image]) => ({
    name: String(name), category: "Cardio", description: "Salve este modelo e registre o tempo que fez na sessão.",
    items: [cardio(String(movement), typeof image === "number" ? image : undefined)],
  })),
];

export const modalities = [
  { name: "Zumba", videos: [{ title: "Passos de merengue e salsa para iniciantes", author: "Zumba", language: "Inglês", id: "e5rW7qjd3BY" }] },
  { name: "Yoga", videos: [{ title: "Yoga para quem está começando", author: "Yoga With Adriene", language: "Inglês · 20 min", id: "v7AYKMP6rOE" }, { title: "Respiração e movimentos básicos", author: "Yoga With Adriene", language: "Inglês · 20 min", id: "vNyJuQuuMC8" }] },
  { name: "CrossFit", videos: [{ title: "Demonstração do agachamento sem carga", author: "CrossFit", language: "Inglês · Técnica", id: "rMvwVtlqjTE" }] },
  { name: "Pilates", videos: [{ title: "Pilates de corpo inteiro sem equipamentos", author: "Move With Nicole", language: "Inglês · 20 min", id: "jHQnb7RfI58" }] },
  { name: "Ciclismo indoor", videos: [{ title: "Pedalada indoor para iniciantes", author: "Global Cycling Network", language: "Inglês · 20 min", id: "Ng7v8lPokx4" }, { title: "Pedalada em ritmo leve", author: "Global Cycling Network", language: "Inglês · 20 min", id: "wjAYieMdQbQ" }] },
  { name: "Remo indoor", videos: [{ title: "Técnica no remo ergométrico", author: "Concept2", language: "Inglês · Técnica", id: "4zWu1yuJ0_g" }] },
  { name: "Em casa", videos: [{ title: "Primeiro treino sem equipamentos", author: "Carol Borba", language: "Português · Iniciante", id: "_x3ch--X8VE" }, { title: "Treino em casa sem saltos", author: "Carol Borba", language: "Português · Iniciante", id: "NXonOboOmBo" }, { title: "Cardio de baixo impacto", author: "The Body Coach", language: "Inglês · 15 min", id: "46UZ22o_dIM" }, { title: "Pilates de corpo inteiro", author: "Move With Nicole", language: "Inglês · 20 min", id: "jHQnb7RfI58" }, { title: "Yoga para iniciantes", author: "Yoga With Adriene", language: "Inglês · 20 min", id: "v7AYKMP6rOE" }] },
];
