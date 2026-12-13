# VYKO

**Organização pessoal para planejar o dia e continuar de onde você parou.**

O VYKO reúne tarefas, calendário, hábitos, estudos, metas, finanças, treino e nutrição em um só espaço. O painel mostra o que pede atenção hoje, guarda a prioridade de amanhã e dá acesso direto à próxima ação.

[**Acessar o VYKO**](https://vyko-umber.vercel.app/) · [Rodar localmente](#rodar-localmente) · [Arquitetura](docs/architecture/README.md) · [Documentação da API](docs/api/README.md)

[![CI](https://github.com/galvaocodes/VYKO/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/galvaocodes/VYKO/actions/workflows/ci.yml)

## O VYKO em uso

### Conheça o VYKO em 45 segundos

[![Assista à apresentação do VYKO no notebook e no celular](docs/images/vyko-apresentacao-video.webp)](https://cdn.jsdelivr.net/gh/galvaocodes/VYKO@main/docs/videos/vyko-apresentacao.mp4)

Acompanhe a rotina de Alex no painel, calendário, tarefas, hábitos, estudos, finanças e metas. Veja também como retomar um treino no celular e registrar refeições. A demonstração usa dados fictícios e a versão móvel do VYKO emulada no navegador.

[Arquivo MP4 no repositório](docs/videos/vyko-apresentacao.mp4) · [Demonstração da sincronização do treino](https://cdn.jsdelivr.net/gh/galvaocodes/VYKO@4954ad38dccb3b7503f8377626471ab7374d89ec/docs/videos/vyko-treino-notebook-celular.mp4)

**No notebook**, o painel reúne prioridades, próximos passos e os indicadores da rotina.

![Painel do VYKO no notebook com prioridades do dia, planejamento de amanhã e indicadores mensais](docs/images/vyko-notebook.webp)

**No celular**, a barra inferior mantém o Treino à mão. A sessão, o cardio e o histórico ficam acessíveis no mesmo espaço.

<img src="docs/images/vyko-celular.webp" width="340" alt="Painel de Treino do VYKO no celular com treino em andamento, gráfico semanal e barra inferior de navegação">

As capturas foram feitas na aplicação com dados fictícios. Nos vídeos, as fotos dos aparelhos são de [Tyler Read / PTPioneer (CC BY 2.0)](https://creativecommons.org/licenses/by/2.0/) e de [Teddyhtsai (CC0)](https://commons.wikimedia.org/wiki/File:Diverging_Lat_Pulldown_Machine.jpg).

## Uma decisão de produto para o portfólio

**Por que separar prioridade de prazo?** O prazo responde quando uma tarefa vence. A prioridade de amanhã responde por qual tarefa você quer começar. Uma apresentação pode vencer na sexta, mesmo que você queira revisá-la na quinta.

No painel, a pessoa escolhe essa tarefa em **Amanhã** e continua vendo o prazo original. No dia seguinte, a tarefa aparece primeiro na lista de atenção. O calendário mantém a data de entrega. No primeiro acesso, o painel ensina essa diferença em dois passos, criando uma tarefa real e escolhendo a prioridade de amanhã.

![Painel do VYKO com Revisar apresentação selecionada como prioridade de amanhã e o prazo original exibido abaixo](docs/images/vyko-prioridade-e-prazo.png)

## O que você pode fazer

| Área | Exemplo de uso |
| --- | --- |
| Painel e calendário | Definir a prioridade de amanhã, iniciar o foco de uma tarefa e retomar um treino em andamento. |
| Produtividade, hábitos e metas | Registrar tarefas, acompanhar hábitos e atualizar o progresso dos objetivos. |
| Estudos | Organizar matérias, usar o cronômetro de foco e acompanhar o histórico de sessões. |
| Finanças | Registrar movimentações, acompanhar o orçamento e analisar receitas e despesas. |
| Treino e nutrição | Registrar exercícios, cargas, cardio, refeições, fotos e peso. Consultar o histórico em outro dispositivo com a mesma conta. |

## Como foi construído

- **Frontend** com React, TypeScript e Vite. A navegação usa barra lateral no notebook e atalhos inferiores no celular.
- **API** com FastAPI, SQLAlchemy e PostgreSQL. O Alembic versiona as mudanças no banco.
- **Sincronização** por conta e por registro. Os dados antigos do navegador são importados ao abrir Treino ou Nutrição, e a API detecta quando outro dispositivo alterou o mesmo registro.
- **Publicação** no Vercel para o frontend, no Render para a API e no Neon para o banco de produção.

~~~text
VYKO/
├── .github/workflows/ci.yml  # Verificações do GitHub Actions
├── frontend/                # Interface web
├── backend/
│   ├── app/                 # API, modelos e regras do produto
│   ├── migrations/          # Migrações do PostgreSQL
│   └── tests/               # Testes unitários e de integração
├── docs/                    # Arquitetura, API, banco e instruções
└── .env.example             # Configuração local de exemplo
~~~

## Rodar localmente

Você precisa de **Python 3.14**, **Node.js 24**, **npm** e um banco **PostgreSQL**.

### 1. Prepare o banco e o ambiente

~~~bash
git clone https://github.com/galvaocodes/VYKO.git
cd VYKO
~~~

Crie um banco local vazio chamado `vyko`. Na raiz do repositório, copie `.env.example` para `.env` e preencha a conexão e a chave de assinatura.

~~~dotenv
DATABASE_URL=postgresql+psycopg://USUARIO:SENHA@localhost:5432/vyko
SECRET_KEY=SUBSTITUA_POR_UMA_CHAVE_LOCAL_ALEATORIA
FRONTEND_URL=http://localhost:5173
~~~

Para gerar a chave, rode `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Se a senha do PostgreSQL tiver caracteres reservados de URL, use a forma codificada na string de conexão.

### 2. Rode a API

**Windows (PowerShell)**

~~~powershell
cd backend
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
~~~

**macOS ou Linux**

~~~bash
cd backend
python3.14 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m uvicorn app.main:app --reload
~~~

A API fica em [localhost:8000](http://localhost:8000/) e a documentação interativa em [localhost:8000/docs](http://localhost:8000/docs).

### 3. Rode o frontend

Abra outro terminal na raiz do repositório.

~~~bash
cd frontend
npm ci
npm run dev
~~~

Abra [localhost:5173](http://localhost:5173/) e crie uma conta local. Se usar a API em outro endereço, defina `VITE_API_URL` em `frontend/.env.local`.

## Verificações

O GitHub Actions roda em pushes e pull requests para a `main`. Ele valida o frontend com ESLint e o build do Vite, aplica a cadeia de migrações em um PostgreSQL vazio e executa os testes da API.

- **Frontend.** Rode `npm run lint` e `npm run build` dentro de `frontend/`.
- **Backend.** Dentro de `backend/`, ative o ambiente virtual e instale `requirements-dev.txt`. Os testes usam SQLite temporário. Consulte os [comandos para rodar os testes](docs/requirements/README.md#testes-do-backend).

Projeto desenvolvido por [Mariana Galvão](https://github.com/galvaocodes).
