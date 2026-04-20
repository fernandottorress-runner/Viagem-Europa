# Roteiro de Viagem — PWA (offline + 2 usuários)

App web que funciona como app no iPhone. Sem App Store, sem Xcode, sem $99/ano.

## O que é

- **PWA (Progressive Web App):** um site que vira ícone no celular. Funciona offline.
- **Stack:** Next.js 14 + TailwindCSS + Dexie (IndexedDB offline) + Supabase (sync) + SheetJS (Excel).
- **Sync:** em tempo real entre os 2 iPhones via Supabase (grátis até 500 MB — você vai usar ~1 MB).
- **Segurança:** cada viagem tem um UUID impossível de adivinhar. Quem tiver o link, entra. Mesmo modelo do link de Google Docs.

---

## Passo a passo — do zero até rodando (~30 min)

Você precisa de 3 contas grátis. Não precisa instalar nada no computador além do Node (pra rodar 1 comando).

### 1. Criar conta no Supabase (banco de sync)

1. Vá em [supabase.com](https://supabase.com) → **Start your project** → login com GitHub/Google.
2. **New Project**:
   - Name: `roteiro-viagem`
   - Database password: qualquer coisa forte (salve num gerenciador).
   - Region: `South America (São Paulo)` se aparecer, senão qualquer uma.
   - Plan: **Free**.
3. Espera ~2 min o projeto ficar pronto.
4. No menu lateral, vá em **SQL Editor** → **New query**.
5. Abra o arquivo `supabase/schema.sql` deste pacote, **copie todo o conteúdo**, cole no editor do Supabase, clique **Run**.
6. No menu lateral, vá em **Project Settings → API**. Anote 2 valores:
   - **Project URL** (ex.: `https://xxxxxxxxxx.supabase.co`)
   - **anon public** (chave longa começando com `eyJ…`)

### 2. Criar conta no GitHub (onde o código vai morar)

1. Se já tem, pula. Senão [github.com/signup](https://github.com/signup).
2. Crie um repositório novo: **New repository** → nome `roteiro-pwa` → **Private** → Create.
3. Deixa a aba aberta.

### 3. Subir o código pro GitHub

**Opção A — via interface (mais fácil, sem terminal):**

1. No repositório recém-criado, clique em **uploading an existing file**.
2. Arraste **todos os arquivos e pastas** desta pasta `roteiro-pwa/` (menos `node_modules` se existir) pra dentro do GitHub.
3. Na parte de baixo, **Commit changes**.

**Opção B — via terminal (se você já usa git):**

```bash
cd roteiro-pwa
git init
git add .
git commit -m "primeira versão"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/roteiro-pwa.git
git push -u origin main
```

### 4. Deploy no Vercel (gera a URL pública)

1. Vá em [vercel.com](https://vercel.com) → **Sign up with GitHub**.
2. **Add New → Project** → escolha o repositório `roteiro-pwa`.
3. Na tela de configuração, role pra baixo até **Environment Variables** e adicione **duas**:
   - `NEXT_PUBLIC_SUPABASE_URL` = o Project URL que você anotou.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = a anon key que você anotou.
4. Clique **Deploy**.
5. Espera ~2 min. No fim, o Vercel te dá uma URL tipo `https://roteiro-pwa-xxx.vercel.app`.

Pronto. O app tá no ar.

### 5. Instalar no iPhone (dono)

1. Abra o **Safari** no iPhone (tem que ser Safari — Chrome não instala PWA no iOS).
2. Abra a URL do Vercel.
3. Toque no botão de compartilhar (quadrado com seta pra cima).
4. Role até **Adicionar à Tela de Início** → **Adicionar**.
5. O ícone aparece na tela inicial. Abra por ele — não tem barra do Safari, parece app.

### 6. Importar o Excel e compartilhar

1. Envie o arquivo `Roteiro_Viagem_Preenchido.xlsx` pro iPhone (AirDrop, Mail, iCloud Drive — qualquer um).
2. Abra o app → aba **Ajustes** → **Importar Excel** → selecione o arquivo.
3. Confira a prévia (destinos, dias, itens da mala) → **Importar agora**.
4. Ainda em Ajustes → **Compartilhar com outro iPhone** → **Ver link** → **Compartilhar…** → mande por WhatsApp/Mensagens pra outra pessoa.

### 7. Instalar no 2º iPhone

1. A outra pessoa recebe o link e abre no **Safari**.
2. O app carrega e puxa a viagem automaticamente (a URL tem `?trip=UUID`).
3. Ela também faz **Adicionar à Tela de Início**.
4. Pronto. Os dois editam, sincroniza em segundos.

---

## Durante a viagem

- **Offline:** funciona normal. O que você editar entra numa fila local.
- **Online:** sincroniza automático em segundos (realtime do Supabase).
- **Indicador:** o status ("Sincronizado" / "Offline" / "Sincronizando") aparece no topo da tela.

---

## Como mexer no código depois

Se quiser mudar cores, adicionar um campo, etc:

1. Edita o arquivo direto no GitHub (cada arquivo tem um lápis no canto superior direito).
2. Commit changes.
3. Vercel redeploy sozinho em ~1 min.
4. Os iPhones pegam a nova versão na próxima abertura.

---

## Rodar localmente (opcional, pra desenvolver)

```bash
cd roteiro-pwa
cp .env.local.example .env.local
# edita .env.local com suas chaves do Supabase
npm install
npm run dev
# abre http://localhost:3000
```

---

## Troubleshooting

| Sintoma | Causa | Fix |
|---|---|---|
| "Nenhuma viagem ainda" depois de entrar por link | URL sem `?trip=...` ou Supabase sem chaves | Confere env vars no Vercel e a URL compartilhada |
| Sync não acontece | Env vars erradas | Project Settings → Environment Variables no Vercel; clique em Redeploy |
| Import do Excel falha | Arquivo corrompido ou sem a aba "ROTEIRO" | Abre no Numbers/Excel e salva de novo como .xlsx |
| App não instala no iPhone | Abriu no Chrome, não no Safari | Use Safari |
| Mudei algo mas iPhone mostra versão antiga | Service Worker cacheou | Feche o app, reabra duas vezes; ou limpe cache do Safari em Ajustes iOS |

---

## Limites do plano grátis do Supabase

- 500 MB de banco (seu uso: ~1 MB, folga absurda).
- 2 GB de tráfego/mês (você vai usar <10 MB).
- **Projetos pausam após 7 dias sem uso** no free tier. Se acontecer, vá no painel e clique "Restore" — dados continuam lá.

---

## Custo total

**R$ 0,00 / mês.** Tudo dentro dos planos grátis.

Se em algum momento você quiser domínio próprio (ex.: `roteiro.seunome.com`), o Vercel faz em 2 cliques — só paga o domínio (~R$ 50/ano na Registro.br ou Cloudflare).
