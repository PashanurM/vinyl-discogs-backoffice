import {
  Alert,
  Box,
  Button,
  Dialog,
  Field,
  Flex,
  IconButton,
  Loader,
  Main,
  Modal,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Typography,
} from '@strapi/design-system';
import {
  ArrowLineLeft,
  Briefcase,
  ClockCounterClockwise,
  Link,
  MusicNotes,
  Pencil,
  Plus,
  Stack,
  Trash,
} from '@strapi/icons';
import { ConfirmDialog, Layouts } from '@strapi/strapi/admin';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { relationId, relationLabel, useDeskApi, type Doc } from '../api';
import { StatusBadge } from '../components/StatusBadge';
import { ThemeToggle } from '../components/ThemeToggle';

type Section = 'tenants' | 'products' | 'units' | 'listings' | 'events';

const SECTIONS: { id: Section; label: string; icon: ReactNode }[] = [
  { id: 'tenants', label: 'Tenants', icon: <Briefcase /> },
  { id: 'products', label: 'Products', icon: <MusicNotes /> },
  { id: 'units', label: 'Sellable units', icon: <Stack /> },
  { id: 'listings', label: 'Listings', icon: <Link /> },
  { id: 'events', label: 'Sync events', icon: <ClockCounterClockwise /> },
];

const UID: Record<Section, string> = {
  tenants: 'api::tenant.tenant',
  products: 'api::product.product',
  units: 'api::sellable-unit.sellable-unit',
  listings: 'api::channel-listing.channel-listing',
  events: 'api::marketplace-sync-event.marketplace-sync-event',
};

const POPULATE: Partial<Record<Section, string>> = {
  products: 'tenant',
  units: 'tenant,product',
  listings: 'tenant,sellableUnit',
  events: 'tenant',
};

const CONDITIONS = [
  'mint',
  'near_mint',
  'very_good_plus',
  'very_good',
  'good_plus',
  'good',
  'fair',
  'poor',
];

function SelectField({
  value,
  onChange,
  children,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="vd-select-wrap" style={{ width: '100%', display: 'block' }}>
      <select
        className="vd-select"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={{ width: '100%', minHeight: 42, display: 'block', boxSizing: 'border-box' }}
      >
        {children}
      </select>
    </div>
  );
}

function emptyForm(section: Section): Record<string, string> {
  if (section === 'tenants') return { name: '', slug: '', status: 'active' };
  if (section === 'products') {
    return { title: '', artist: '', tenant: '', year: '', label: '', country: '', format: '' };
  }
  if (section === 'units') {
    return {
      tenant: '',
      product: '',
      price: '35',
      mediaCondition: 'near_mint',
      sleeveCondition: 'very_good_plus',
      status: 'available',
      quantity: '1',
      sellerComment: '',
    };
  }
  if (section === 'listings') return { status: 'not_published', externalListingId: '', externalUrl: '' };
  return {};
}

function toForm(section: Section, row: Doc): Record<string, string> {
  const base = emptyForm(section);
  for (const key of Object.keys(base)) {
    const value = row[key];
    if (key === 'tenant' || key === 'product' || key === 'sellableUnit') {
      base[key] = relationId(value);
    } else if (value != null) {
      base[key] = String(value);
    }
  }
  return base;
}

function toPayload(section: Section, form: Record<string, string>) {
  if (section === 'tenants') {
    return { name: form.name, slug: form.slug || undefined, status: form.status };
  }
  if (section === 'products') {
    return {
      title: form.title,
      artist: form.artist,
      productType: 'vinyl',
      tenant: form.tenant,
      year: form.year ? Number(form.year) : undefined,
      label: form.label || undefined,
      country: form.country || undefined,
      format: form.format || undefined,
    };
  }
  if (section === 'units') {
    return {
      tenant: form.tenant,
      product: form.product,
      price: Number(form.price),
      currency: 'EUR',
      mediaCondition: form.mediaCondition,
      sleeveCondition: form.sleeveCondition,
      status: form.status,
      quantity: Number(form.quantity || '1'),
      sellerComment: form.sellerComment || undefined,
    };
  }
  return {
    status: form.status,
    externalListingId: form.externalListingId || undefined,
    externalUrl: form.externalUrl || undefined,
  };
}

