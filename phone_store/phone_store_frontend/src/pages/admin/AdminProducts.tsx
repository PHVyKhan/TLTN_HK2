import { useEffect, useState } from 'react';
import axiosClient from '../../utils/axiosClient';
import { FiSearch, FiEdit2, FiTrash2, FiPlus, FiChevronLeft, FiChevronRight, FiX, FiCheck, FiRefreshCw, FiUpload, FiAlertTriangle } from 'react-icons/fi';
import type { AdminProduct, AdminVariant, OptionType } from '../../types/admin';
import ImageUploader from '../../components/admin/ImageUploader';
import '../../styles/admin/AdminTable.css';
import '../../styles/admin/AdminProducts.css';
import { useNotification } from '../../context/NotificationContext';

const emptyVariant = (): AdminVariant => ({
  ram: 0, rom: 0, color: '', price: 0, originalPrice: 0, stock: 0, image: ''
});

const isAccessoryCategory = (categoryName?: string) => {
  if (!categoryName) return false;
  return categoryName.toLowerCase().includes('phụ kiện');
};

const emptyProduct = (): Omit<AdminProduct, 'id' | 'brandName' | 'categoryName' | 'totalStock' | 'sold' | 'active'> => ({
  name: '', description: '', image: '', screen: '', processor: '', camera: '', battery: '',
  brandId: 0, categoryId: 0, variants: [emptyVariant()], galleryImages: []
});

