# Interface web do VYKO

Aplicação em React e TypeScript, compilada com Vite.

~~~bash
npm ci
npm run dev
~~~

O servidor de desenvolvimento usa [localhost:5173](http://localhost:5173/). A API local usa `http://localhost:8000` por padrão. Para usar outro endereço, configure `VITE_API_URL` em `.env.local`.

- `npm run lint` executa o ESLint.
- `npm run build` gera a versão de produção em `dist/`.
- `npm run preview` serve o build localmente.

O [README principal](../README.md#rodar-localmente) inclui a preparação do PostgreSQL, as migrações e a inicialização da API.
