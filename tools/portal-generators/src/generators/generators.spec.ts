import { addProjectConfiguration, readJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';

const screenGenerator = require('./screen/generator.js');
const mfeGenerator = require('./mfe/generator.js');
const dynamicScreenGenerator = require('./dynamic-screen/generator.js');

describe('portal-generators', () => {
  it('screen generator creates component/spec, updates MFE routes, and adds submenu in portal-config.json', async () => {
    const tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'mfe-fiscal', {
      root: 'apps/mfe-fiscal',
      sourceRoot: 'apps/mfe-fiscal/src',
      projectType: 'application',
    });
    tree.write(
      'apps/mfe-fiscal/src/app/app.routes.ts',
      `import { Route } from '@angular/router';

export const MFE_FISCAL_ROUTES: Route[] = [
  { path: '', component: Object as never },
];
`,
    );
    tree.write(
      'apps/portal/public/portal-config.json',
      JSON.stringify({
        modules: [
          {
            id: 'fiscal',
            label: 'Fiscal',
            route: '/fiscal',
            requiredPermission: 'fiscal:read',
            remote: {
              remoteName: 'mfe-fiscal',
              exposedModule: './routes',
              exportName: 'MFE_FISCAL_ROUTES',
            },
            children: [],
          },
        ],
      }),
    );

    await screenGenerator(tree, {
      name: 'relatorios-mensais',
      project: 'mfe-fiscal',
      label: 'Relatórios mensais',
      route: 'relatorios',
    });

    expect(
      tree.exists('apps/mfe-fiscal/src/app/relatorios-mensais.component.ts'),
    ).toBe(true);
    expect(
      tree.exists(
        'apps/mfe-fiscal/src/app/relatorios-mensais.component.spec.ts',
      ),
    ).toBe(true);

    const routesText = tree.read(
      'apps/mfe-fiscal/src/app/app.routes.ts',
      'utf-8',
    );
    expect(routesText).toContain("path: 'relatorios'");
    expect(routesText).toContain('RelatoriosMensaisComponent');

    const portalConfig = readJson(
      tree,
      'apps/portal/public/portal-config.json',
    );
    expect(portalConfig.modules[0].children).toEqual([
      {
        id: 'fiscal-relatorios-mensais',
        label: 'Relatórios mensais',
        route: '/fiscal/relatorios',
        requiredPermission: 'fiscal:read',
      },
    ]);
  });

  it('mfe generator scaffolds a federated Angular MFE and wires manifest, portal-config, eslint, and scripts', async () => {
    const tree = createTreeWithEmptyWorkspace();
    tree.write(
      'apps/portal/src/assets/federation.manifest.json',
      JSON.stringify({
        'mfe-fiscal': 'http://localhost:4201/remoteEntry.json',
      }),
    );
    tree.write(
      'apps/portal/public/portal-config.json',
      JSON.stringify({ modules: [] }),
    );
    tree.write(
      'eslint.config.mjs',
      `export default [
  {
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          depConstraints: [
            {
              sourceTag: 'scope:fiscal',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:fiscal'],
            },
          ],
        },
      ],
    },
  },
];`,
    );

    await mfeGenerator(tree, {
      name: 'financeiro',
      label: 'Financeiro',
      port: 4202,
    });

    expect(tree.exists('apps/mfe-financeiro/project.json')).toBe(true);
    expect(tree.exists('apps/mfe-financeiro/federation.config.js')).toBe(true);
    expect(tree.exists('apps/mfe-financeiro/src/app/app.routes.ts')).toBe(true);
    expect(
      tree.exists(
        'apps/mfe-financeiro/src/app/financeiro-dashboard.component.ts',
      ),
    ).toBe(true);

    const manifest = readJson(
      tree,
      'apps/portal/src/assets/federation.manifest.json',
    );
    expect(manifest['mfe-financeiro']).toBe(
      'http://localhost:4202/remoteEntry.json',
    );

    const portalConfig = readJson(
      tree,
      'apps/portal/public/portal-config.json',
    );
    expect(portalConfig.modules[0]).toMatchObject({
      id: 'financeiro',
      label: 'Financeiro',
      route: '/financeiro',
      requiredPermission: 'financeiro:read',
      remote: {
        remoteName: 'mfe-financeiro',
        exposedModule: './routes',
        exportName: 'MFE_FINANCEIRO_ROUTES',
      },
    });

    const eslintContent = tree.read('eslint.config.mjs', 'utf-8');
    expect(eslintContent).toContain("sourceTag: 'scope:financeiro'");

    const pkg = readJson(tree, 'package.json');
    expect(pkg.scripts['start:mfe-financeiro']).toBe('nx serve mfe-financeiro');
  });

  it('dynamic-screen generator adds a Server-Driven UI schema and menu child to portal-catalog.json', async () => {
    const tree = createTreeWithEmptyWorkspace();
    tree.write(
      'apps/portal/public/portal-catalog.json',
      JSON.stringify({
        modules: [
          {
            id: 'cadastros',
            label: 'Cadastros dinâmicos',
            route: '/cadastros',
            requiredPermission: 'cadastros:read',
            children: [],
          },
        ],
        screens: {},
      }),
    );

    await dynamicScreenGenerator(tree, {
      id: 'clientes',
      label: 'Clientes',
      moduleId: 'cadastros',
      layout: 'crud',
    });

    const catalog = readJson(tree, 'apps/portal/public/portal-catalog.json');
    expect(catalog.modules[0].children).toEqual([
      {
        id: 'cadastros-clientes',
        label: 'Clientes',
        route: '/cadastros/clientes',
        requiredPermission: 'cadastros:read',
        dynamicScreen: { schemaId: 'clientes' },
      },
    ]);
    expect(catalog.screens.clientes).toMatchObject({
      id: 'clientes',
      title: 'Clientes',
      layout: 'crud',
    });
  });

  it('screen generator with dynamic=true creates schema/spec and registers createDynamicScreenRoute in MFE', async () => {
    const tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'mfe-fiscal', {
      root: 'apps/mfe-fiscal',
      sourceRoot: 'apps/mfe-fiscal/src',
      projectType: 'application',
    });
    tree.write(
      'apps/mfe-fiscal/src/app/app.routes.ts',
      `import { Route } from '@angular/router';

export const MFE_FISCAL_ROUTES: Route[] = [
  { path: '', component: Object as never },
];
`,
    );
    tree.write(
      'apps/portal/public/portal-config.json',
      JSON.stringify({
        modules: [
          {
            id: 'fiscal',
            label: 'Fiscal',
            route: '/fiscal',
            requiredPermission: 'fiscal:read',
            remote: {
              remoteName: 'mfe-fiscal',
              exposedModule: './routes',
              exportName: 'MFE_FISCAL_ROUTES',
            },
            children: [],
          },
        ],
      }),
    );

    await screenGenerator(tree, {
      name: 'centros-custo',
      project: 'mfe-fiscal',
      label: 'Centros de custo',
      dynamic: true,
      layout: 'crud',
    });

    expect(tree.exists('apps/mfe-fiscal/src/app/centros-custo.schema.ts')).toBe(
      true,
    );
    expect(
      tree.exists('apps/mfe-fiscal/src/app/centros-custo.schema.spec.ts'),
    ).toBe(true);

    const routesText = tree.read(
      'apps/mfe-fiscal/src/app/app.routes.ts',
      'utf-8',
    );
    expect(routesText).toContain(
      "import { createDynamicScreenRoute } from '@nxseed2/ui';",
    );
    expect(routesText).toContain(
      "createDynamicScreenRoute('centros-custo', CENTROS_CUSTO_SCREEN_SCHEMA)",
    );

    const portalConfig = readJson(
      tree,
      'apps/portal/public/portal-config.json',
    );
    expect(portalConfig.modules[0].children).toEqual([
      {
        id: 'fiscal-centros-custo',
        label: 'Centros de custo',
        route: '/fiscal/centros-custo',
        requiredPermission: 'fiscal:read',
      },
    ]);
  });

  it('screen generator with dynamic=true and schemaUrl wires remote API schema without local schema file', async () => {
    const tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'mfe-fiscal', {
      root: 'apps/mfe-fiscal',
      sourceRoot: 'apps/mfe-fiscal/src',
      projectType: 'application',
    });
    tree.write(
      'apps/mfe-fiscal/src/app/app.routes.ts',
      `import { Route } from '@angular/router';

export const MFE_FISCAL_ROUTES: Route[] = [
  { path: '', component: Object as never },
];
`,
    );

    await screenGenerator(tree, {
      name: 'notas-fiscais',
      project: 'mfe-fiscal',
      dynamic: true,
      schemaUrl: '/api/fiscal/screens/notas-fiscais',
    });

    expect(tree.exists('apps/mfe-fiscal/src/app/notas-fiscais.schema.ts')).toBe(
      false,
    );
    const routesText = tree.read(
      'apps/mfe-fiscal/src/app/app.routes.ts',
      'utf-8',
    );
    expect(routesText).toContain(
      "schemaUrl: '/api/fiscal/screens/notas-fiscais'",
    );
  });

  it('mfe generator with dynamic=true scaffolds a federated MFE driven by DynamicScreenSchema', async () => {
    const tree = createTreeWithEmptyWorkspace();
    tree.write(
      'apps/portal/src/assets/federation.manifest.json',
      JSON.stringify({}),
    );
    tree.write(
      'apps/portal/public/portal-config.json',
      JSON.stringify({ modules: [] }),
    );

    await mfeGenerator(tree, {
      name: 'rh',
      label: 'Recursos Humanos',
      port: 4203,
      dynamic: true,
      layout: 'crud',
    });

    expect(tree.exists('apps/mfe-rh/src/app/rh.schema.ts')).toBe(true);
    expect(tree.exists('apps/mfe-rh/src/app/rh.schema.spec.ts')).toBe(true);
    expect(tree.exists('apps/mfe-rh/src/app/rh-dashboard.component.ts')).toBe(
      false,
    );

    const routesText = tree.read('apps/mfe-rh/src/app/app.routes.ts', 'utf-8');
    expect(routesText).toContain(
      "createDynamicScreenRoute('', RH_SCREEN_SCHEMA)",
    );
  });
});
