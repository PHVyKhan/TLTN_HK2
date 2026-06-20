import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiLoader } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import FilterSidebar from '../components/FilterSidebar';
import Pagination from '../components/Pagination';
import axiosClient from '../utils/axiosClient';

import '../styles/ProductList.css';
import ScrollToTop from '../components/ScrollToTop';
import type { Product } from '../types/product';
import type { Brand } from '../types/brand';
import type { Category } from '../types/category';

const ProductList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const controllerRef = useRef<AbortController | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [firstLoading, setFirstLoading] = useState(true);
  const [error, setError] = useState('');

  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const productTopRef = useRef<HTMLDivElement | null>(null);
  const keyword = searchParams.get('keyword');

  useEffect(() => {
    if (keyword) {
      const current = Object.fromEntries(searchParams.entries());

      setSearchParams({
        ...current,
        page: '0'
      });
    }
  }, [keyword]);

  const filters = useMemo(() => {
    return {
      page: Number(searchParams.get('page') || 0),
      category: searchParams.get('category')
        ? Number(searchParams.get('category'))
        : undefined,
      brand: searchParams.get('brand')
        ? Number(searchParams.get('brand'))
        : undefined,
      minPrice: searchParams.get('minPrice')
        ? Number(searchParams.get('minPrice'))
        : undefined,
      maxPrice: searchParams.get('maxPrice')
        ? Number(searchParams.get('maxPrice'))
        : undefined,
      ram: searchParams.get('ram')
        ? Number(searchParams.get('ram'))
        : undefined,
      rom: searchParams.get('rom')
        ? Number(searchParams.get('rom'))
        : undefined,
      chip: searchParams.get('chip') || undefined,
      pinMin: searchParams.get('pinMin')
        ? Number(searchParams.get('pinMin'))
        : undefined,
      pinMax: searchParams.get('pinMax')
        ? Number(searchParams.get('pinMax'))
        : undefined
    };
  }, [searchParams]);

  useEffect(() => {
    fetchBrandsAndCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
    return () => controllerRef.current?.abort();
  }, [filters, keyword]);

  const fetchBrandsAndCategories = async () => {
    try {
      const [brandsRes, categoriesRes] = await Promise.all([
        axiosClient.get('/brands'),
        axiosClient.get('/categories')
      ]);

      setBrands(brandsRes.data || []);
      setCategories(categoriesRes.data || []);
    } catch {
      setBrands([]);
      setCategories([]);
    }
  };

  const fetchProducts = async () => {
    try {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      setLoading(true);
      setError('');

      const params: Record<string, any> = {
        page: filters.page,
        size: 12
      };

      if (filters.category != null) params.categoryId = filters.category;
      if (filters.brand != null) params.brandId = filters.brand;
      if (filters.minPrice != null) params.minPrice = filters.minPrice;
      if (filters.maxPrice != null) params.maxPrice = filters.maxPrice;
      if (filters.ram != null) params.ram = filters.ram;
      if (filters.rom != null) params.rom = filters.rom;
      if (filters.chip) params.chip = filters.chip;
      if (filters.pinMin != null) params.pinMin = filters.pinMin;
      if (filters.pinMax != null) params.pinMax = filters.pinMax;
      if (keyword) params.keyword = keyword;

      const res = await axiosClient.get('/products', {
        params,
        signal: controller.signal
      });

      console.log("PRODUCTS RESPONSE:", res.data);
      setProducts(res.data.content || []);
      setTotalPages(res.data.totalPages || 0);
      setTotalElements(res.data.totalElements || 0);
    } catch (err: any) {
      if (err.name === 'CanceledError') return;

      setError('Không thể tải sản phẩm');
      setProducts([]);
    } finally {
      setLoading(false);
      setFirstLoading(false);
    }
  };

  const handleFilterChange = (newParams: Record<string, any>) => {
    const current = Object.fromEntries(searchParams.entries());
    const merged: Record<string, string> = {};

    Object.entries({ ...current, ...newParams }).forEach(([key, value]) => {
      if (
        value !== undefined &&
        value !== null &&
        value !== '' &&
        !(key === 'page' && Number(value) === 0)
      ) {
        merged[key] = String(value);
      }
    });

    if (!('page' in newParams)) {
      merged.page = '0';
    }

    setSearchParams(merged);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage === filters.page) return;

    const current = Object.fromEntries(searchParams.entries());

    setSearchParams({
      ...current,
      page: String(newPage)
    });
  };

  return (
    <>
      <Header />

      <div className="pl-page">
        <div className="pl-container">

          {}
          <aside className="pl-sidebar">
            <FilterSidebar
              brands={brands}
              categories={categories}
              filters={filters}
              onFilter={handleFilterChange}
            />
          </aside>

          {}
          <main className="pl-content">

            <div className="pl-top" ref={productTopRef}>
              <div className="pl-summary">
                Hiển thị {products.length} / {totalElements} sản phẩm
              </div>

              {totalPages > 1 && (
                <Pagination
                  currentPage={filters.page}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              )}
            </div>

            {}
            {loading ? (
              firstLoading ? (
                <div className="pl-loading-box">
                  <FiLoader className="pl-loading-icon" />
                  <p>Đang tải sản phẩm...</p>
                </div>
              ) : (
                <div className="pl-grid pl-grid-loading">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="pl-skeleton-card" />
                  ))}
                </div>
              )
            ) : error ? (
              <div className="pl-state-box">
                <p className="pl-error">{error}</p>
                <button onClick={fetchProducts}>Thử lại</button>
              </div>
            ) : products.length === 0 ? (
              <div className="pl-state-box">
                <p>Không tìm thấy sản phẩm</p>
              </div>
            ) : (
              <div className="pl-grid">
                {products.map(p => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}

          </main>
        </div>
      </div>

      <Footer />
       <ScrollToTop />
    </>
  );
};

export default ProductList;