const AdminProducts = () => {
  const { showNotification, showConfirm } = useNotification();

  const isExpired = (deletedAt?: string) => {
    if (!deletedAt) return false;
    return new Date(deletedAt) < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  };
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [brands, setBrands] = useState<OptionType[]>([]);
  const [categories, setCategories] = useState<OptionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [activeTab, setActiveTab] = useState<'active' | 'trash'>('active');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState(emptyProduct());
  const [saving, setSaving] = useState(false);
  const [isSimpleProduct, setIsSimpleProduct] = useState(true);
  const [productType, setProductType] = useState<'device' | 'accessory'>('device');

  const [trashSubTab, setTrashSubTab] = useState<'products' | 'variants'>('products');
  const [deletedVariants, setDeletedVariants] = useState<AdminVariant[]>([]);
  const [variantsPage, setVariantsPage] = useState(0);
  const [variantsTotalPages, setVariantsTotalPages] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [deletedCount, setDeletedCount] = useState(0);
  const [deletedVariantsCount, setDeletedVariantsCount] = useState(0);

  const [showImport, setShowImport] = useState(false);
  const [importVariantId, setImportVariantId] = useState<number | null>(null);
  const [importQty, setImportQty] = useState(0);
  const [importNote, setImportNote] = useState('');
  const [viewVariantsId, setViewVariantsId] = useState<number | null>(null);

  useEffect(() => {
    axiosClient.get('/brands').then(r => setBrands(r.data || []));
    axiosClient.get('/categories').then(r => setCategories(r.data || []));
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params: any = { page, size: 10 };
      if (keyword) params.keyword = keyword;
      if (brandId) params.brandId = brandId;
      if (categoryId) params.categoryId = categoryId;
      const endpoint = activeTab === 'active' ? '/admin/products' : '/admin/products/deleted';
      const res = await axiosClient.get(endpoint, { params });
      setProducts(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchDeletedVariants = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/admin/products/variants/deleted', { params: { page: variantsPage, size: 10 } });
      setDeletedVariants(res.data.content || []);
      setVariantsTotalPages(res.data.totalPages || 0);
      setDeletedVariantsCount(res.data.totalElements || 0);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchCounts = async () => {
    try {
      const activeRes = await axiosClient.get('/admin/products', { params: { size: 1 } });
      const deletedRes = await axiosClient.get('/admin/products/deleted', { params: { size: 1 } });
      setActiveCount(activeRes.data.totalElements || 0);
      setDeletedCount(deletedRes.data.totalElements || 0);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchCounts();
  }, [activeTab, products.length, deletedVariants.length]);

  useEffect(() => {
    if (activeTab === 'trash' && trashSubTab === 'variants') {
      fetchDeletedVariants();
    } else {
      fetchProducts();
    }
  }, [page, variantsPage, brandId, categoryId, activeTab, trashSubTab]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); setPage(0); fetchProducts(); };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyProduct());
    setIsSimpleProduct(true);
    setProductType('device');
    setShowModal(true);
  };

  const openEdit = async (id: number) => {
    const res = await axiosClient.get(`/admin/products/${id}`);
    const p = res.data;
    setEditing(p);
    setForm({
      name: p.name, description: p.description || '', image: p.image, screen: p.screen, processor: p.processor,
      camera: p.camera, battery: p.battery, brandId: p.brandId, categoryId: p.categoryId,
      variants: p.variants || [], galleryImages: p.galleryImages || []
    });

    const catName = categories.find(c => c.id === p.categoryId)?.name;
    if (isAccessoryCategory(catName)) {
      setIsSimpleProduct(true);
      setProductType('accessory');
    } else {
      setIsSimpleProduct(!p.variants || p.variants.length <= 1);
      setProductType('device');
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    if (!form.variants || form.variants.length === 0) {
      showNotification('error', 'Sản phẩm phải có ít nhất một biến thể (Giá/Cấu hình)');
      setSaving(false);
      return;
    }
    const finalForm = { ...form };

    const currentCatName = categories.find(c => c.id === form.categoryId)?.name;
    const isAccessory = isAccessoryCategory(currentCatName);

    if (finalForm.camera && /^\d+$/.test(finalForm.camera.trim())) {
      finalForm.camera = finalForm.camera.trim() + " MP";
    }

    if (isSimpleProduct && !isAccessory) {

      const mainVariant = { ...finalForm.variants[0] };
      if (!mainVariant.image || mainVariant.image === '') {
        mainVariant.image = finalForm.image;
      }
      finalForm.variants = [mainVariant];

      (finalForm as any).price = mainVariant.price;
      (finalForm as any).originalPrice = mainVariant.originalPrice;
      (finalForm as any).ram = mainVariant.ram;
      (finalForm as any).rom = mainVariant.rom;
      (finalForm as any).stock = mainVariant.stock;
      (finalForm as any).color = mainVariant.color;
    } else if (isAccessory) {

      finalForm.variants = finalForm.variants.map(v => ({ ...v, ram: 0, rom: 0 }));
    }

    try {
      if (editing) {
        await axiosClient.put(`/admin/products/${editing.id}`, finalForm);
        showNotification('success', 'Cập nhật sản phẩm thành công');
      } else {
        await axiosClient.post('/admin/products', finalForm);
        showNotification('success', 'Thêm sản phẩm thành công');
      }
      setShowModal(false);
      fetchProducts();
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : 'Lỗi lưu sản phẩm');
      showNotification('error', errorMsg);
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    showConfirm({
      title: 'Xóa sản phẩm',
      message: 'Bạn có chắc muốn xóa sản phẩm này?',
      confirmText: 'Xóa',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/products/${id}`);
          showNotification('success', 'Xóa sản phẩm thành công');
          fetchProducts();
          fetchCounts();
        }
        catch (err: any) {
          const errorMsg = err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : 'Xóa thất bại');
          showNotification('error', errorMsg);
        }
      },
    });
  };

  const handleHardDelete = async (id: number) => {
    showConfirm({
      message: 'Xác nhận xóa vĩnh viễn sản phẩm này? Thao tác này không thể hoàn tác.',
      confirmText: 'Xóa vĩnh viễn',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/products/${id}/hard`);
          showNotification('success', 'Đã xóa vĩnh viễn sản phẩm');
          fetchProducts();
          fetchCounts();
        } catch (err: any) {
          showNotification('error', err.response?.data || 'Xóa vĩnh viễn thất bại');
        }
      }
    });
  };

  const handleHardDeleteVariant = async (id: number) => {
    showConfirm({
      message: 'Xác nhận xóa vĩnh viễn biến thể này?',
      confirmText: 'Xóa vĩnh viễn',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/admin/products/variants/${id}/hard`);
          showNotification('success', 'Đã xóa vĩnh viễn biến thể');
          fetchDeletedVariants();
          fetchCounts();
        } catch (err: any) {
          showNotification('error', err.response?.data || 'Xóa vĩnh viễn thất bại');
        }
      }
    });
  };

  const handleRestoreVariant = async (id: number) => {
    try {
      await axiosClient.put(`/admin/products/variants/${id}/restore`);
      showNotification('success', 'Khôi phục biến thể thành công');
      fetchDeletedVariants();
      fetchCounts();
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : 'Lỗi');
      showNotification('error', errorMsg);
    }
  };

  const addVariant = () => setForm(f => ({ ...f, variants: [...f.variants, emptyVariant()] }));
  const removeVariant = async (i: number) => {
    const variant = form.variants[i];
    if (variant.id) {
      try {
        await axiosClient.delete(`/admin/products/variants/${variant.id}`);
        setForm(f => ({ ...f, variants: f.variants.filter((_, idx) => idx !== i) }));
        showNotification('info', `Đã xóa biến thể ${variant.ram}GB/${variant.rom}GB`, 6000, {
          label: 'Khôi phục',
          onClick: async () => {
            try {
              await axiosClient.put(`/admin/products/variants/${variant.id}/restore`);
              setForm(f => ({ ...f, variants: [...f.variants, variant] }));
              showNotification('success', 'Đã khôi phục biến thể');
              fetchCounts();
            } catch (err) {
              showNotification('error', 'Khôi phục thất bại');
            }
          }
        });
        fetchCounts();
      } catch (err) {
        showNotification('error', 'Xóa biến thể thất bại');
      }
    } else {
      setForm(f => ({ ...f, variants: f.variants.filter((_, idx) => idx !== i) }));
      showNotification('info', 'Đã xóa biến thể tạm thời');
    }
  };
  const updateVariant = (i: number, field: keyof AdminVariant, val: any) => {
    setForm(f => {
      const vs = [...f.variants];
      vs[i] = { ...vs[i], [field]: val };
      return { ...f, variants: vs };
    });
  };

  const handleNumChange = (e: React.ChangeEvent<HTMLInputElement>, field: keyof AdminVariant, index?: number) => {
    const val = e.target.value;
    const num = val === '' ? 0 : Number(val);

    if (index !== undefined) {
      if (field === 'originalPrice') {
        setForm(f => {
          const vs = [...f.variants];
          vs[index] = { ...vs[index], originalPrice: num, price: num };
          return { ...f, variants: vs };
        });
      } else {
        updateVariant(index, field, num);
      }
    } else if (field === 'stock' as any) {
       setImportQty(num);
    }

    if (val !== num.toString()) {
      e.target.value = num.toString();
    }
  };

  const handleImport = async () => {
    if (!importVariantId) return;
    try {
      await axiosClient.post(`/admin/products/variants/${importVariantId}/import?quantity=${importQty}&note=${importNote}`);
      setShowImport(false);
      showNotification('success', 'Nhập kho thành công');
      fetchProducts();
      fetchDeletedVariants();
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || (typeof err.response?.data === 'string' ? err.response.data : 'Nhập kho thất bại');
      showNotification('error', errorMsg);
    }
  };

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Quản lý sản phẩm</h1>
          <p className="page-subtitle">Thêm, sửa, xóa sản phẩm và biến thể</p>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={activeTab === 'active' ? 'active' : ''} onClick={() => { setActiveTab('active'); setPage(0); }}>
          Đang bán <span className="tab-count">{activeCount}</span>
        </button>
        <button className={activeTab === 'trash' ? 'active' : ''} onClick={() => { setActiveTab('trash'); setPage(0); setTrashSubTab('products'); }}>
          Đã xóa <span className="tab-count">{deletedCount}</span>
        </button>
      </div>

      {activeTab === 'trash' && (
        <div className="admin-sub-tabs">
          <button
            className={trashSubTab === 'products' ? 'active' : ''}
            onClick={() => { setTrashSubTab('products'); setPage(0); }}
          >
            Sản phẩm <span className="sub-tab-count">{deletedCount}</span>
          </button>
          <button
            className={trashSubTab === 'variants' ? 'active' : ''}
            onClick={() => { setTrashSubTab('variants'); setVariantsPage(0); }}
          >
            Biến thể <span className="sub-tab-count">{deletedVariantsCount}</span>
          </button>
        </div>
      )}

      {}
      <div className="admin-filters">
        <form onSubmit={handleSearch} className="search-bar">
          <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm kiếm sản phẩm" />
          <button type="submit"><FiSearch /></button>
        </form>
        <select value={brandId} onChange={e => { setBrandId(e.target.value); setPage(0); }}>
          <option value="">Tất cả thương hiệu</option>
          {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <select value={categoryId} onChange={e => { setCategoryId(e.target.value); setPage(0); }}>
          <option value="">Tất cả danh mục</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {activeTab === 'active' && (
          <button className="btn-add-product" onClick={openCreate}>
            <FiPlus /> Thêm sản phẩm
          </button>
        )}
      </div>

      {}
      {loading ? <div className="loading-container"><div className="loading-spinner" /></div> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            {activeTab === 'trash' && trashSubTab === 'variants' ? (
              <>
                <thead>
                  <tr>
                    <th>Biến thể</th>
                    <th>Sản phẩm gốc</th>
                    <th>Giá bán</th>
                    <th>Tồn kho</th>
                    <th>Ngày xóa</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {deletedVariants.map(v => (
                    <tr key={v.id}>
                      <td>
                        <div className="product-cell">
                          <img src={v.image} alt="variant" className="product-thumb" />
                          <span>{v.ram}GB/{v.rom}GB {v.color}</span>
                        </div>
                      </td>
                      <td>{v.productName}</td>
                      <td>{v.price.toLocaleString('vi-VN')}đ</td>
                      <td>{v.stock}</td>
                      <td className="admin-text-danger-sm">
                        {v.deletedAt ? new Date(v.deletedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                        {isExpired(v.deletedAt) && (
                          <div className="admin-text-danger-xs-flex">
                            <FiAlertTriangle /> Hết hạn khôi phục
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="admin-flex-gap-8">
                          <button
                            className="btn-icon-restore"
                            onClick={() => handleRestoreVariant(v.id!)}
                            disabled={isExpired(v.deletedAt)}
                            title={isExpired(v.deletedAt) ? 'Không thể khôi phục: đã xóa quá 7 ngày' : 'Khôi phục'}
                            style={{ color: isExpired(v.deletedAt) ? '#9ca3af' : '#10b981', display: 'flex', alignItems: 'center', gap: '4px', cursor: isExpired(v.deletedAt) ? 'not-allowed' : 'pointer' }}
                          >
                            <FiRefreshCw /> Khôi phục
                          </button>
                          <button
                            className="btn-hard-delete"
                            onClick={() => handleHardDeleteVariant(v.id!)}
                            title="Xóa vĩnh viễn"
                          >
                            <FiTrash2 /> Xóa vĩnh viễn
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {deletedVariants.length === 0 && (
                    <tr>
                      <td colSpan={6} className="admin-empty-table-cell">Kho lưu trữ biến thể trống.</td>
                    </tr>
                  )}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Giá cả</th>
                    <th>Thương hiệu</th>
                    <th>Danh mục</th>
                    <th>Tồn kho</th>
                    <th>Biến thể</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => {
                    const minPrice = p.variants?.length ? Math.min(...p.variants.map(v => v.price)) : 0;
                    const maxPrice = p.variants?.length ? Math.max(...p.variants.map(v => v.price)) : 0;
                    const minOriPrice = p.variants?.length ? Math.min(...p.variants.map(v => v.originalPrice)) : 0;
                    const maxOriPrice = p.variants?.length ? Math.max(...p.variants.map(v => v.originalPrice)) : 0;

                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="product-cell">
                            <img
                              src={p.image}
                              alt={p.name}
                              className="product-thumb"
                              onError={e => {
                                e.currentTarget.src = 'https://placehold.co/40x40?text=Empty';
                              }}
                            />
                            <div className="product-info-cell">
                              <span className="product-name-txt">{p.name}</span>
                              <span className="product-id-txt">ID: #{p.id}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="price-info-cell">
                             {p.variants?.length ? (
                              <>
                                <span className="price-sale-txt">
                                  {minPrice === maxPrice ?
                                    `${minPrice.toLocaleString('vi-VN')}đ` :
                                    `${minPrice.toLocaleString('vi-VN')}đ - ${maxPrice.toLocaleString('vi-VN')}đ`
                                  }
                                </span>
                                <span className="price-original-txt">
                                  {minOriPrice === maxOriPrice ?
                                    `${minOriPrice.toLocaleString('vi-VN')}đ` :
                                    `${minOriPrice.toLocaleString('vi-VN')}đ - ${maxOriPrice.toLocaleString('vi-VN')}đ`
                                  }
                                </span>
                              </>
                            ) : (
                              <span className="admin-text-danger-base">Chưa có giá</span>
                            )}
                          </div>
                        </td>
                        <td className="admin-text-left">{p.brandName}</td>
                        <td className="admin-text-left">{p.categoryName}</td>
                        <td>
                          <div className="stock-info-cell">
                            {p.variants?.length ? (
                              <>
                                {p.totalStock === 0 ? (
                                  <span className="stock-status out">Hết hàng</span>
                                ) : p.totalStock < 5 ? (
                                  <span className="stock-status low">Sắp hết hàng</span>
                                ) : (
                                  <span className="stock-status ok">Còn hàng</span>
                                )}
                                <span className="stock-count-txt">Tồn: {p.totalStock}</span>
                              </>
                            ) : (
                              <span className="admin-text-muted-xs">N/A</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="admin-position-relative">
                            <button
                              className="variant-count-badge admin-btn-unstyled"
                              onClick={() => setViewVariantsId(viewVariantsId === p.id ? null : p.id)}
                            >
                              {p.variants?.length || 0} biến thể
                            </button>

                            {viewVariantsId === p.id && (
                              <div className={`variant-popover ${products.indexOf(p) > products.length / 2 ? 'popover-up' : ''}`}>
                                <div className="popover-header">
                                  <span>Chi tiết biến thể</span>
                                  <button onClick={() => setViewVariantsId(null)}><FiX /></button>
                                </div>
                                <div className="popover-body">
                                  {(p.variants || []).map(v => (
                                    <div key={v.id} className="popover-item">
                                      <img src={v.image || p.image} alt="" className="v-small-thumb" />
                                      <div className="v-details">
                                        <span className="v-name">{v.ram}GB/{v.rom >= 1024 ? `${v.rom/1024}TB` : `${v.rom}GB`} - {v.color}</span>
                                        <span className="v-price">Giá: {v.price.toLocaleString('vi-VN')}đ | Tồn: {v.stock}</span>
                                      </div>
                                      {activeTab === 'active' && (
                                        <button className="btn-v-add" onClick={() => { setImportVariantId(v.id!); setShowImport(true); setViewVariantsId(null); }}>+</button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                      <td>
                        <div className="action-btns">
                          {activeTab === 'active' ? (
                            <>
                              <button className="btn-icon-edit" onClick={() => openEdit(p.id)} title="Sửa"><FiEdit2 /></button>
                              <button className="btn-icon-del" onClick={() => handleDelete(p.id)} title="Xóa"><FiTrash2 /></button>
                            </>
                          ) : (
                            <div className="admin-flex-gap-8">
                              <button
                                className="btn-icon-restore"
                                onClick={() => {
                                  try {
                                    axiosClient.put(`/admin/products/${p.id}/restore`).then(() => {
                                      showNotification('success', 'Khôi phục sản phẩm thành công');
                                      fetchProducts();
                                      fetchCounts();
                                    });
                                  } catch (err: any) {
                                    showNotification('error', 'Khôi phục thất bại');
                                  }
                                }}
                                disabled={isExpired(p.deletedAt)}
                                title={isExpired(p.deletedAt) ? 'Không thể khôi phục: đã xóa quá 7 ngày' : 'Khôi phục'}
                                style={{ color: isExpired(p.deletedAt) ? '#9ca3af' : '#10b981', display: 'flex', alignItems: 'center', gap: '4px', cursor: isExpired(p.deletedAt) ? 'not-allowed' : 'pointer' }}
                              >
                                <FiRefreshCw /> Khôi phục
                              </button>
                              <button
                                className="btn-hard-delete"
                                onClick={() => handleHardDelete(p.id)}
                                title="Xóa vĩnh viễn"
                              >
                                <FiTrash2 /> Xóa vĩnh viễn
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {products.length === 0 && (
                    <tr>
                      <td colSpan={7} className="admin-empty-table-cell">Chưa có sản phẩm nào phù hợp.</td>
                    </tr>
                  )}
                </tbody>
              </>
            )}
          </table>
        </div>
      )}

      {}
      {activeTab === 'trash' && trashSubTab === 'variants' ? (
        variantsTotalPages > 1 && (
          <div className="admin-pagination">
            <button disabled={variantsPage === 0} onClick={() => setVariantsPage(p => p - 1)}><FiChevronLeft /></button>
            <span>Trang {variantsPage + 1} / {variantsTotalPages}</span>
            <button disabled={variantsPage >= variantsTotalPages - 1} onClick={() => setVariantsPage(p => p + 1)}><FiChevronRight /></button>
          </div>
        )
      ) : (
        totalPages > 1 && (
          <div className="admin-pagination">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)}><FiChevronLeft /></button>
            <span>Trang {page + 1} / {totalPages}</span>
            <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}><FiChevronRight /></button>
          </div>
        )
      )}

      {}
      {showModal && (
        <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="admin-modal admin-modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editing ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</h2>
              <button onClick={() => setShowModal(false)}><FiX /></button>
            </div>
            <div className="modal-body modal-scroll">
              {}
              {(() => {
                const isFormAccessory = productType === 'accessory';
                return (
                  <div className="form-grid-2">
                    {}
                    <div className="adminproducts-auto-112">
                      <label className="admin-form-label">Loại sản phẩm *</label>
                      <div className="admin-flex-gap-10">
                        <button
                          type="button"
                          onClick={() => setProductType('device')}
                          style={{
                            flex: 1, padding: '12px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s',
                            border: productType === 'device' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                            background: productType === 'device' ? '#eff6ff' : '#fff',
                            color: productType === 'device' ? '#1e40af' : '#475569',
                            fontWeight: productType === 'device' ? 600 : 500
                          }}
                        >
                          Điện thoại / Máy tính bảng
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProductType('accessory');
                            setIsSimpleProduct(true);
                          }}
                          style={{
                            flex: 1, padding: '12px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s',
                            border: productType === 'accessory' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                            background: productType === 'accessory' ? '#eff6ff' : '#fff',
                            color: productType === 'accessory' ? '#1e40af' : '#475569',
                            fontWeight: productType === 'accessory' ? 600 : 500
                          }}
                        >
                          Phụ kiện
                        </button>
                      </div>
                    </div>

                    {}
                    <div className="admin-form-group">
                      <label>Tên sản phẩm *</label>
                      <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder={isFormAccessory ? "VD: Ốp điện thoại, Cáp sạc..." : "VD: iPhone 15 Pro Max"} />
                    </div>
                    <div className="admin-form-group">
                      <label>Ảnh sản phẩm</label>
                      <ImageUploader
                        value={form.image}
                        onChange={url => setForm(f => ({ ...f, image: url }))}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="admin-form-group">
                      <label>Thương hiệu *</label>
                      <select value={form.brandId} onChange={e => setForm(f => ({ ...f, brandId: Number(e.target.value) }))}>
                        <option value={0}>-- Chọn --</option>
                        {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>
                    <div className="admin-form-group">
                      <label>Danh mục *</label>
                      <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: Number(e.target.value) }))}>
                        <option value={0}>-- Chọn --</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>

                    {}
                    {!isFormAccessory && (
                      <>
                        <div className="admin-form-group">
                          <label>Màn hình</label>
                          <input value={form.screen} onChange={e => setForm(f => ({ ...f, screen: e.target.value }))} placeholder="6.7 inch OLED" />
                        </div>
                        <div className="admin-form-group">
                          <label>Chip xử lý</label>
                          <input value={form.processor} onChange={e => setForm(f => ({ ...f, processor: e.target.value }))} placeholder="Apple A17 Pro" />
                        </div>
                        <div className="admin-form-group">
                          <label>Camera</label>
                          <input value={form.camera} onChange={e => setForm(f => ({ ...f, camera: e.target.value }))} placeholder="48MP + 12MP + 12MP" />
                        </div>
                        <div className="admin-form-group">
                          <label>Pin</label>
                          <input value={form.battery} onChange={e => setForm(f => ({ ...f, battery: e.target.value }))} placeholder="4422 mAh" />
                        </div>
                      </>
                    )}

                    {}
                    <div className="admin-form-group admin-grid-full-width">
                      <label>Mô tả sản phẩm</label>
                      <textarea
                        value={form.description}
                        onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                        placeholder="Nhập mô tả chi tiết sản phẩm..."
                        rows={4}
                        className="admin-input-default"
                      />
                    </div>

                    {}
                    <div className="admin-form-group admin-grid-full-width">
                      <label>Ảnh nhiều góc độ (Gallery URLs)</label>
                      <div className="admin-flex-start-8">
                        <textarea
                          value={form.galleryImages?.join('\n') || ''}
                          onChange={e =>
                            setForm(f => ({
                              ...f,
                              galleryImages: e.target.value.split('\n').filter(u => u.trim() !== ''),
                            }))
                          }
                          placeholder="Nhập mỗi URL ảnh trên một dòng..."
                          rows={4}
                          className="admin-input-flex"
                        />
                        <label
                          htmlFor="gallery-upload-btn"
                          className="adminproducts-auto-113"
                        >
                          <FiUpload /> Chọn file
                        </label>
                        <input
                          id="gallery-upload-btn"
                          type="file"
                          accept="image/*"
                          className="admin-d-none"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const newUrl = `/images/product/${file.name}`;
                            const current = form.galleryImages || [];
                            setForm(f => ({ ...f, galleryImages: [...current, newUrl] }));
                            e.target.value = '';
                          }}
                        />
                      </div>
                      <small className="admin-form-help-text">
                        Những ảnh này sẽ hiển thị bên dưới ảnh chính trong trang chi tiết sản phẩm.
                      </small>
                      {form.galleryImages && form.galleryImages.length > 0 && (
                        <div className="admin-gallery-preview-container">
                          {form.galleryImages.map((url, idx) => (
                            <div key={idx} className="adminproducts-auto-114">
                              <img src={url} alt={`gallery-${idx}`} className="admin-gallery-img"
                                onError={e => { e.currentTarget.src = 'https://placehold.co/72x72?text=?'; }} />
                              <button
                                onClick={() => {
                                  const newList = form.galleryImages?.filter((_, i) => i !== idx);
                                  setForm(f => ({ ...f, galleryImages: newList }));
                                }}
                                style={{
                                  position: 'absolute', top: 2, right: 2,
                                  background: 'rgba(239,68,68,0.85)', border: 'none', color: '#fff',
                                  borderRadius: '50%', width: 18, height: 18,
                                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  padding: 0, fontSize: 11, lineHeight: 1,
                                }}
                                title="Xóa"
                              >
                                <FiX />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {}
                    {!isFormAccessory && (
                      <div className="admin-form-group adminproducts-auto-115">
                        <div className="admin-toggle-container">
                          <label className="admin-toggle-label">
                            <input
                              type="checkbox"
                              checked={!isSimpleProduct}
                              onChange={e => {
                                const multi = e.target.checked;
                                setIsSimpleProduct(!multi);
                                if (!multi && form.variants.length > 1) {
                                  setForm(f => ({ ...f, variants: [f.variants[0]] }));
                                }
                              }}
                              className="admin-toggle-checkbox"
                            />
                            Sản phẩm có nhiều phiên bản (RAM, ROM, Màu sắc khác nhau)
                          </label>
                        </div>
                      </div>
                    )}

                    {}
                    {isFormAccessory ? (

                      <div className="variants-section adminproducts-auto-116">
                        <div className="variants-header">
                          <h3>Danh sách màu sắc</h3>
                          <button type="button" className="btn-add-variant" onClick={addVariant}><FiPlus /> Thêm màu mới</button>
                        </div>
                        {form.variants.map((v, i) => (
                          <div key={i} className="variant-row admin-variant-row-style">
                            <div className="form-grid-3">
                              <div className="admin-form-group">
                                <label>Màu sắc *</label>
                                <input value={v.color} onChange={e => updateVariant(i, 'color', e.target.value)} placeholder="Đen, Trắng, Xám..." />
                              </div>
                              <div className="admin-form-group">
                                <label>Giá gốc (đ)</label>
                                <input type="number" value={v.originalPrice} onChange={e => handleNumChange(e, 'originalPrice', i)} />
                              </div>
                              <div className="admin-form-group">
                                <label>Giá bán (đ)</label>
                                <input type="number" value={v.price} onChange={e => handleNumChange(e, 'price', i)} />
                              </div>
                              <div className="admin-form-group">
                                <label>Tồn kho *</label>
                                <input type="number" value={v.stock} onChange={e => handleNumChange(e, 'stock', i)} />
                              </div>
                              <div className="admin-form-group adminproducts-auto-117">
                                <label>Ảnh cho màu này</label>
                                <ImageUploader
                                  value={v.image}
                                  onChange={url => updateVariant(i, 'image', url)}
                                  placeholder="Chọn ảnh cho màu này..."
                                />
                              </div>
                            </div>
                            <div className="adminproducts-auto-118">
                              <button type="button" className="btn-remove-variant admin-btn-remove-variant" onClick={() => removeVariant(i)}>
                                <FiTrash2 /> Xóa màu này
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : isSimpleProduct ? (

                      <div className="form-grid-2 admin-config-section">
                        <h3 className="admin-config-title">Thông tin cấu hình &amp; Giá</h3>
                        <div className="admin-form-group">
                          <label>Giá gốc (đ)</label>
                          <input type="number" value={form.variants[0]?.originalPrice || 0} onChange={e => handleNumChange(e, 'originalPrice', 0)} />
                        </div>
                        <div className="admin-form-group">
                          <label>Giá bán (đ) *</label>
                          <input type="number" value={form.variants[0]?.price || 0} onChange={e => handleNumChange(e, 'price', 0)} />
                        </div>
                        <div className="admin-form-group">
                          <label>RAM (GB)</label>
                          <input type="number" value={form.variants[0]?.ram || 0} onChange={e => handleNumChange(e, 'ram', 0)} />
                        </div>
                        <div className="admin-form-group">
                          <label>ROM (GB)</label>
                          <input type="number" value={form.variants[0]?.rom || 0} onChange={e => handleNumChange(e, 'rom', 0)} />
                        </div>
                        <div className="admin-form-group">
                          <label>Màu sắc</label>
                          <input value={form.variants[0]?.color || ''} onChange={e => updateVariant(0, 'color', e.target.value)} placeholder="VD: Đen, Trắng..." />
                        </div>
                        <div className="admin-form-group">
                          <label>Số lượng tồn kho *</label>
                          <input type="number" value={form.variants[0]?.stock || 0} onChange={e => handleNumChange(e, 'stock', 0)} />
                        </div>
                      </div>
                    ) : (

                      <div className="variants-section adminproducts-auto-119">
                        <div className="variants-header">
                          <h3>Danh sách biến thể</h3>
                          <button type="button" className="btn-add-variant" onClick={addVariant}><FiPlus /> Thêm cấu hình mới</button>
                        </div>
                        {form.variants.map((v, i) => (
                          <div key={i} className="variant-row admin-variant-row-style">
                            <div className="form-grid-3">
                              <div className="admin-form-group">
                                <label>RAM (GB)</label>
                                <input type="number" value={v.ram} onChange={e => handleNumChange(e, 'ram', i)} />
                              </div>
                              <div className="admin-form-group">
                                <label>ROM (GB)</label>
                                <input type="number" value={v.rom} onChange={e => handleNumChange(e, 'rom', i)} />
                              </div>
                              <div className="admin-form-group">
                                <label>Màu sắc</label>
                                <input value={v.color} onChange={e => updateVariant(i, 'color', e.target.value)} placeholder="Đen, Trắng..." />
                              </div>
                              <div className="admin-form-group">
                                <label>Giá gốc (đ)</label>
                                <input type="number" value={v.originalPrice} onChange={e => handleNumChange(e, 'originalPrice', i)} />
                              </div>
                              <div className="admin-form-group">
                                <label>Giá bán (đ)</label>
                                <input type="number" value={v.price} onChange={e => handleNumChange(e, 'price', i)} />
                              </div>
                              <div className="admin-form-group">
                                <label>Tồn kho</label>
                                <input type="number" value={v.stock} onChange={e => handleNumChange(e, 'stock', i)} />
                              </div>
                            </div>
                            <div className="admin-form-group adminproducts-auto-120">
                              <label>Ảnh riêng cho phiên bản này</label>
                              <ImageUploader
                                value={v.image}
                                onChange={url => updateVariant(i, 'image', url)}
                                placeholder="Chọn ảnh cho biến thể..."
                              />
                            </div>
                            <div className="adminproducts-auto-121">
                              <button type="button" className="btn-remove-variant admin-btn-remove-variant" onClick={() => removeVariant(i)}>
                                <FiTrash2 /> Xóa phiên bản này
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>{}
            <div className="modal-footer">

              <button className="btn-cancel" onClick={() => setShowModal(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Đang lưu...' : <><FiCheck /> Lưu</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {}
      {showImport && (
        <div className="admin-modal-overlay" onClick={() => setShowImport(false)}>
          <div className="admin-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Nhập kho</h2>
              <button onClick={() => setShowImport(false)}><FiX /></button>
            </div>
            <div className="modal-body">
              <div className="admin-form-group">
                <label>Số lượng nhập</label>
                <input type="number" min={1} value={importQty} onChange={e => handleNumChange(e, 'stock' as any)} />
              </div>
              <div className="admin-form-group">
                <label>Ghi chú</label>
                <input value={importNote} onChange={e => setImportNote(e.target.value)} placeholder="Lý do nhập kho..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowImport(false)}>Hủy</button>
              <button className="btn-primary" onClick={handleImport}><FiCheck /> Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
