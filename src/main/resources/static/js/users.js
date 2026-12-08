App.start({ page: 'users', title: 'Users', admin: true }, () => crudPage({
  noun: 'user', endpoint: '/api/users', search: 'Search by name or email', empty: 'No accounts match.',
  canCreate: true, canEdit: true, canDelete: false,
  columns: [{ label: 'Name', render: r => `<strong>${esc(r.fullName)}</strong><span class="sub">${esc(r.email)}</span>` },
    { label: 'Role', render: r => `<span class="chip ${r.role === 'ADMIN' ? 'adm' : 'off'}">${r.role === 'ADMIN' ? 'Admin' : 'Staff'}</span>` },
    { label: 'Added', render: r => r.createdAt ? toDate(r.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '' },
    { label: 'Status', render: statusChip }],
  fields: [{ name: 'fullName', label: 'Full name', required: true, wide: true }, { name: 'email', label: 'Email', type: 'email', required: true },
    { name: 'role', label: 'Role', type: 'select', options: [{ value: 'STAFF', label: 'Staff' }, { value: 'ADMIN', label: 'Admin' }], default: 'STAFF' },
    { name: 'password', label: 'Password', hint: 'Min. 8 characters. Leave blank when editing to keep it.', type: 'password', required: 'create', wide: true },
    { name: 'active', label: 'Status', type: 'select', as: 'bool', options: ACTIVE_OPTS, edit: true }]
}));
