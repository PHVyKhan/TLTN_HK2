import '../styles/Home.css';
﻿import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import axiosClient from '../utils/axiosClient';
import { FiChevronRight, FiStar, FiClock } from 'react-icons/fi';
import HorizontalProductCard from '../components/HorizontalProductCard';
import ScrollToTop from '../components/ScrollToTop';
import '../styles/Home.css';
import type { Product } from '../types/product';
import type { Category } from '../types/category';
import type { Brand } from '../types/brand';

const Home = () => {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [_categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);

  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);

  const [phoneCategoryId, setPhoneCategoryId] = useState<number | null>(null);
  const [tabletCategoryId, setTabletCategoryId] = useState<number | null>(null);

  const [phoneProducts, setPhoneProducts] = useState<Product[]>([]);
  const [phonePage, setPhonePage] = useState(0);
  const [phoneHasMore, setPhoneHasMore] = useState(true);
  const [phoneLoading, setPhoneLoading] = useState(false);

  const [tabletProducts, setTabletProducts] = useState<Product[]>([]);
  const [tabletPage, setTabletPage] = useState(0);
  const [tabletHasMore, setTabletHasMore] = useState(true);
  const [tabletLoading, setTabletLoading] = useState(false);

  const handleRemoveRecent = (id: number) => {
    const updated = recentlyViewed.filter(p => p.id !== id);
    setRecentlyViewed(updated);
    localStorage.setItem('recentlyViewed', JSON.stringify(updated));
  };

  useEffect(() => {
    fetchInitialData();
    loadRecentlyViewed();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'recentlyViewed') {
        loadRecentlyViewed();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [featuredRes, categoriesRes, brandsRes] = await Promise.all([
        axiosClient.get('/products/featured'),
        axiosClient.get('/categories'),
        axiosClient.get('/brands'),
      ]);

      setFeatured(Array.isArray(featuredRes.data) ? featuredRes.data.slice(0, 5) : []);

      const cats = Array.isArray(categoriesRes.data) ? categoriesRes.data : [];
      setCategories(cats);

      const phoneCat = cats.find(
        (c: Category) =>
          c.name?.toLowerCase().includes('điện thoại') ||
          c.name?.toLowerCase().includes('phone')
      );
      const tabletCat = cats.find(
        (c: Category) =>
          c.name?.toLowerCase().includes('máy tính bảng') ||
          c.name?.toLowerCase().includes('tablet')
      );

      if (phoneCat) setPhoneCategoryId(phoneCat.id);
      if (tabletCat) setTabletCategoryId(tabletCat.id);

      setBrands(Array.isArray(brandsRes.data) ? brandsRes.data : []);
    } catch (error) {
      console.error('Lỗi tải dữ liệu', error);

      setFeatured([]);
      setCategories([]);
      setBrands([]);
    } finally {
      setLoading(false);
    }
  };

  const loadRecentlyViewed = () => {
    try {
      const stored = localStorage.getItem('recentlyViewed');
      if (stored) {
        setRecentlyViewed(JSON.parse(stored));
      } else {
        setRecentlyViewed([]);
      }
    } catch (e) {
      console.error('Lỗi đọc lịch sử xem', e);
      setRecentlyViewed([]);
    }
  };

  const fetchPhoneProducts = async (page: number, reset = false) => {
    if (!phoneCategoryId) return;

    setPhoneLoading(true);
    try {
      const res = await axiosClient.get('/products', {
        params: {
          categoryId: phoneCategoryId,
          page,
          size: 20,
        },
      });

      const newProducts = Array.isArray(res.data?.content) ? res.data.content : [];

      if (reset) {
        setPhoneProducts(newProducts);
      } else {
        setPhoneProducts(prev => [...prev, ...newProducts]);
      }

      setPhoneHasMore(!res.data?.last);
    } catch (error) {
      console.error('Lỗi tải điện thoại', error);
      if (reset) setPhoneProducts([]);
      setPhoneHasMore(false);
    } finally {
      setPhoneLoading(false);
    }
  };

  const fetchTabletProducts = async (page: number, reset = false) => {
    if (!tabletCategoryId) return;

    setTabletLoading(true);
    try {
      const res = await axiosClient.get('/products', {
        params: {
          categoryId: tabletCategoryId,
          page,
          size: 20,
        },
      });

      const newProducts = Array.isArray(res.data?.content) ? res.data.content : [];

      if (reset) {
        setTabletProducts(newProducts);
      } else {
        setTabletProducts(prev => [...prev, ...newProducts]);
      }

      setTabletHasMore(!res.data?.last);
    } catch (error) {
      console.error('Lỗi tải máy tính bảng', error);
      if (reset) setTabletProducts([]);
      setTabletHasMore(false);
    } finally {
      setTabletLoading(false);
    }
  };

  useEffect(() => {
    if (phoneCategoryId !== null) {
      setPhonePage(0);
      setPhoneHasMore(true);
      fetchPhoneProducts(0, true);
    }
  }, [phoneCategoryId]);

  useEffect(() => {
    if (tabletCategoryId !== null) {
      setTabletPage(0);
      setTabletHasMore(true);
      fetchTabletProducts(0, true);
    }
  }, [tabletCategoryId]);

  const handleLoadMorePhone = () => {
    if (!phoneHasMore || phoneLoading) return;
    const nextPage = phonePage + 1;
    setPhonePage(nextPage);
    fetchPhoneProducts(nextPage, false);
  };

  const handleLoadMoreTablet = () => {
    if (!tabletHasMore || tabletLoading) return;
    const nextPage = tabletPage + 1;
    setTabletPage(nextPage);
    fetchTabletProducts(nextPage, false);
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="home">
        <section className="welcome-banner">
          <div className="home__container">
            <h1>Chào mừng đến với PhoneStore</h1>
            <p>Điện thoại chính hãng - Giá tốt nhất - Dịch vụ uy tín</p>
          </div>
        </section>

        <section className="hero-banner">
          <div className="home__container">
            <img src="/images/product/quangcao.png" alt="Quảng cáo" className="home-auto-217" />
          </div>
        </section>

        {featured.length > 0 && (
          <section className="featured-products">
            <div className="home__container">
              <div className="section-header">
                <h2>
                  <FiStar /> Sản phẩm nổi bật
                </h2>
                <Link to="/products?sort=featured" className="view-all">
                  Xem tất cả <FiChevronRight />
                </Link>
              </div>
              <div className="home-product-grid">
                {featured.map(p => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {recentlyViewed.length > 0 && (
          <section className="recently-viewed">
            <div className="home__container">
              <div className="section-header">
                <h2>
                  <FiClock /> Sản phẩm đã xem
                </h2>
              </div>
              <div className="horizontal-scroll">
                {recentlyViewed.map(product => (
                  <HorizontalProductCard
                    key={product.id}
                    product={product}
                    onRemove={handleRemoveRecent}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {brands.length > 0 && (
          <section className="brands">
            <div className="home__container">
              <h2 className="section-title">Thương hiệu nổi bật</h2>
              <div className="brand-grid">
                {brands.map(brand => (
                  <Link key={brand.id} to={`/brands?brandId=${brand.id}`} className="brand-item">
                    <img src={brand.logo} alt={brand.name} />
                    <span>{brand.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="category-section">
          <div className="home__container">
            <h2 className="section-title">Điện thoại</h2>

            {phoneLoading && phoneProducts.length === 0 ? (
              <div className="home-product-grid skeleton-grid">
                {Array(10)
                  .fill(0)
                  .map((_, i) => (
                    <div key={i} className="product-card-skeleton" />
                  ))}
              </div>
            ) : phoneProducts.length > 0 ? (
              <>
                <div className="home-product-grid">
                  {phoneProducts.map(p => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {phoneHasMore && (
                  <div className="load-more-container">
                    <button
                      className="load-more-btn"
                      onClick={handleLoadMorePhone}
                      disabled={phoneLoading}
                    >
                      {phoneLoading ? 'Đang tải...' : 'Xem thêm'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              !phoneLoading && <p className="no-products">Không có sản phẩm</p>
            )}
          </div>
        </section>

        <section className="category-section">
          <div className="home__container">
            <h2 className="section-title">Máy tính bảng</h2>

            {tabletLoading && tabletProducts.length === 0 ? (
              <div className="home-product-grid skeleton-grid">
                {Array(10)
                  .fill(0)
                  .map((_, i) => (
                    <div key={i} className="product-card-skeleton" />
                  ))}
              </div>
            ) : tabletProducts.length > 0 ? (
              <>
                <div className="home-product-grid">
                  {tabletProducts.map(p => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {tabletHasMore && (
                  <div className="load-more-container">
                    <button
                      className="load-more-btn"
                      onClick={handleLoadMoreTablet}
                      disabled={tabletLoading}
                    >
                      {tabletLoading ? 'Đang tải...' : 'Xem thêm'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              !tabletLoading && <p className="no-products">Không có sản phẩm</p>
            )}
          </div>
        </section>
      </main>
      <Footer />
      <ScrollToTop />
    </>
  );
};

export default Home;