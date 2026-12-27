# Portal corporativo NX

Portal Angular **Zoneless** (Angular 22, Nx 24, Native Federation 22, TypeScript 6, Vitest 5, Vite 8 e Bootstrap 5) para centralizar os módulos corporativos com carregamento dinâmico de microfrontends em runtime.

## Arquitetura

- `apps/portal`: shell principal, autenticação, navegação responsiva com submenu expansível, rotas ocultas (`HiddenPathLocationStrategy` com preservação no reload), registro dinâmico de MFEs com retry sem reload, centro de notificações, `PortalTelemetryCenter` e `GlobalErrorHandler` dinâmico.
- `apps/mfe-fiscal`: microfrontend fiscal (expõe `./routes`), com dashboard de indicadores unificado, suporte standalone completo em `app.config.ts` e listagem de obrigações fiscais (`FiscalObligationsService` com cache reativo invalidado em erros e logout).
- `libs/shared/contracts` (`type:contracts`, `scope:shared`): contratos estáveis versionados (`package.json`) e `InjectionToken`s (`PORTAL_RUNTIME_CONFIG`, `PORTAL_NOTIFICATIONS`, `PORTAL_EVENT_BUS`, `PORTAL_TELEMETRY`, `PortalModule`, `FiscalObligation`).
- `libs/shared/auth` (`type:auth`, `scope:shared`): `AuthService` (com expiração e eventos `auth:login`/`auth:logout`), guards (`authGuard`, `guestGuard`, `permissionGuard`, `childPermissionGuard`), provedores (`LocalAuthProvider`, `HttpAuthProvider`, `BffAuthProvider` via `AUTH_PROVIDER`) e interceptors (`authInterceptor`, `httpResilienceInterceptor` com refresh em `401` e `X-Correlation-Id`).
- `libs/shared/ui` (`type:ui`, `scope:shared`): componentes visuais compartilhados (`SidenavComponent` responsivo com submenu, `PageHeaderComponent`, `EmptyStateComponent`, `ToastContainerComponent`), subset enxuto do Bootstrap 5 (`bootstrap-portal.scss`) e design tokens.

## Requisitos

- Node.js 22 LTS
- npm 10 ou superior

## Desenvolvimento

```bash
npm install --legacy-peer-deps
npm run start:all
```

Abra `http://localhost:4200`. O remote fiscal roda em `http://localhost:4201` e publica `remoteEntry.json`.

Comandos disponíveis:

```bash
npm run start:portal
npm run start:mfe-fiscal
npm run lint
npm run test
npm run build
npm run e2e
npm run format:check
npm run format:write
```

## Autenticação e sessão

- A rota `/login` exibe a tela de acesso integrada ao `AUTH_PROVIDER`:
  - `authMode: "local"` (padrão local, bloqueado em produção): usa `LocalAuthProvider` com dois perfis de demonstração (exibidos apenas fora de produção):
    - `admin@portal.local` / `123456` — **Ana Silva** (permissão `fiscal:read`)
    - `viewer@portal.local` / `123456` — **Carlos Lima** (sem permissão Fiscal)
  - `authMode: "http"`: usa `HttpAuthProvider` (`POST ${apiUrl}/auth/login`, `/auth/refresh` e `/auth/logout`).
  - `authMode: "bff"`: usa `BffAuthProvider` com cookies `HttpOnly` (`withCredentials: true`, restauração via `GET /auth/me`, sem `accessToken` em JS).
- A persistência usa `AUTH_STORAGE_MODE`: `'session'` (`sessionStorage`) em desenvolvimento local e `'memory'` em produção ou modo `'bff'`.
- `httpResilienceInterceptor` adiciona `X-Correlation-Id` (registrado em `PORTAL_TELEMETRY`), tenta um refresh silencioso em `401` quando suportado pelo provedor (caso contrário limpa sessão, emite `auth:logout` / `auth:unauthorized` e redireciona para `/login`) e trata `403` (notifica e redireciona para `/acesso-negado`).

## Configuração de runtime e registro dinâmico de MFEs

Antes do bootstrap Angular, o portal carrega e valida `/portal-config.json` e o manifesto de federação (`runtime-config.loader.ts`), congelando os objetos com `Object.freeze`. Caso falhe, `renderBootstrapError` exibe uma tela segura de erro com opção de recarregar.

Além das URLs de APIs e dados públicos de autenticação, o manifesto permite configurar em runtime:

- `authMode`: `'local' | 'http' | 'bff'`
- `dataSourceMode`: `'demo' | 'http'` (alterna `DemoFiscalObligationsDataSource` / `DemoPortalCatalogProvider` e `HttpFiscalObligationsDataSource` / `HttpPortalCatalogProvider`)
- `catalogUrl`: endpoint (ou JSON em modo `demo`, padrão `/portal-catalog.json`) carregado **após o login** pelo `PortalModuleRegistryService` para registrar novos módulos, remotes (`remoteEntry`) e telas dinâmicas via `router.resetConfig(...)` sem recarregar a aplicação.
- `modules`: lista dinâmica de módulos, permissões (pai e `children` validados via `canActivateChild`), remotes federados (`remoteName`, `exposedModule`, `exportName`, `remoteEntry` opcional), telas Server-Driven UI (`dynamicScreen`) e submenus (`children`).

Nunca coloque `client_secret`, token ou senha em `portal-config.json`: todo o conteúdo é público no navegador.

## Telas dinâmicas (3 estratégias integradas)

1. **Server-Driven UI (JSON → Tela em runtime — no Portal e nos MFEs):**
   `DynamicScreenRendererComponent`, `DynamicScreenPageComponent`, `DynamicScreenStoreService` e o helper `createDynamicScreenRoute` estão compartilhados em `@nxseed2/ui`, permitindo renderizar telas `crud`, `table` e `form` diretamente a partir de metadados `DynamicScreenSchema` (KPIs, filtros, tabela formatada e formulário reativo acessível) tanto no `portal` quanto dentro de qualquer MFE (com schema local ou via `schemaUrl` da API do domínio). Em modo local, `/portal-catalog.json` já traz os exemplos **Fornecedores homologados** (`/cadastros/fornecedores`) e **Abertura de solicitação interna** (`/cadastros/solicitacoes`).
2. **Catálogo dinâmico pós-login (Backend → Menu e Rotas):**
   Após autenticar (ou restaurar sessão), `PortalModuleRegistryService` consulta `PORTAL_CATALOG_PROVIDER`, mescla os módulos retornados com os módulos base, registra os schemas no `DynamicScreenStoreService`, atualiza o menu lateral via `signal` e reconfigura o Angular Router com `router.resetConfig(...)` (incluindo suporte a remotes federados descobertos dinamicamente via `remoteEntry`). No logout, o catálogo e as rotas voltam ao estado base.
3. **Scaffolding automatizado (Nx Generators em `tools/portal-generators`):**
   - Nova tela Angular (ou dinâmica com `--dynamic`) em um MFE existente:
     ```bash
     npm run gen:screen -- --name=relatorios --project=mfe-fiscal --label="Relatórios" --route=relatorios
     npm run gen:screen -- --name=centros-custo --project=mfe-fiscal --label="Centros de custo" --dynamic --layout=crud
     ```
   - Novo microfrontend federado completo (tradicional ou `--dynamic`, já registrado no manifesto, `portal-config.json`, ESLint e `package.json`):
     ```bash
     npm run gen:mfe -- --name=financeiro --label="Financeiro" --port=4202
     npm run gen:mfe -- --name=rh --label="Recursos Humanos" --port=4203 --dynamic --layout=crud
     ```
   - Nova tela Server-Driven UI (JSON) no catálogo:
     ```bash
     npm run gen:dynamic-screen -- --id=clientes --moduleId=cadastros --label="Clientes" --layout=crud
     ```

## Federação e rotas ocultas

- O host inicializa a Native Federation com `autoShareScope({ level: 'minor' })`, `integrityHashes: true` e registra rotas dinamicamente via `buildPortalRoutes`.
- `loadRemoteRoutes` envolve `loadRemoteModule` com timeout + retry exponencial e fallback para `RemoteErrorComponent`, cujo botão de retry reseta as rotas via `PORTAL_REMOTE_RETRY` sem recarregar a página (preservando sessão em memória).
- `HiddenPathLocationStrategy` mantém a barra de endereços do navegador em `/` durante a navegação interna entre shell e MFEs e restaura `history.state.__portalUrl` em recarregamentos (F5).

## Regras de fronteira no Nx

As dependências entre pacotes são validadas pelo ESLint (`@nx/enforce-module-boundaries`):

- `type:contracts`: sem dependências internas.
- `type:auth` e `type:ui`: podem depender apenas de `type:contracts`.
- `type:app`: pode depender de `type:contracts`, `type:auth` e `type:ui`, respeitando o escopo (`scope:portal` / `scope:fiscal` / `scope:shared`).

## Testes e CI

- **Unitários (Vitest 5 / Zoneless):** `npm run test` executa os testes das 3 libs e das 2 aplicações sem `zone.js`.
- **E2E (Playwright):** `npm run e2e` valida o fluxo completo de login, expansão do submenu Fiscal, carregamento do `mfe-fiscal`, persistência de sessão, logout e filtro por permissões.
- **CI (`.github/workflows/ci.yml`):** executa `nx format:check`, `nx affected` (`lint`, `test --coverage`, `build`) e o job `e2e` com Playwright Chromium.
