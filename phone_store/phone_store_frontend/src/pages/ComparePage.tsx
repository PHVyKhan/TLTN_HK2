import '../styles/ComparePage.css';
﻿import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SearchProductModal from '../components/SearchProductModal';
import axiosClient from '../utils/axiosClient';
import { FiPlus, FiX, FiShoppingCart, FiStar } from 'react-icons/fi';
import '../styles/ComparePage.css';

interface CompareProduct {
  id: number;
  name: string;
  image: string;
  price?: number;
  discountPrice?: number;
  screen?: string;
  processor?: string;
  camera?: string;
  battery?: string;
  brandName?: string;
  brandId?: number;
  rating?: number;
  variants?: Array<{ ram?: number; rom?: number; price?: number }>;
}

interface SpecItem {
  label: string;
  getValue: (p: CompareProduct) => React.ReactNode;
}

const MAX_SLOTS = 4;

const ComparePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<(CompareProduct | null)[]>(Array(MAX_SLOTS).fill(null));
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);

  useEffect(() => {
    const idsParam = searchParams.get('ids');
    if (idsParam) {
      const ids = idsParam.split(',').map(Number).slice(0, MAX_SLOTS);
      fetchProductsByIds(ids);
    } else {
      setLoading(false);
    }
  }, [searchParams]);

  const fetchProductsByIds = async (ids: number[]) => {
    if (ids.length === 0) {
      setProducts(Array(MAX_SLOTS).fill(null));
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await axiosClient.get('/products/compare', { params: { ids: ids.join(',') } });
      const fetched: CompareProduct[] = res.data;
      const newProducts: (CompareProduct | null)[] = Array(MAX_SLOTS).fill(null);
      ids.forEach((id, idx) => {
        const found = fetched.find((p) => p.id === id);
        if (found && idx < MAX_SLOTS) newProducts[idx] = found;
      });
      setProducts(newProducts);
    } catch (err) {
      console.error('Lỗi tải sản phẩm', err);
    } finally {
      setLoading(false);
    }
  };

  const updateUrlFromProducts = (prods: (CompareProduct | null)[]) => {
    const ids = prods.filter(p => p !== null).map(p => p!.id);
    if (ids.length === 0) {
      setSearchParams({});
    } else {
      setSearchParams({ ids: ids.join(',') });
    }
  };

  const handleAddToSlot = (slotIndex: number) => {
    setSelectedSlot(slotIndex);
    setModalOpen(true);
  };

  const handleSelectProduct = async (selected: { id: number }) => {
    if (selectedSlot === null) return;
    try {
      const res = await axiosClient.get(`/products/${selected.id}`);
      const newProduct: CompareProduct = res.data;
      const newProducts = [...products];
      newProducts[selectedSlot] = newProduct;
      setProducts(newProducts);
      updateUrlFromProducts(newProducts);
    } catch (err) {
      console.error('Lỗi lấy chi tiết sản phẩm', err);
    }
  };

  const handleRemoveProduct = (slotIndex: number) => {
    const newProducts = [...products];
    newProducts[slotIndex] = null;
    setProducts(newProducts);
    updateUrlFromProducts(newProducts);
  };

  const getBrandFilter = (): number | null => {
    const firstProduct = products[0];
    return firstProduct?.brandId || null;
  };

  const specKeys: SpecItem[] = [
    { label: 'Giá bán', getValue: (p) => p.discountPrice ? `${p.discountPrice.toLocaleString('vi-VN')}đ` : '---' },
    { label: 'Màn hình', getValue: (p) => p.screen || '---' },
    { label: 'CPU', getValue: (p) => p.processor || '---' },
    { label: 'RAM', getValue: (p) => p.variants?.[0]?.ram ? `${p.variants[0].ram}GB` : '---' },
    { label: 'Bộ nhớ trong', getValue: (p) => p.variants?.[0]?.rom ? `${p.variants[0].rom}GB` : '---' },
    { label: 'Camera', getValue: (p) => p.camera || '---' },
    { label: 'Pin', getValue: (p) => p.battery ? `${p.battery} mAh` : '---' },
    { label: 'Thương hiệu', getValue: (p) => p.brandName || '---' },
    { label: 'Đánh giá', getValue: (p) => p.rating ? renderStars(p.rating) : '---' },
  ];

  const renderStars = (rating: number) => {
    return (
      <div className="rating-stars">
        <span className="star-rating comparepage-auto-215">
          <FiStar className="comparepage-auto-216" /> {rating.toFixed(1)}
        </span>
      </div>
    );
  };

  if (loading) return <div className="compare-loading">Đang tải...</div>;

  return (
    <>
      <Header />
      <div className="compare-page">
        <div className="compare-container">
          <h1>So sánh sản phẩm</h1>
          <div className="compare-slots">
            {products.map((product, idx) => (
              <div key={idx} className="compare-slot">
                {product ? (
                  <div className="product-card-compare">
                    <button className="remove-slot" onClick={() => handleRemoveProduct(idx)}>
                      <FiX />
                    </button>
                    <img src={product.image} alt={product.name} />
                    <h3><span>{product.name}</span></h3>
                    <div className="slot-price">
                      {product.discountPrice?.toLocaleString('vi-VN')}đ
                    </div>
                  </div>
                ) : (
                  <button
                    className="add-slot"
                    onClick={() => handleAddToSlot(idx)}
                    title="Thêm sản phẩm để so sánh"
                  >
                    <FiPlus size={56} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {products.some(p => p !== null) && (
            <div className="compare-specs">
              <h2>Thông số kỹ thuật</h2>
              <div className="specs-table-wrapper">
                <table className="specs-table">
                  <thead>
                    <tr>
                      <th>Thông số</th>
                      {products.map((p, idx) => (
                        <th key={idx}>
                          <div className="th-product-name">
                            {p?.name || `Sản phẩm ${idx + 1}`}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {specKeys.map((spec) => (
                      <tr key={spec.label}>
                        <td className="spec-label">{spec.label}</td>
                        {products.map((p, idx) => (
                          <td key={idx}>{p ? spec.getValue(p) : '---'}</td>
                        ))}
                      </tr>
                    ))}
                    <tr className="actions-row">
                      <td className="spec-label">Hành động</td>
                      {products.map((p, idx) => (
                        <td key={idx}>
                          {p ? (
                            <div className="table-actions">
                              <Link to={`/product/${p.id}`} className="view-detail">
                                Chi tiết
                              </Link>
                              <Link to={`/product/${p.id}`} className="buy-now-btn">
                                <FiShoppingCart /> Mua ngay
                              </Link>
                            </div>
                          ) : '---'}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <SearchProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSelect={handleSelectProduct}
        brandFilter={getBrandFilter()}
        excludeIds={products.filter(p => p !== null).map(p => p!.id)}
      />
      <Footer />
    </>
  );
};

export default ComparePage;