App.start({ page: 'categories', title: 'Categories' }, () => {
  const admin = App.user.role === 'ADMIN';
  return crudPage({
    noun: 'category', endpoint: '/api/categories', search: 'Search categories', empty: 'No categories yet.',
    canCreate: admin, canEdit: admin, canDelete: admin, deleteLabel: 'Deactivate',
    deleteText: r => `<strong>${esc(r.name)}</strong> will be hidden from product forms. This only works when no active product uses it.`,
    columns: [{ label: 'Category', render: r => `<strong>${esc(r.name)}</strong>` }, { label: 'Description', render: r => esc(r.description) },
      { label: 'Active products', num: true, render: r => r.productCount ?? 0 }, { label: 'Status', render: statusChip }],
    fields: [{ name: 'name', label: 'Name', required: true, wide: true }, { name: 'description', label: 'Description', type: 'textarea', wide: true },
      { name: 'active', label: 'Status', type: 'select', as: 'bool', options: ACTIVE_OPTS, edit: true }]
  });
});
