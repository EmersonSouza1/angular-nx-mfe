# Portal corporativo NX

Portal Angular **Zoneless** (Angular 22, Nx 24, Native Federation 22, TypeScript 6, Vitest 5, Vite 8 e Bootstrap 5) para centralizar os módulos corporativos com carregamento dinâmico de microfrontends em runtime.

## Arquitetura

- `apps/portal`: shell principal, autenticação, navegação responsiva com submenu expansível, rotas ocultas (`HiddenPathLocationStrategy`), registro dinâmico de MFEs, centro de notificações e `GlobalErrorHandler`.
- `apps/mfe-fiscal`: microfrontend fiscal (expõe `./routes`), com dashboard de indicadores unificado e listagem de obrigações fiscais (`FiscalObligationsService` com cache reativo).
- `libs/shared/contracts` (`type:contracts`, `scope:shared`): contratos estáveis e `InjectionToken`s (`PORTAL_RUNTIME_CONFIG`, `PORTAL_NOTIFICATIONS`, `PORTAL_EVENT_BUS`, `PortalModule`, `FiscalObligation`).
- `libs/shared/auth` (`type:auth`, `scope:shared`): `AuthService`, guards (`authGuard`, `guestGuard`, `permissionGuard`), provedores (`LocalAuthProvider` / `HttpAuthProvider` via `AUTH_PROVIDER`), e interceptors (`authInterceptor`, `httpResilienceInterceptor`).
- `libs/shared/ui` (`type:ui`, `scope:shared`): componentes visuais compartilhados (`SidenavComponent` responsivo com submenu, `PageHeaderComponent`, `EmptyStateComponent`, `ToastContainerComponent`) e design tokens.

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
  - `authMode: "local"` (padrão local): usa `LocalAuthProvider` com dois perfis de demonstração:
    - `admin@portal.local` / `123456` — **Ana Silva** (permissão `fiscal:read`)
    - `viewer@portal.local` / `123456` — **Carlos Lima** (sem permissão Fiscal)
  - `authMode: "http"`: usa `HttpAuthProvider` (`POST ${apiUrl}/auth/login`).
- A persistência usa `AUTH_STORAGE_MODE`: `'session'` (`sessionStorage`) em desenvolvimento e `'memory'` em produção (`environment.production === true`), evitando expor tokens em storage do navegador.
- `httpResilienceInterceptor` adiciona `X-Correlation-Id` e trata respostas `401` (limpa sessão e redireciona para `/login`) e `403` (notifica e redireciona para `/acesso-negado`).

## Configuração de runtime e registro dinâmico de MFEs

Antes do bootstrap Angular, o portal carrega e valida `/portal-config.json` (`runtime-config.loader.ts`), congelando o objeto com `Object.freeze`. Caso falhe, `renderBootstrapError` exibe uma tela segura de erro com opção de recarregar.

Além das URLs de APIs e dados públicos de autenticação, o manifesto permite configurar em runtime:

- `authMode`: `'local' | 'http'`
- `dataSourceMode`: `'demo' | 'http'` (alterna `DemoFiscalObligationsDataSource` e `HttpFiscalObligationsDataSource`)
- `modules`: lista dinâmica de módulos, permissões, remotes federados (`remoteName`, `exposedModule`, `exportName`) e submenus (`children`).

Nunca coloque `client_secret`, token ou senha em `portal-config.json`: todo o conteúdo é público no navegador.

## Federação e rotas ocultas

- O host inicializa a Native Federation com `federationManifestUrl` (localmente `assets/federation.manifest.json`) e registra rotas dinamicamente via `buildPortalRoutes`.
- `loadRemoteRoutes` envolve `loadRemoteModule` com fallback para `RemoteErrorComponent` caso um remote esteja indisponível.
- `HiddenPathLocationStrategy` mantém a barra de endereços do navegador em `/` durante a navegação interna entre shell e MFEs.

## Regras de fronteira no Nx

As dependências entre pacotes são validadas pelo ESLint (`@nx/enforce-module-boundaries`):

- `type:contracts`: sem dependências internas.
- `type:auth` e `type:ui`: podem depender apenas de `type:contracts`.
- `type:app`: pode depender de `type:contracts`, `type:auth` e `type:ui`, respeitando o escopo (`scope:portal` / `scope:fiscal` / `scope:shared`).

## Testes e CI

- **Unitários (Vitest 5 / Zoneless):** `npm run test` executa os testes das 3 libs e das 2 aplicações sem `zone.js`.
- **E2E (Playwright):** `npm run e2e` valida o fluxo completo de login, expansão do submenu Fiscal, carregamento do `mfe-fiscal`, persistência de sessão, logout e filtro por permissões.
- **CI (`.github/workflows/ci.yml`):** executa `nx format:check`, `nx affected` (`lint`, `test --coverage`, `build`) e o job `e2e` com Playwright Chromium.
