'use strict';

const { formatFiles, updateJson } = require('@nx/devkit');
const {
  toKebabCase,
  toPascalCase,
  toTitleLabel,
  toUpperSnakeCase,
} = require('../../utils/naming');
const { buildDefaultSchema } = require('../../utils/schema-template');

async function mfeGenerator(tree, options) {
  const domain = toKebabCase(options.name).replace(/^mfe-/, '');
  if (!domain) {
    throw new Error('Informe um nome válido para o microfrontend.');
  }

  const projectName = `mfe-${domain}`;
  const projectRoot = `apps/${projectName}`;
  if (tree.exists(`${projectRoot}/project.json`)) {
    throw new Error(`O microfrontend "${projectName}" já existe.`);
  }

  const label = options.label?.trim() || toTitleLabel(domain);
  const port = Number(options.port) || 4202;
  const permission = options.permission?.trim() || `${domain}:read`;
  const pascalDomain = toPascalCase(domain);
  const routesExportName = `MFE_${toUpperSnakeCase(domain)}_ROUTES`;

  tree.write(
    `${projectRoot}/project.json`,
    JSON.stringify(
      {
        name: projectName,
        $schema: '../../node_modules/nx/schemas/project-schema.json',
        projectType: 'application',
        prefix: 'app',
        sourceRoot: `${projectRoot}/src`,
        tags: ['type:app', `scope:${domain}`],
        targets: {
          build: {
            executor: '@angular-architects/native-federation:build',
            options: {},
            configurations: {
              production: { target: `${projectName}:esbuild:production` },
              development: {
                target: `${projectName}:esbuild:development`,
                dev: true,
              },
            },
            defaultConfiguration: 'production',
          },
          esbuild: {
            executor: '@angular/build:application',
            outputs: ['{options.outputPath}'],
            options: {
              outputPath: `dist/${projectRoot}`,
              browser: `${projectRoot}/src/main.ts`,
              polyfills: ['es-module-shims'],
              tsConfig: `${projectRoot}/tsconfig.app.json`,
              inlineStyleLanguage: 'scss',
              stylePreprocessorOptions: {
                sass: {
                  silenceDeprecations: [
                    'import',
                    'global-builtin',
                    'color-functions',
                    'if-function',
                  ],
                },
              },
              assets: [{ glob: '**/*', input: `${projectRoot}/public` }],
              styles: [
                'libs/shared/ui/src/styles/bootstrap-portal.scss',
                'libs/shared/ui/src/styles/design-tokens.scss',
                `${projectRoot}/src/styles.scss`,
              ],
            },
            configurations: {
              production: {
                budgets: [
                  {
                    type: 'initial',
                    maximumWarning: '500kb',
                    maximumError: '1mb',
                  },
                  {
                    type: 'anyComponentStyle',
                    maximumWarning: '4kb',
                    maximumError: '8kb',
                  },
                ],
                outputHashing: 'all',
              },
              development: {
                optimization: false,
                extractLicenses: false,
                sourceMap: true,
              },
            },
            defaultConfiguration: 'production',
          },
          serve: {
            continuous: true,
            executor: '@angular-architects/native-federation:build',
            options: {
              target: `${projectName}:serve-original:development`,
              rebuildDelay: 0,
              dev: true,
              port,
            },
          },
          'serve-original': {
            continuous: true,
            executor: '@angular/build:dev-server',
            configurations: {
              production: { buildTarget: `${projectName}:esbuild:production` },
              development: {
                buildTarget: `${projectName}:esbuild:development`,
              },
            },
            defaultConfiguration: 'development',
          },
          test: {
            executor: '@angular/build:unit-test',
            options: {
              runner: 'vitest',
              buildTarget: `${projectName}:esbuild:development`,
              tsConfig: `${projectRoot}/tsconfig.spec.json`,
            },
          },
          'serve-static': {
            continuous: true,
            executor: '@nx/web:file-server',
            options: {
              buildTarget: `${projectName}:build`,
              port,
              staticFilePath: `dist/${projectRoot}/browser`,
              spa: true,
            },
          },
        },
      },
      null,
      2,
    ),
  );

  tree.write(
    `${projectRoot}/federation.config.js`,
    `const {
  withNativeFederation,
  fromPackageJson,
  shareAngularLocales,
  autoShareScope,
} = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  name: '${projectName}',
  shareScope: autoShareScope({ level: 'minor' }),
  exposes: {
    './routes': './${projectRoot}/src/app/app.routes.ts',
  },
  shared: {
    ...fromPackageJson({
      singleton: true,
      strictVersion: true,
      requiredVersion: 'auto',
    })
      .patch(['@angular/*'], { includeSecondaries: { keepAll: true } })
      .get(),
    ...shareAngularLocales(['pt']),
  },
  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],
  features: {
    ignoreUnusedDeps: true,
    denseExternals: true,
    integrityHashes: true,
  },
});
`,
  );

  tree.write(
    `${projectRoot}/eslint.config.mjs`,
    `import nx from '@nx/eslint-plugin';
import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  ...nx.configs['flat/angular'],
  ...nx.configs['flat/angular-template'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'app',
          style: 'kebab-case',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    rules: {},
  },
];
`,
  );

  tree.write(
    `${projectRoot}/tsconfig.json`,
    JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: {
          strict: true,
          noImplicitOverride: true,
          noPropertyAccessFromIndexSignature: true,
          noImplicitReturns: true,
          noFallthroughCasesInSwitch: true,
          isolatedModules: true,
          target: 'es2022',
          moduleResolution: 'bundler',
          emitDecoratorMetadata: false,
          module: 'preserve',
        },
        angularCompilerOptions: {
          enableI18nLegacyMessageIdFormat: false,
          strictInjectionParameters: true,
          strictInputAccessModifiers: true,
          strictTemplates: true,
        },
        files: [],
        include: [],
        references: [
          { path: './tsconfig.app.json' },
          { path: './tsconfig.spec.json' },
        ],
      },
      null,
      2,
    ),
  );

  tree.write(
    `${projectRoot}/tsconfig.app.json`,
    JSON.stringify(
      {
        extends: './tsconfig.json',
        compilerOptions: {
          outDir: '../../dist/out-tsc',
          types: [],
        },
        include: ['src/**/*.ts'],
        exclude: ['src/**/*.spec.ts', 'src/**/*.test.ts'],
      },
      null,
      2,
    ),
  );

  tree.write(
    `${projectRoot}/tsconfig.spec.json`,
    JSON.stringify(
      {
        extends: './tsconfig.json',
        compilerOptions: {
          outDir: '../../dist/out-tsc',
          types: ['vitest/globals'],
        },
        include: ['src/**/*.ts', 'src/**/*.d.ts'],
      },
      null,
      2,
    ),
  );

  tree.write(
    `${projectRoot}/public/favicon.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#0d6efd"/></svg>\n`,
  );

  tree.write(
    `${projectRoot}/src/index.html`,
    `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Módulo ${label}</title>
    <base href="/" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" type="image/x-icon" href="favicon.svg" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>
`,
  );

  tree.write(
    `${projectRoot}/src/main.ts`,
    `import { initFederation } from '@angular-architects/native-federation';

initFederation()
  .then(() => import('./bootstrap'))
  .catch((err) => console.error('Falha ao iniciar o módulo ${domain}', err));
`,
  );

  tree.write(
    `${projectRoot}/src/bootstrap.ts`,
    `import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
`,
  );

  tree.write(`${projectRoot}/src/styles.scss`, '/* Estilos do MFE */\n');
  tree.write(`${projectRoot}/src/app/app.html`, '<router-outlet />\n');
  tree.write(`${projectRoot}/src/app/app.scss`, '');

  tree.write(
    `${projectRoot}/src/app/app.ts`,
    `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  imports: [RouterModule],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected title = '${projectName}';
}
`,
  );

  tree.write(
    `${projectRoot}/src/app/app.config.ts`,
    `import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { authInterceptor, httpResilienceInterceptor } from '@nxseed2/auth';
import {
  PORTAL_EVENT_BUS,
  PORTAL_NOTIFICATIONS,
  PORTAL_RUNTIME_CONFIG,
  PortalEvent,
  PortalNotification,
  PortalRuntimeConfig,
} from '@nxseed2/contracts';
import { Subject } from 'rxjs';
import { appRoutes } from './app.routes';

registerLocaleData(localePt, 'pt-BR');

const STANDALONE_RUNTIME_CONFIG: PortalRuntimeConfig = Object.freeze({
  environment: Object.freeze({
    name: 'standalone',
    label: 'MFE ${label} (Standalone)',
    production: false,
  }),
  federationManifestUrl: '',
  apiUrl: 'http://localhost:8080/api',
  apiVersion: 'v1',
  rootUrl: 'http://localhost:${port}',
  systemId: '${projectName}-standalone',
  apiCore: 'http://localhost:8080/core',
  apiNotificationUrl: 'http://localhost:8080/notifications',
  systemExternalCode: '${toUpperSnakeCase(projectName)}',
  auth: Object.freeze({
    clientId: 'standalone',
    authority: 'http://localhost:${port}',
    redirectUri: 'http://localhost:${port}',
  }),
  authMode: 'local',
  dataSourceMode: 'demo',
});

function createStandaloneNotifications() {
  const items = signal<readonly PortalNotification[]>([]);
  let seq = 0;
  return {
    notifications: items.asReadonly(),
    notify: (input: Omit<PortalNotification, 'id'>) => {
      const id = \`standalone-notif-\${++seq}\`;
      items.update((list) => [...list, { ...input, id }]);
      return id;
    },
    dismiss: (id: string) => {
      items.update((list) => list.filter((item) => item.id !== id));
    },
    clear: () => items.set([]),
  };
}

function createStandaloneEventBus() {
  const subject = new Subject<PortalEvent>();
  return {
    events$: subject.asObservable(),
    emit: (event: PortalEvent) => subject.next(event),
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    provideRouter(appRoutes),
    provideHttpClient(
      withInterceptors([authInterceptor, httpResilienceInterceptor]),
    ),
    { provide: PORTAL_RUNTIME_CONFIG, useValue: STANDALONE_RUNTIME_CONFIG },
    {
      provide: PORTAL_NOTIFICATIONS,
      useFactory: createStandaloneNotifications,
    },
    {
      provide: PORTAL_EVENT_BUS,
      useFactory: createStandaloneEventBus,
    },
  ],
};
`,
  );

  if (options.dynamic) {
    const schemaConstName = `${toUpperSnakeCase(domain)}_SCREEN_SCHEMA`;
    const schemaUrl = options.schemaUrl?.trim();
    const layout = options.layout || 'crud';

    if (!schemaUrl) {
      const schemaObj = buildDefaultSchema(
        domain,
        `Módulo ${label}`,
        layout,
        `Microfrontend ${label}`,
      );

      tree.write(
        `${projectRoot}/src/app/${domain}.schema.ts`,
        `import { DynamicScreenSchema } from '@nxseed2/contracts';

export const ${schemaConstName}: DynamicScreenSchema = ${JSON.stringify(
          schemaObj,
          null,
          2,
        )};
`,
      );

      tree.write(
        `${projectRoot}/src/app/${domain}.schema.spec.ts`,
        `import { createDynamicScreenRoute } from '@nxseed2/ui';
import { ${schemaConstName} } from './${domain}.schema';

describe('${schemaConstName}', () => {
  it('defines a valid dynamic MFE root screen schema and route', () => {
    const route = createDynamicScreenRoute('', ${schemaConstName});
    expect(${schemaConstName}.id).toBe('${domain}');
    expect(${schemaConstName}.layout).toBe('${layout}');
    expect(route.path).toBe('');
  });
});
`,
      );

      tree.write(
        `${projectRoot}/src/app/app.routes.ts`,
        `import { Route } from '@angular/router';
import { createDynamicScreenRoute } from '@nxseed2/ui';
import { ${schemaConstName} } from './${domain}.schema';

export const ${routesExportName}: Route[] = [
  createDynamicScreenRoute('', ${schemaConstName}),
];

export const appRoutes: Route[] = ${routesExportName};
`,
      );
    } else {
      tree.write(
        `${projectRoot}/src/app/app.routes.ts`,
        `import { Route } from '@angular/router';
import { createDynamicScreenRoute } from '@nxseed2/ui';

export const ${routesExportName}: Route[] = [
  createDynamicScreenRoute('', {
    schemaId: '${domain}',
    schemaUrl: '${schemaUrl}',
  }),
];

export const appRoutes: Route[] = ${routesExportName};
`,
      );
    }
  } else {
    const dashboardClass = `${pascalDomain}DashboardComponent`;
    const dashboardFile = `${domain}-dashboard.component`;

    tree.write(
      `${projectRoot}/src/app/${dashboardFile}.ts`,
      `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PORTAL_EVENT_BUS } from '@nxseed2/contracts';
import { PageHeaderComponent } from '@nxseed2/ui';

@Component({
  selector: 'app-${domain}-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent],
  template: \`
    <section class="container-fluid px-0">
      <lib-page-header
        eyebrow="Microfrontend"
        title="Módulo ${label}"
        description="Visão geral do microfrontend ${projectName}."
      />
      <div class="card shadow-sm">
        <div class="card-body">
          <p class="text-body-secondary mb-0">
            Microfrontend ${projectName} pronto para novas telas.
          </p>
        </div>
      </div>
    </section>
  \`,
})
export class ${dashboardClass} {
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });

  constructor() {
    this.eventBus?.emit({
      type: 'navigation:title',
      title: 'Módulo ${label}',
    });
  }
}
`,
    );

    tree.write(
      `${projectRoot}/src/app/${dashboardFile}.spec.ts`,
      `import { TestBed } from '@angular/core/testing';
import { ${dashboardClass} } from './${dashboardFile}';

describe('${dashboardClass}', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [${dashboardClass}],
    }).compileComponents();
  });

  it('renders module heading', async () => {
    const fixture = TestBed.createComponent(${dashboardClass});
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('Módulo ${label}');
  });
});
`,
    );

    tree.write(
      `${projectRoot}/src/app/app.routes.ts`,
      `import { Route } from '@angular/router';
import { ${dashboardClass} } from './${dashboardFile}';

export const ${routesExportName}: Route[] = [
  { path: '', component: ${dashboardClass} },
];

export const appRoutes: Route[] = ${routesExportName};
`,
    );
  }

  const manifestPath = 'apps/portal/src/assets/federation.manifest.json';
  if (tree.exists(manifestPath)) {
    updateJson(tree, manifestPath, (manifest) => {
      manifest[projectName] = `http://localhost:${port}/remoteEntry.json`;
      return manifest;
    });
  }

  const portalConfigPath = 'apps/portal/public/portal-config.json';
  if (tree.exists(portalConfigPath)) {
    updateJson(tree, portalConfigPath, (config) => {
      config.modules = Array.isArray(config.modules) ? config.modules : [];
      if (!config.modules.some((mod) => mod.id === domain)) {
        config.modules.push({
          id: domain,
          label,
          description: options.dynamic
            ? `Microfrontend ${label} com telas dinâmicas Server-Driven UI.`
            : `Microfrontend ${label} federado via Native Federation.`,
          route: `/${domain}`,
          requiredPermission: permission,
          remote: {
            remoteName: projectName,
            exposedModule: './routes',
            exportName: routesExportName,
          },
          children: [
            {
              id: `${domain}-dashboard`,
              label: 'Visão geral',
              route: `/${domain}`,
              requiredPermission: permission,
            },
          ],
        });
      }
      return config;
    });
  }

  const eslintPath = 'eslint.config.mjs';
  if (tree.exists(eslintPath)) {
    const eslintSource = tree.read(eslintPath, 'utf-8') || '';
    const scopeTag = `scope:${domain}`;
    if (!eslintSource.includes(scopeTag)) {
      const constraintSnippet = `            {
              sourceTag: '${scopeTag}',
              onlyDependOnLibsWithTags: ['scope:shared', '${scopeTag}'],
            },`;
      const updated = eslintSource.replace(
        /(sourceTag: 'scope:fiscal',[\s\S]*?\},)/,
        `$1\n${constraintSnippet}`,
      );
      tree.write(eslintPath, updated);
    }
  }

  if (tree.exists('package.json')) {
    updateJson(tree, 'package.json', (pkg) => {
      pkg.scripts = pkg.scripts || {};
      pkg.scripts[`start:${projectName}`] = `nx serve ${projectName}`;
      return pkg;
    });
  }

  await formatFiles(tree);
}

module.exports = mfeGenerator;
module.exports.default = mfeGenerator;
