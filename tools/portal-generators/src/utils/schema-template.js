'use strict';

function buildDefaultSchema(id, label, layout, eyebrow = 'Server-Driven UI') {
  const base = {
    id,
    eyebrow,
    title: label,
    description: `Tela dinâmica "${label}" configurada via metadados JSON.`,
    layout,
  };

  if (layout === 'form') {
    return {
      ...base,
      form: {
        title: `Formulário — ${label}`,
        submitLabel: 'Enviar',
        fields: [
          {
            name: 'title',
            label: 'Título',
            type: 'text',
            placeholder: 'Informe um título',
            colSpan: 6,
            validation: { required: true, minLength: 3 },
          },
          {
            name: 'contactEmail',
            label: 'E-mail de contato',
            type: 'email',
            placeholder: 'contato@empresa.com.br',
            colSpan: 6,
            validation: { required: true },
          },
          {
            name: 'notes',
            label: 'Observações',
            type: 'textarea',
            colSpan: 12,
            validation: { required: true, minLength: 5 },
          },
        ],
      },
      dataSource: {
        mode: 'static',
        createEndpoint: `/dynamic/${id}`,
      },
    };
  }

  return {
    ...base,
    allowCreate: layout === 'crud',
    allowDelete: layout === 'crud',
    kpis: [
      { label: 'Total', aggregate: 'count', variant: 'primary' },
      {
        label: 'Ativos',
        aggregate: 'countWhere',
        field: 'status',
        equals: 'ACTIVE',
        variant: 'success',
      },
    ],
    filters: [
      {
        key: 'search',
        label: 'Buscar',
        type: 'search',
        placeholder: 'Pesquisar por nome ou código',
        searchFields: ['name', 'code'],
      },
      {
        key: 'status',
        label: 'Situação',
        type: 'select',
        options: [
          { label: 'Ativo', value: 'ACTIVE' },
          { label: 'Inativo', value: 'INACTIVE' },
        ],
      },
    ],
    columns: [
      { key: 'code', label: 'Código' },
      { key: 'name', label: 'Nome' },
      {
        key: 'status',
        label: 'Situação',
        format: 'badge',
        badges: {
          ACTIVE: { label: 'Ativo', variant: 'success' },
          INACTIVE: { label: 'Inativo', variant: 'secondary' },
        },
      },
    ],
    ...(layout === 'crud'
      ? {
          form: {
            title: `Novo item — ${label}`,
            submitLabel: 'Salvar',
            fields: [
              {
                name: 'code',
                label: 'Código',
                type: 'text',
                colSpan: 4,
                validation: { required: true },
              },
              {
                name: 'name',
                label: 'Nome',
                type: 'text',
                colSpan: 5,
                validation: { required: true, minLength: 3 },
              },
              {
                name: 'status',
                label: 'Situação',
                type: 'select',
                defaultValue: 'ACTIVE',
                colSpan: 3,
                options: [
                  { label: 'Ativo', value: 'ACTIVE' },
                  { label: 'Inativo', value: 'INACTIVE' },
                ],
                validation: { required: true },
              },
            ],
          },
        }
      : {}),
    dataSource: {
      mode: 'static',
      endpoint: `/dynamic/${id}`,
      idField: 'id',
      initialData: [
        {
          id: `${id}-1`,
          code: '001',
          name: `Exemplo de ${label}`,
          status: 'ACTIVE',
        },
      ],
    },
  };
}

module.exports = { buildDefaultSchema };
