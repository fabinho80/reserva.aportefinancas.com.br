# Aporte Finanças — Reserva de Emergência (GitHub Pages)

Projeto estático (HTML/CSS/JS) com:
- **Calculadora** (despesas + ajuste por risco)
- **Plano de aporte** (quanto aportar por mês para atingir a meta em X meses, com ou sem rendimento)
- **Baixar PDF** (usa o recurso do navegador: Imprimir → Salvar como PDF, com layout limpo via CSS de impressão)
- **Link compartilhável** (salva as entradas na URL)

---

## 1) Como publicar no GitHub Pages
1. Crie um repositório e faça upload de:
   - `index.html`
   - `styles.css`
   - `app.js`
   - pasta `assets/` (com `logo.png`)
2. Vá em **Settings → Pages**
3. Em **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **main**
   - Folder: **/ (root)**
4. Abra o link gerado.

---

## 2) Domínio personalizado (custom domain)
> Para configurar um domínio você precisa informar **qual domínio** vai usar.

Passo a passo:
1. Em **Settings → Pages**, em **Custom domain**, digite seu domínio (ex.: `reserva.seudominio.com`)
2. Marque **Enforce HTTPS** (depois que o certificado aparecer)
3. Configure o DNS:
   - Para **subdomínio** (`reserva.seudominio.com`): crie um **CNAME** apontando para `<seu-usuario>.github.io`
   - Para **domínio raiz** (`seudominio.com`): crie **A records** apontando para os IPs do GitHub Pages (veja a doc oficial do GitHub)
4. (Opcional) Se preferir “na raça”, crie um arquivo `CNAME` na raiz do repositório contendo somente o domínio.

Neste ZIP há um arquivo `CNAME_TEMPLATE.txt` para você editar e renomear para `CNAME`.

---

## 3) Baixar PDF
Clique em **Baixar PDF** → abre a impressão do navegador já formatada para salvar como PDF.

---

## 4) Ajustes fáceis no modelo
- Meses recomendados: edite `computeMonths()` em `app.js`.
- Colchão inicial: edite `computeStarter()` em `app.js`.
- Aporte mensal: fórmula em `computePMT()` em `app.js`.
