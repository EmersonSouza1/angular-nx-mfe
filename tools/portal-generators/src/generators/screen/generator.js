'use strict';

const {
  formatFiles,
  readProjectConfiguration,
  updateJson,
} = require('@nx/devkit');
const {
  toKebabCase,
  toPascalCase,
  toTitleLabel,
  toUpperSnakeCase,
} = require('../../utils/naming');
const { buildDefaultSchema } = require('../../utils/schema-template');

function appendImport(source, importLine) {
  if (source.includes(importLine)) {
    return source;
  }
  return `${importLine}\n${source}`;
}

function appendRouteEntry(source, routeSegment, routeEntry) {
  if (
    source.includes(`path: '${routeSegment}'`) ||
    source.includes(`createDynamicScreenRoute('${routeSegment}'`)
  ) {
    return source;
  }
  return source.replace(/(\n\];)/, `\n${routeEntry}$1`);
}

async function screenGenerator(tree, options) {
  const kebabName = toKebabCase(options.name);
  if (!kebabName) {
    throw new Error('Informe um nome válido para a tela.');
  }

  const projectConfig = readProjectConfiguration(tree, options.project);
  const sourceRoot = projectConfig.sourceRoot || `apps/${options.project}/src`;
  const appDir = `${sourceRoot}/app`;

  const label = options.label?.trim() || toTitleLabel(kebabName);
  const routeSegment = toKebabCase(options.route || kebabName);
  const routesPath = `${appDir}/app.routes.ts`;

  if (options.dynamic) {
    const schemaConstName = `${toUpperSnakeCase(kebabName)}_SCREEN_SCHEMA`;
    const schemaUrl = options.schemaUrl?.trim();
    const layout = options.layout || 'crud';

    if (!schemaUrl) {
      const schemaPath = `${appDir}/${kebabName}.schema.ts`;
      const specPath = `${appDir}/${kebabName}.schema.spec.ts`;

      if (tree.exists(schemaPath)) {
        throw new Error(`O arquivo ${schemaPath} já existe.`);
      }

      const schemaObj = buildDefaultSchema(
        kebabName,
        label,
        layout,
        options.project,
      );

      tree.write(
        schemaPath,
        `import { DynamicScreenSchema } from '@nxseed2/contracts';

export const ${schemaConstName}: DynamicScreenSchema = ${JSON.stringify(
          schemaObj,
          null,
          2,
        )};
`,
      );

      tree.write(
        specPath,
        `import { createDynamicScreenRoute } from '@nxseed2/ui';
import { ${schemaConstName} } from './${kebabName}.schema';

describe('${schemaConstName}', () => {
  it('defines a valid dynamic screen schema and route', () => {
    const route = createDynamicScreenRoute('${routeSegment}', ${schemaConstName});
    expect(${schemaConstName}.id).toBe('${kebabName}');
    expect(${schemaConstName}.layout).toBe('${layout}');
    expect(route.path).toBe('${routeSegment}');
  });
});
`,
      );
    }

    if (tree.exists(routesPath)) {
      let updatedRoutes = tree.read(routesPath, 'utf-8') || '';
      updatedRoutes = appendImport(
        updatedRoutes,
        `import { createDynamicScreenRoute } from '@nxseed2/ui';`,
      );

      if (schemaUrl) {
        const routeEntry = `  createDynamicScreenRoute('${routeSegment}', { schemaId: '${kebabName}', schemaUrl: '${schemaUrl}' }),`;
        updatedRoutes = appendRouteEntry(
          updatedRoutes,
          routeSegment,
          routeEntry,
        );
      } else {
        updatedRoutes = appendImport(
          updatedRoutes,
          `import { ${schemaConstName} } from './${kebabName}.schema';`,
        );
        const routeEntry = `  createDynamicScreenRoute('${routeSegment}', ${schemaConstName}),`;
        updatedRoutes = appendRouteEntry(
          updatedRoutes,
          routeSegment,
          routeEntry,
        );
      }

      tree.write(routesPath, updatedRoutes);
    }
  } else {
    const className = `${toPascalCase(kebabName)}Component`;
    const selector = `app-${kebabName}`;

    const componentPath = `${appDir}/${kebabName}.component.ts`;
    const specPath = `${appDir}/${kebabName}.component.spec.ts`;

    if (tree.exists(componentPath)) {
      throw new Error(`O arquivo ${componentPath} já existe.`);
    }

    const componentContent = `import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PORTAL_EVENT_BUS } from '@nxseed2/contracts';
import { PageHeaderComponent } from '@nxseed2/ui';

@Component({
  selector: '${selector}',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent],
  template: \`
    <section class="container-fluid px-0">
      <lib-page-header
        eyebrow="${options.project}"
        title="${label}"
        description="Tela gerada automaticamente pelo generator do Portal."
      />
      <div class="card shadow-sm">
        <div class="card-body">
          <p class="text-body-secondary mb-0">
            Conteúdo inicial da tela ${label}.
          </p>
        </div>
      </div>
    </section>
  \`,
})
export class ${className} {
  private readonly eventBus = inject(PORTAL_EVENT_BUS, { optional: true });

  constructor() {
    this.eventBus?.emit({
      type: 'navigation:title',
      title: '${label}',
    });
  }
}
`;

    const specContent = `import { TestBed } from '@angular/core/testing';
import { ${className} } from './${kebabName}.component';

describe('${className}', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [${className}],
    }).compileComponents();
  });

  it('renders screen title', async () => {
    const fixture = TestBed.createComponent(${className});
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain('${label}');
  });
});
`;

    tree.write(componentPath, componentContent);
    tree.write(specPath, specContent);

    if (tree.exists(routesPath)) {
      let updatedRoutes = tree.read(routesPath, 'utf-8') || '';
      updatedRoutes = appendImport(
        updatedRoutes,
        `import { ${className} } from './${kebabName}.component';`,
      );
      updatedRoutes = appendRouteEntry(
        updatedRoutes,
        routeSegment,
        `  { path: '${routeSegment}', component: ${className} },`,
      );
      tree.write(routesPath, updatedRoutes);
    }
  }

  const portalConfigPath = 'apps/portal/public/portal-config.json';
  if (tree.exists(portalConfigPath)) {
    updateJson(tree, portalConfigPath, (config) => {
      if (!Array.isArray(config.modules)) {
        return config;
      }

      const targetModule = config.modules.find(
        (mod) => mod.remote?.remoteName === options.project,
      );
      if (!targetModule) {
        return config;
      }

      const baseRoute = String(targetModule.route || '').replace(/\/+$/, '');
      const fullRoute = `${baseRoute}/${routeSegment}`;
      const childId = `${targetModule.id}-${kebabName}`;
      targetModule.children = Array.isArray(targetModule.children)
        ? targetModule.children
        : [];

      const exists = targetModule.children.some(
        (child) => child.id === childId || child.route === fullRoute,
      );
      if (!exists) {
        targetModule.children.push({
          id: childId,
          label,
          route: fullRoute,
          ...(options.permission
            ? { requiredPermission: options.permission }
            : targetModule.requiredPermission
              ? { requiredPermission: targetModule.requiredPermission }
              : {}),
        });
      }

      return config;
    });
  }

  await formatFiles(tree);
}

module.exports = screenGenerator;
module.exports.default = screenGenerator;
