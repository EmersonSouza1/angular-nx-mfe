'use strict';

const { formatFiles, updateJson } = require('@nx/devkit');
const { toKebabCase, toTitleLabel } = require('../../utils/naming');
const { buildDefaultSchema } = require('../../utils/schema-template');

async function dynamicScreenGenerator(tree, options) {
  const id = toKebabCase(options.id);
  if (!id) {
    throw new Error('Informe um identificador válido para a tela dinâmica.');
  }

  const label = options.label?.trim() || toTitleLabel(id);
  const moduleId = toKebabCase(options.moduleId || 'cadastros');
  const layout = options.layout || 'crud';
  const catalogPath = 'apps/portal/public/portal-catalog.json';

  if (!tree.exists(catalogPath)) {
    tree.write(
      catalogPath,
      JSON.stringify({ modules: [], screens: {} }, null, 2),
    );
  }

  updateJson(tree, catalogPath, (catalog) => {
    catalog.modules = Array.isArray(catalog.modules) ? catalog.modules : [];
    catalog.screens =
      catalog.screens && typeof catalog.screens === 'object'
        ? catalog.screens
        : {};

    let parentModule = catalog.modules.find((mod) => mod.id === moduleId);
    if (!parentModule) {
      parentModule = {
        id: moduleId,
        label: toTitleLabel(moduleId),
        description: 'Módulo de telas dinâmicas orientadas a metadados JSON.',
        route: `/${moduleId}`,
        ...(options.permission
          ? { requiredPermission: options.permission }
          : {}),
        children: [],
      };
      catalog.modules.push(parentModule);
    }

    parentModule.children = Array.isArray(parentModule.children)
      ? parentModule.children
      : [];

    const baseRoute = String(parentModule.route || `/${moduleId}`).replace(
      /\/+$/,
      '',
    );
    const route = `${baseRoute}/${id}`;
    const childId = `${moduleId}-${id}`;

    if (
      !parentModule.children.some(
        (child) => child.id === childId || child.route === route,
      )
    ) {
      parentModule.children.push({
        id: childId,
        label,
        route,
        ...(options.permission
          ? { requiredPermission: options.permission }
          : parentModule.requiredPermission
            ? { requiredPermission: parentModule.requiredPermission }
            : {}),
        dynamicScreen: {
          schemaId: id,
        },
      });
    }

    catalog.screens[id] = buildDefaultSchema(id, label, layout);
    return catalog;
  });

  await formatFiles(tree);
}

module.exports = dynamicScreenGenerator;
module.exports.default = dynamicScreenGenerator;
