import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiChevronDown } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import axiosClient from '../utils/axiosClient';
import '../styles/BrandsPage.css';
import ScrollToTop from '../components/ScrollToTop';
import type { Brand } from '../types/brand';
import type { Product } from '../types/product';

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'rating_desc';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Mặc định' },
  { value: 'price_asc', label: 'Giá: Thấp → Cao' },
  { value: 'price_desc', label: 'Giá: Cao → Thấp' },
  { value: 'rating_desc', label: 'Đánh giá cao nhất' },
];

const BrandsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [sortOpen, setSortOpen] = useState(false);

  const currentPage = Number(searchParams.get('page')) || 0;
  const currentSort = (searchParams.get('sort') as SortOption) || 'default';
  const pageSize = 15;

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const res = await axiosClient.get('/brands');
        const brandsData = res.data;
        setBrands(brandsData);

        const brandIdParam = searchParams.get('brandId');
        if (!brandIdParam && brandsData.length > 0) {
          setSearchParams({ brandId: String(brandsData[0].id), page: '0', sort: 'default' });
        } else if (brandIdParam) {
          setSelectedBrandId(Number(brandIdParam));
        }
      } catch (err) {
        console.error('Lỗi tải thương hiệu:', err);
        setError('Không thể tải danh sách thương hiệu');
      }
    };
    fetchBrands();
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const brandId = searchParams.get('brandId');
    if (!brandId) return;

    const brandIdNum = Number(brandId);
    setSelectedBrandId(brandIdNum);
    fetchProducts(brandIdNum, currentPage, currentSort);
  }, [searchParams, currentPage, currentSort]);

  const fetchProducts = async (brandId: number, page: number, sort: SortOption) => {
    try {
      setLoading(true);
      setError('');

      let sortBy = '';
      let sortDir = '';
      if (sort === 'price_asc') { sortBy = 'discountPrice'; sortDir = 'asc'; }
      if (sort === 'price_desc') { sortBy = 'discountPrice'; sortDir = 'desc'; }
      if (sort === 'rating_desc') { sortBy = 'rating'; sortDir = 'desc'; }

      const params: Record<string, string | number> = { brandId, page, size: pageSize };
      if (sortBy) { params.sortBy = sortBy; params.sortDir = sortDir; }

      const res = await axiosClient.get('/products', { params });
      let fetched: Product[] = res.data.content || [];

      if (sort === 'price_asc')
        fetched = [...fetched].sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
      if (sort === 'price_desc')
        fetched = [...fetched].sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
      if (sort === 'rating_desc')
        fetched = [...fetched].sort((a, b) => b.rating - a.rating);

      setProducts(fetched);
      setTotalPages(res.data.totalPages || 0);
      setTotalElements(res.data.totalElements || 0);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Không thể tải sản phẩm');
      setProducts([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  const handleBrandClick = (brandId: number) => {
    if (brandId === selectedBrandId) return;
    setSearchParams({ brandId: String(brandId), page: '0', sort: currentSort });
  };

  const handlePageChange = (newPage: number) => {
  if (newPage === currentPage) return;
  setSearchParams({ brandId: String(selectedBrandId), page: String(newPage), sort: currentSort });
};

  const handleSortChange = (sort: SortOption) => {
    setSearchParams({ brandId: String(selectedBrandId), page: '0', sort });
    setSortOpen(false);
  };

  const selectedBrand = brands.find(b => b.id === selectedBrandId);
  const currentSortLabel = SORT_OPTIONS.find(o => o.value === currentSort)?.label ?? 'Mặc định';

  return (
    <>
      <Header />
      <main className="brands-page">
        <div className="brands-container">
          {}
          <div className="brands-banner">
            <div className="brands-slider">
              {brands.map((brand) => (
                <button
                  key={brand.id}
                  className={`brand-item ${selectedBrandId === brand.id ? 'active' : ''}`}
                  onClick={() => handleBrandClick(brand.id)}
                >
                  <div className="brand-logo">
                    <img src={brand.logo} alt={brand.name} />
                  </div>
                  <span className="brand-name">{brand.name}</span>
                </button>
              ))}
            </div>
          </div>

          {}
          <div className="brand-products">
            <div className="products-header">
              <h2>{selectedBrand ? `Sản phẩm ${selectedBrand.name}` : 'Sản phẩm'}</h2>

              <div className="products-header-right">
                {totalElements > 0 && (
                  <span className="products-count">
                    {products.length} / {totalElements} sản phẩm
                  </span>
                )}

                {}
                <div className="sort-dropdown" id="brands-sort-dropdown">
                  <button
                    className={`sort-toggle-btn ${sortOpen ? 'open' : ''}`}
                    onClick={() => setSortOpen(v => !v)}
                    aria-haspopup="listbox"
                    aria-expanded={sortOpen}
                  >
                    <span>Sắp xếp: <strong>{currentSortLabel}</strong></span>
                    <FiChevronDown className={`sort-chevron ${sortOpen ? 'open' : ''}`} />
                  </button>

                  {sortOpen && (
                    <ul className="sort-menu" role="listbox">
                      {SORT_OPTIONS.map(opt => (
                        <li
                          key={opt.value}
                          role="option"
                          aria-selected={currentSort === opt.value}
                          className={`sort-menu-item ${currentSort === opt.value ? 'active' : ''}`}
                          onClick={() => handleSortChange(opt.value)}
                        >
                          {opt.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {error && (
              <div className="error-state">
                <p>{error}</p>
                <button onClick={() => fetchProducts(selectedBrandId!, currentPage, currentSort)}>Thử lại</button>
              </div>
            )}

            {!error && loading && (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Đang tải sản phẩm...</p>
              </div>
            )}

            {!error && !loading && products.length === 0 && (
              <div className="empty-state">
                <p>Chưa có sản phẩm nào cho thương hiệu này.</p>
              </div>
            )}

            {!error && !loading && products.length > 0 && (
              <>
                <div className="products-grid">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {totalPages > 1 && (
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <ScrollToTop />
    </>
  );
};

export default BrandsPage;