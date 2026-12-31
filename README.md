# SupraProjetos (React + Vite)

Gestor de projetos no estilo Monday: quadros com grupos coloridos, status, responsáveis, datas,
kanban com arrastar e soltar, linha do tempo, painel e atualizações por item.
O quadro inicial é o cronograma da PPP de Jaboatão dos Guararapes (44 marcos, com as fontes no edital, no contrato e nos anexos).

## Rodar
```bash
npm install
npm run dev      # desenvolvimento em http://localhost:5173
npm run build    # gera a pasta dist/ para publicar
```

## Acesso
- No primeiro acesso, a tela pede para criar a conta de **administrador**.
- O administrador cria usuários (Administração > Usuários) e define o acesso de cada um a cada quadro
  (Administração > Permissões):
  - **Sem acesso**: o quadro não aparece.
  - **Ver**: só leitura; pode escrever atualizações.
  - **Editar só os meus**: muda apenas os itens em que é o responsável.
  - **Editar**: cria e edita itens e define responsáveis.
  - **Gerenciar quadro**: tudo acima, mais grupos, exclusões e o nome do quadro.
- Administradores gerenciam todos os quadros e podem criar quadros novos.

## Importante: versão de demonstração
Os dados e as senhas (com hash SHA-256 e salt) ficam no `localStorage` do navegador. Isso quer dizer que:
- cada navegador tem a sua própria base, e os usuários não compartilham dados entre computadores;
- as permissões são aplicadas na tela, não num servidor.

Para uso em equipe, troque `src/store.js` por um backend com autenticação real (por exemplo, Supabase Auth +
Postgres com Row Level Security, usando a tabela de permissões por quadro). As funções do store
(`login`, `saveUser`, `setPerm`, `updateItem`…) já são a fronteira para essa troca.

## Estrutura
- `src/store.js`: dados, login, permissões e ações
- `src/App.jsx`: layout, menu lateral, Meu trabalho
- `src/Board.jsx`: Tabela, Kanban, Linha do tempo e Painel
- `src/ItemDrawer.jsx`: painel do item (campos, atualizações, fontes)
- `src/Admin.jsx`: usuários, permissões, quadros e atividade
- `src/seedData.json`: marcos do cronograma da PPP
