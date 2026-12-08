App.start({ page: 'suppliers', title: 'Suppliers' }, () => {
  const admin = App.user.role === 'ADMIN';
  return crudPage({
    noun: 'supplier', endpoint: '/api/suppliers', search: 'Search suppliers', empty: 'No suppliers yet.',
    canCreate: admin, canEdit: admin, canDelete: admin, deleteLabel: 'Deactivate',
    deleteText: r => `<strong>${esc(r.name)}</strong> will be marked inactive. Products that reference it keep their history.`,
    columns: [{ label: 'Supplier', render: r => `<strong>${esc(r.name)}</strong><span class="sub">${esc(r.address)}</span>` },
      { label: 'Contact', render: r => `${esc(r.phone)}<span class="sub">${esc(r.email)}</span>` }, { label: 'Status', render: statusChip }],
    fields: [{ name: 'name', label: 'Supplier name', required: true, wide: true }, { name: 'phone', label: 'Phone' }, { name: 'email', label: 'Email', type: 'email' },
      { name: 'address', label: 'Address', wide: true }, { name: 'active', label: 'Status', type: 'select', as: 'bool', options: ACTIVE_OPTS, edit: true }]
  });
});
