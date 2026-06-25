# MP Processos — Guia de Deploy

## Pré-requisitos
- Conta gratuita no [Supabase](https://supabase.com)
- Conta gratuita no [Vercel](https://vercel.com)
- [Git](https://git-scm.com) instalado
- [Node.js](https://nodejs.org) instalado (para o Vercel CLI)

---

## PASSO 1 — Criar o banco de dados no Supabase

1. Acesse https://supabase.com e crie uma conta (gratuita)
2. Clique em **New project** e dê um nome (ex: `mp-processos`)
3. Escolha uma senha para o banco e clique em **Create new project**
4. No menu lateral, vá em **SQL Editor**
5. Cole todo o conteúdo do arquivo `supabase.sql` e clique em **Run**
6. Vá em **Project Settings → API** e copie:
   - **Project URL** → `https://xyzxyz.supabase.co`
   - **anon / public key** → chave longa começando com `eyJ...`

---

## PASSO 2 — Configurar o app

Abra o arquivo `public/config.js` e substitua os valores:

```js
const SUPABASE_URL  = 'https://SEU-PROJETO.supabase.co';
const SUPABASE_KEY  = 'SUA-CHAVE-ANON-AQUI';
```

---

## PASSO 3 — Subir no Vercel

### Opção A — Via interface (mais fácil)

1. Crie um repositório no [GitHub](https://github.com) e suba esta pasta
2. Acesse https://vercel.com e faça login com GitHub
3. Clique em **Add New → Project**
4. Selecione o repositório `mp-processos`
5. Clique em **Deploy** — pronto!

O Vercel vai gerar um link como: `mp-processos.vercel.app`

### Opção B — Via terminal

```bash
npm install -g vercel
cd mp-processos
vercel
```

Siga as instruções no terminal. No final ele mostra o link do app.

---

## PASSO 4 — Trocar as senhas

Após o deploy, acesse o **Supabase → Table Editor → equipe** e troque as senhas dos usuários por senhas seguras.

Ou rode este SQL no SQL Editor:

```sql
update equipe set senha = 'NOVA_SENHA' where username = 'juliana';
```

---

## Estrutura de arquivos

```
mp-processos/
├── public/
│   ├── index.html   ← estrutura da página
│   ├── style.css    ← visual do app
│   ├── config.js    ← suas credenciais do Supabase
│   └── app.js       ← lógica do app
├── vercel.json      ← configuração do Vercel
├── supabase.sql     ← SQL para criar as tabelas
└── README.md        ← este arquivo
```

---

## Dúvidas?

Em caso de problemas, verifique:
- Se a URL e a chave do Supabase estão corretas em `config.js`
- Se o SQL foi executado com sucesso (sem erros em vermelho)
- Se o Vercel fez o deploy do branch correto