export default function VinylDesk() {
  const api = useDeskApi();
  const apiRef = useRef(api);
  apiRef.current = api;
  const [section, setSection] = useState<Section>('tenants');
  const [flyoutOpen, setFlyoutOpen] = useState(false);
  const [rows, setRows] = useState<Doc[]>([]);
  const [tenants, setTenants] = useState<Doc[]>([]);
  const [products, setProducts] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Doc | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [toDelete, setToDelete] = useState<Doc | null>(null);

  const canWrite = section !== 'events';
  const canCreate = section === 'tenants' || section === 'products' || section === 'units';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const current = apiRef.current;
      const [list, tenantList, productList] = await Promise.all([
        current.list(UID[section], POPULATE[section]),
        current.list(UID.tenants),
        current.list(UID.products),
      ]);
      setRows(list);
      setTenants(tenantList);
      setProducts(productList);
    } catch (err) {
      setError((err as Error).message || 'Could not load this list.');
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(section));
    setCreating(true);
  };

  const openEdit = (row: Doc) => {
    setCreating(false);
    setEditing(row);
    setForm(toForm(section, row));
  };

  const closeModal = () => {
    setCreating(false);
    setEditing(null);
  };

  const save = async () => {
    try {
      const payload = toPayload(section, form);
      if (editing) {
        await api.update(UID[section], editing.documentId, payload);
      } else {
        await api.create(UID[section], payload);
      }
      closeModal();
      await load();
    } catch (err) {
      setError((err as Error).message || 'Save failed.');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await api.remove(UID[section], toDelete.documentId);
      setToDelete(null);
      await load();
    } catch (err) {
      setError((err as Error).message || 'Delete failed.');
    }
  };

  const setField = (key: string, value: string | number) => {
    setForm((current) => ({ ...current, [key]: String(value) }));
  };

  const columns = useMemo(() => {
    if (section === 'tenants') return ['Name', 'Slug', 'Status', ''];
    if (section === 'products') return ['Title', 'Artist', 'Tenant', 'Discogs', ''];
    if (section === 'units') return ['SKU', 'Price', 'Status', 'Product', ''];
    if (section === 'listings') return ['Channel', 'Status', 'External id', 'Unit', ''];
    return ['Action', 'Status', 'Message', 'When'];
  }, [section]);

  const modalOpen = creating || Boolean(editing);

  return (
    <Main>
      <div className="vd-shell">
        <aside className="vd-rail" aria-label="Vinyl desk sections">
          <nav className="vd-rail-nav">
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`vd-rail-btn ${section === item.id ? 'is-active' : ''}`}
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  setSection(item.id);
                  setFlyoutOpen(true);
                }}
              >
                {item.icon}
              </button>
            ))}
          </nav>
        </aside>

        {flyoutOpen ? (
          <aside className="vd-flyout" aria-label="Vinyl desk menu">
            <div className="vd-flyout-head">
              <span className="vd-flyout-title">Vinyl desk</span>
              <button
                type="button"
                className="vd-sidebar-toggle"
                aria-label="Close menu"
                onClick={() => setFlyoutOpen(false)}
              >
                <ArrowLineLeft />
                Close
              </button>
            </div>
            <nav className="vd-flyout-nav">
              {SECTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`vd-nav-btn ${section === item.id ? 'is-active' : ''}`}
                  onClick={() => setSection(item.id)}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </aside>
        ) : null}

        <div className="vd-main">
          <Layouts.Header
            title={SECTIONS.find((item) => item.id === section)?.label ?? 'Vinyl desk'}
            subtitle="Create, edit and delete records. Status is shown as a pill."
            primaryAction={
              <Flex gap={2}>
                <ThemeToggle />
                {canCreate ? (
                  <Button startIcon={<Plus />} onClick={openCreate}>
                    Create
                  </Button>
                ) : null}
              </Flex>
            }
          />
          <Layouts.Content>
            {error ? (
              <Box paddingBottom={4}>
                <Alert closeLabel="Close" variant="danger" onClose={() => setError('')}>
                  {error}
                </Alert>
              </Box>
            ) : null}

            {loading ? (
              <Flex justifyContent="center" padding={8}>
                <Loader>Loading</Loader>
              </Flex>
            ) : (
              <Table colCount={columns.length} rowCount={rows.length}>
                <Thead>
                  <Tr>
                    {columns.map((label) => (
                      <Th key={label}>
                        <Typography variant="sigma">{label}</Typography>
                      </Th>
                    ))}
                  </Tr>
                </Thead>
                <Tbody>
                  {rows.map((row) => (
                    <Tr key={row.documentId}>
                      {section === 'tenants' ? (
                        <>
                          <Td><Typography>{String(row.name ?? '')}</Typography></Td>
                          <Td><Typography textColor="neutral600">{String(row.slug ?? '')}</Typography></Td>
                          <Td><StatusBadge value={String(row.status ?? '')} /></Td>
                        </>
                      ) : null}
                      {section === 'products' ? (
                        <>
                          <Td><Typography>{String(row.title ?? '')}</Typography></Td>
                          <Td><Typography>{String(row.artist ?? '')}</Typography></Td>
                          <Td><Typography textColor="neutral600">{relationLabel(row.tenant, ['name', 'slug'])}</Typography></Td>
                          <Td><Typography>{String(row.discogsReleaseId ?? '—')}</Typography></Td>
                        </>
                      ) : null}
                      {section === 'units' ? (
                        <>
                          <Td><Typography fontWeight="semiBold">{String(row.sku ?? '')}</Typography></Td>
                          <Td><Typography>{String(row.price ?? '')} {String(row.currency ?? '')}</Typography></Td>
                          <Td><StatusBadge value={String(row.status ?? '')} /></Td>
                          <Td><Typography textColor="neutral600">{relationLabel(row.product, ['title', 'artist'])}</Typography></Td>
                        </>
                      ) : null}
                      {section === 'listings' ? (
                        <>
                          <Td><Typography>{String(row.channel ?? '')}</Typography></Td>
                          <Td><StatusBadge value={String(row.status ?? '')} /></Td>
                          <Td><Typography>{String(row.externalListingId ?? '—')}</Typography></Td>
                          <Td><Typography textColor="neutral600">{relationLabel(row.sellableUnit, ['sku'])}</Typography></Td>
                        </>
                      ) : null}
                      {section === 'events' ? (
                        <>
                          <Td><Typography>{String(row.action ?? '').replace(/_/g, ' ')}</Typography></Td>
                          <Td><StatusBadge value={String(row.status ?? '')} /></Td>
                          <Td><Typography textColor="neutral600">{String(row.message ?? '')}</Typography></Td>
                          <Td><Typography>{String(row.occurredAt ?? '').slice(0, 19).replace('T', ' ')}</Typography></Td>
                        </>
                      ) : null}
                      {canWrite ? (
                        <Td>
                          <div className="vd-row-actions">
                            <IconButton label="Edit" variant="secondary" onClick={() => openEdit(row)}>
                              <Pencil />
                            </IconButton>
                            <IconButton label="Delete" variant="danger-light" onClick={() => setToDelete(row)}>
                              <Trash />
                            </IconButton>
                          </div>
                        </Td>
                      ) : null}
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}
          </Layouts.Content>
        </div>
      </div>

      <Modal.Root open={modalOpen} onOpenChange={(open: boolean) => !open && closeModal()}>
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>{editing ? 'Edit' : 'Create'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Flex direction="column" gap={4} paddingTop={2}>
              {section === 'tenants' ? (
                <>
                  <Field.Root name="name" required>
                    <Field.Label>Name</Field.Label>
                    <Field.Input value={form.name ?? ''} onChange={(e) => setField('name', e.target.value)} />
                  </Field.Root>
                  <Field.Root name="slug">
                    <Field.Label>Slug</Field.Label>
                    <Field.Input value={form.slug ?? ''} onChange={(e) => setField('slug', e.target.value)} />
                  </Field.Root>
                  <Field.Root name="status">
                    <Field.Label>Status</Field.Label>
                    <SelectField label="Status" value={form.status ?? 'active'} onChange={(value) => setField('status', value)}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </SelectField>
                  </Field.Root>
                </>
              ) : null}

              {section === 'products' ? (
                <>
                  <Field.Root name="title" required>
                    <Field.Label>Title</Field.Label>
                    <Field.Input value={form.title ?? ''} onChange={(e) => setField('title', e.target.value)} />
                  </Field.Root>
                  <Field.Root name="artist" required>
                    <Field.Label>Artist</Field.Label>
                    <Field.Input value={form.artist ?? ''} onChange={(e) => setField('artist', e.target.value)} />
                  </Field.Root>
                  <Field.Root name="tenant" required>
                    <Field.Label>Tenant</Field.Label>
                    <SelectField label="Tenant" value={form.tenant ?? ''} onChange={(value) => setField('tenant', value)}>
                      <option value="">Select a tenant</option>
                      {tenants.map((tenant) => (
                        <option key={tenant.documentId} value={tenant.documentId}>
                          {String(tenant.name)}
                        </option>
                      ))}
                    </SelectField>
                  </Field.Root>
                  <Field.Root name="year">
                    <Field.Label>Year</Field.Label>
                    <Field.Input value={form.year ?? ''} onChange={(e) => setField('year', e.target.value)} />
                  </Field.Root>
                </>
              ) : null}

              {section === 'units' ? (
                <>
                  <Field.Root name="tenant" required>
                    <Field.Label>Tenant</Field.Label>
                    <SelectField label="Tenant" value={form.tenant ?? ''} onChange={(value) => setField('tenant', value)}>
                      <option value="">Select a tenant</option>
                      {tenants.map((tenant) => (
                        <option key={tenant.documentId} value={tenant.documentId}>
                          {String(tenant.name)}
                        </option>
                      ))}
                    </SelectField>
                  </Field.Root>
                  <Field.Root name="product" required>
                    <Field.Label>Product</Field.Label>
                    <SelectField label="Product" value={form.product ?? ''} onChange={(value) => setField('product', value)}>
                      <option value="">Select a product</option>
                      {products.map((product) => (
                        <option key={product.documentId} value={product.documentId}>
                          {String(product.artist)} — {String(product.title)}
                        </option>
                      ))}
                    </SelectField>
                  </Field.Root>
                  <Field.Root name="price" required>
                    <Field.Label>Price (EUR)</Field.Label>
                    <Field.Input value={form.price ?? ''} onChange={(e) => setField('price', e.target.value)} />
                  </Field.Root>
                  <Field.Root name="mediaCondition">
                    <Field.Label>Disc condition</Field.Label>
                    <SelectField label="Disc condition" value={form.mediaCondition ?? ''} onChange={(value) => setField('mediaCondition', value)}>
                      {CONDITIONS.map((item) => (
                        <option key={item} value={item}>{item.replace(/_/g, ' ')}</option>
                      ))}
                    </SelectField>
                  </Field.Root>
                  <Field.Root name="sleeveCondition">
                    <Field.Label>Sleeve condition</Field.Label>
                    <SelectField label="Sleeve condition" value={form.sleeveCondition ?? ''} onChange={(value) => setField('sleeveCondition', value)}>
                      {CONDITIONS.map((item) => (
                        <option key={item} value={item}>{item.replace(/_/g, ' ')}</option>
                      ))}
                    </SelectField>
                  </Field.Root>
                  {editing ? (
                    <Typography variant="pi" textColor="neutral600">
                      SKU stays {String(editing.sku)}. The backend generates it on create.
                    </Typography>
                  ) : (
                    <Typography variant="pi" textColor="neutral600">
                      SKU is generated on save (VIN-00000x).
                    </Typography>
                  )}
                </>
              ) : null}

              {section === 'listings' ? (
                <>
                  <Field.Root name="status">
                    <Field.Label>Status</Field.Label>
                    <SelectField label="Status" value={form.status ?? 'not_published'} onChange={(value) => setField('status', value)}>
                      {['not_published', 'pending', 'published', 'failed', 'removed', 'sync_error'].map((item) => (
                        <option key={item} value={item}>{item.replace(/_/g, ' ')}</option>
                      ))}
                    </SelectField>
                  </Field.Root>
                  <Field.Root name="externalListingId">
                    <Field.Label>External listing id</Field.Label>
                    <Field.Input value={form.externalListingId ?? ''} onChange={(e) => setField('externalListingId', e.target.value)} />
                  </Field.Root>
                </>
              ) : null}
            </Flex>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" onClick={closeModal}>Cancel</Button>
            <Button onClick={() => void save()}>Save</Button>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>

      <Dialog.Root open={Boolean(toDelete)} onOpenChange={(open: boolean) => !open && setToDelete(null)}>
        <ConfirmDialog onConfirm={() => void confirmDelete()}>
          Delete this record? This cannot be undone.
        </ConfirmDialog>
      </Dialog.Root>
    </Main>
  );
}
