import { useState, useEffect, useRef } from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import axiosClient from '../utils/axiosClient';
import '../styles/SearchProductModal.css';

interface ProductSuggestion {
  id: number;
  name: string;
  image: string;
  price: number;
  brandName?: string;
  brandId?: number;
  personalDiscountPrice?: number;
  commonDiscountPrice?: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (product: ProductSuggestion) => void;
  brandFilter?: number | null;
  excludeIds?: number[];
}

const SearchProductModal = ({ isOpen, onClose, onSelect, brandFilter, excludeIds = [] }: Props) => {
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState<ProductSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestedProducts, setSuggestedProducts] = useState<ProductSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setKeyword('');
      setSuggestions([]);
      fetchSuggestions();
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, brandFilter]);

  const fetchSuggestions = async () => {
    setLoadingSuggestions(true);
    try {

      let url = '/products?page=0&size=8';
      if (brandFilter) {
        url = `/products?brandId=${brandFilter}&page=0&size=12`;
      } else {
        url = '/products/best-selling?size=8';
      }
      const res = await axiosClient.get(url);
      let products = res.data.content || res.data;
      if (!Array.isArray(products)) products = [];

      const filtered = products.filter((p: any) => !excludeIds.includes(p.id));
      setSuggestedProducts(filtered.slice(0, 8));
    } catch (err) {
      console.error('Lỗi tải gợi ý', err);
      setSuggestedProducts([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  useEffect(() => {
    if (!keyword.trim()) {
      setSuggestions([]);
      return;
    }
    const delay = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await axiosClient.get('/products/search', { params: { keyword } });
        let products = res.data;
        if (brandFilter) {
          products = products.filter((p: any) => p.brandId === brandFilter);
        }

        products = products.filter((p: any) => !excludeIds.includes(p.id));
        setSuggestions(products.slice(0, 10));
      } catch (error) {
        console.error('Lỗi tìm kiếm', error);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(delay);
  }, [keyword, brandFilter, excludeIds]);

  if (!isOpen) return null;

  return (
    <div className="search-modal-overlay" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-header">
          <h3>Chọn sản phẩm để so sánh</h3>
          <button className="close-modal-btn" onClick={onClose}>
            <FiX />
          </button>
        </div>
        <div className="search-modal-input-wrapper">
          <FiSearch className="search-icon" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Tìm kiếm sản phẩm"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
        <div className="search-modal-results">
          {keyword === '' ? (
            <>
              <div className="suggestions-header">Gợi ý sản phẩm</div>
              {loadingSuggestions ? (
                <div className="search-loading">Đang tải gợi ý...</div>
              ) : suggestedProducts.length === 0 ? (
                <div className="search-empty">Không có sản phẩm gợi ý</div>
              ) : (
                suggestedProducts.map((product) => {
                  const displayPrice = product.personalDiscountPrice || product.commonDiscountPrice || product.price;
                  const hasDiscount = displayPrice < (product.price ?? 0);
                  return (
                    <div
                      key={product.id}
                      className="search-result-item"
                      onClick={() => {
                        onSelect(product);
                        onClose();
                      }}
                    >
                      <img src={product.image} alt={product.name} />
                      <div className="result-info">
                        <div className="result-name">{product.name}</div>
                        <div className="result-price">
                          {hasDiscount && (
                            <span className="old-price">{product.price?.toLocaleString('vi-VN')}đ</span>
                          )}
                          <span className="current-price">{displayPrice?.toLocaleString('vi-VN')}đ</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </>
          ) : (
            <>
              {loading && <div className="search-loading">Đang tìm kiếm...</div>}
              {!loading && suggestions.length === 0 && keyword && (
                <div className="search-empty">Không tìm thấy sản phẩm</div>
              )}
              {suggestions.map((product) => {
                const displayPrice = product.personalDiscountPrice || product.commonDiscountPrice || product.price;
                const hasDiscount = displayPrice < (product.price ?? 0);
                return (
                  <div
                    key={product.id}
                    className="search-result-item"
                    onClick={() => {
                      onSelect(product);
                      onClose();
                    }}
                  >
                    <img src={product.image} alt={product.name} />
                    <div className="result-info">
                      <div className="result-name">{product.name}</div>
                      <div className="result-price">
                        {hasDiscount && (
                          <span className="old-price">{product.price?.toLocaleString('vi-VN')}đ</span>
                        )}
                        <span className="current-price">{displayPrice?.toLocaleString('vi-VN')}đ</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchProductModal;