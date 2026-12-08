App.start({ page: 'products', title: 'Products' }, () => {
  const opts = async (url) => (await api.get(url)).map(r => ({ value: r.id, label: r.name }));
  return crudPage({
    noun: 'product', endpoint: '/api/products', search: 'Search by name or SKU', empty: 'No products match. Try a different search or add a product.',
    canCreate: true, canEdit: true, canDelete: App.user.role === 'ADMIN', deleteLabel: 'Deactivate',
    deleteText: r => `<strong>${esc(r.name)}</strong> will be hidden from stock forms. Its movement history is kept.`,
    filters: [{ name: 'categoryId', label: 'All categories', options: () => opts('/api/categories?active=true') },
              { name: 'low', label: 'All stock levels', options: [{ value: 'true', label: 'Low or out of stock' }] }],
    columns: [
      { label: 'Product', render: r => `<strong>${esc(r.name)}</strong><span class="sub">${esc(r.sku)}</span>` },
      { label: 'Category', render: r => `${esc(r.categoryName)}<span class="sub">${esc(r.supplierName || 'No supplier')}</span>` },
      { label: 'Unit price', num: true, render: r => money(r.unitPrice) },
      { label: 'On hand', render: levelBar },
      { label: 'Status', render: stockChip }],
    fields: [
      { name: 'name', label: 'Product name', required: true, wide: true },
      { name: 'sku', label: 'SKU', required: true },
      { name: 'unitPrice', label: 'Unit price', type: 'number', min: 0, step: '0.01', required: true },
      { name: 'categoryId', label: 'Category', type: 'select', as: 'number', required: true, options: () => opts('/api/categories?active=true') },
      { name: 'supplierId', label: 'Supplier', type: 'select', as: 'number', nullable: true, blank: 'No supplier', options: () => opts('/api/suppliers?active=true') },
      { name: 'minimumStock', label: 'Minimum stock', hint: 'Low-stock alert level', type: 'number', min: 0, step: '1', default: 5 },
      { name: 'quantity', label: 'Opening quantity', type: 'number', min: 0, step: '1', default: 0, create: true },
      { name: 'description', label: 'Description', type: 'textarea', wide: true },
      { name: 'active', label: 'Status', type: 'select', as: 'bool', options: ACTIVE_OPTS, admin: true, edit: true }]
  });
});
