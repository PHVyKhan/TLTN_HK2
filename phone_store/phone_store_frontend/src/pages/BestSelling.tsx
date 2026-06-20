import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ScrollToTop from '../components/ScrollToTop';
import axiosClient from '../utils/axiosClient';
import {
  FiStar,
  FiTrendingUp,
  FiShoppingBag,
  FiAward,
  FiZap,
  FiCalendar,
  FiEye,
} from 'react-icons/fi';
import type { Product } from '../types/product';
import '../styles/BestSelling.css';

const RANK_CONFIGS = [
  {
    rank: 1,
    badge: 'Quán Quân',
    gradient: 'linear-gradient(135deg, #FFD700 0%, #FFB300 100%)',
    glow: 'rgba(255, 193, 7, 0.4)',
    accent: '#FFB300',
    bgCard: '#fff',
    border: '#FFD700',
    badgeIcon: <FiAward size={18} />,
  },
  {
    rank: 2,
    badge: 'Á Quân',
    gradient: 'linear-gradient(135deg, #E2E8F0 0%, #CBD5E1 100%)',
    glow: 'rgba(148, 163, 184, 0.3)',
    accent: '#64748B',
    bgCard: '#fff',
    border: '#CBD5E1',
    badgeIcon: <FiTrendingUp size={18} />,
  },
  {
    rank: 3,
    badge: 'Hạng Ba',
    gradient: 'linear-gradient(135deg, #FED7AA 0%, #FDBA74 100%)',
    glow: 'rgba(251, 146, 60, 0.3)',
    accent: '#F97316',
    bgCard: '#fff',
    border: '#FDBA74',
    badgeIcon: <FiZap size={18} />,
  },
];

const RankBadge = ({ rank }: { rank: number }) => {
  const config = RANK_CONFIGS[rank - 1];
  return (
    <div
      className="rank-badge"
      style={{ background: config.gradient, boxShadow: `0 0 12px ${config.glow}` }}
    >
      {config.badgeIcon}
      <span>{config.badge}</span>
    </div>
  );
};

const TopProductCard = ({ product, rank }: { product: Product; rank: number }) => {
  const config = RANK_CONFIGS[rank - 1];
  const originalPrice = product.price ?? 0;

  let displayPrice = originalPrice;
  let discountPercent = 0;

  if (product.personalDiscountPrice) {
    displayPrice = product.personalDiscountPrice;
    discountPercent = product.personalDiscountPercent ?? 0;
  } else if (product.commonDiscountPrice) {
    displayPrice = product.commonDiscountPrice;
    discountPercent = product.commonDiscountPercent ?? 10;
  } else if (product.discountPrice) {
    displayPrice = product.discountPrice;
    discountPercent = product.discountPercent ?? 0;
  }

  const hasDiscount = displayPrice < originalPrice && originalPrice > 0;

  return (
    <div
      className={`top-product-card top-product-card--rank${rank}`}
      style={
        {
          '--card-bg': config.bgCard,
          '--card-border': config.border,
          '--card-glow': config.glow,
          '--card-accent': config.accent,
        } as React.CSSProperties
      }
    >
      <RankBadge rank={rank} />
      <div className="top-card__watermark">{rank}</div>
      <Link to={`/product/${product.id}`} className="top-card__image-wrap">
        {discountPercent > 0 && (
          <div className="top-card__discount-bubble">Giảm {discountPercent}%</div>
        )}
        <img src={product.image} alt={product.name} className="top-card__img" />
      </Link>
      <div className="top-card__content">
        <p className="top-card__brand">{product.brandName || product.categoryName || ''}</p>
        <Link to={`/product/${product.id}`} className="top-card__name">
          {product.name}
        </Link>
        <div className="top-card__prices">
          {hasDiscount && (
            <span className="top-card__old-price">{originalPrice.toLocaleString('vi-VN')}đ</span>
          )}
          <span className="top-card__price" style={{ color: config.accent }}>
            {displayPrice.toLocaleString('vi-VN')}đ
          </span>
        </div>

        <div className="top-card__stats">
          <div className="top-card__rating">
            <FiStar className="star-icon" />
            <span>{product.rating?.toFixed(1) ?? '---'}</span>
          </div>
          <div className="top-card__sold">
            <FiShoppingBag />
            <span>
              Đã bán: <strong>{product.sold ?? 0}</strong>
            </span>
          </div>
        </div>
        {product.totalStock !== undefined && (
          <div className="top-card__stock">
            {product.totalStock > 0 ? (
              <span className="in-stock">Còn {product.totalStock} sản phẩm</span>
            ) : (
              <span className="out-of-stock">Hết hàng</span>
            )}
          </div>
        )}
        <Link to={`/product/${product.id}`} className="top-card__btn" style={{ background: config.gradient }}>
          Xem chi tiết
        </Link>
      </div>
    </div>
  );
};

const RankedProductRow = ({ product, rank }: { product: Product; rank: number }) => {
  const originalPrice = product.price ?? 0;

  let displayPrice = originalPrice;
  let discountPercent = 0;
  let discountSource = '';

  if (product.personalDiscountPrice) {
    displayPrice = product.personalDiscountPrice;
    discountPercent = product.personalDiscountPercent ?? 0;
    discountSource = 'personal';
  } else if (product.commonDiscountPrice) {
    displayPrice = product.commonDiscountPrice;
    discountPercent = product.commonDiscountPercent ?? 10;
    discountSource = 'common';
  } else if (product.discountPrice) {
    displayPrice = product.discountPrice;
    discountPercent = product.discountPercent ?? 0;
    discountSource = 'admin';
  }

  const hasDiscount = displayPrice < originalPrice && originalPrice > 0;

  return (
    <div className="ranked-row">
      <div className="ranked-row__rank">
        <span className="ranked-row__rank-num">{rank}</span>
      </div>
      <Link to={`/product/${product.id}`} className="ranked-row__image-wrap">
        <img src={product.image} alt={product.name} className="ranked-row__img" />
      </Link>
      <div className="ranked-row__info">
        <p className="ranked-row__brand">{product.brandName || ''}</p>
        <Link to={`/product/${product.id}`} className="ranked-row__name">
          {product.name}
        </Link>
        <div className="ranked-row__meta">
          <span className="ranked-row__rating">
            <FiStar className="star-icon" /> {product.rating?.toFixed(1) ?? '---'}
          </span>
          <span className="ranked-row__sold">
            <FiShoppingBag /> Đã bán: {product.sold ?? 0}
          </span>
          {discountPercent > 0 && (
            <span className={`ranked-row__discount-tag ${discountSource}`}>Giảm {discountPercent}%</span>
          )}
        </div>
      </div>
      <div className="ranked-row__price-block">
        {hasDiscount && (
          <span className="ranked-row__old-price">{originalPrice.toLocaleString('vi-VN')}đ</span>
        )}
        <span className="ranked-row__price">{displayPrice.toLocaleString('vi-VN')}đ</span>
        <Link to={`/product/${product.id}`} className="ranked-row__btn">
          Xem chi tiết
        </Link>
      </div>
    </div>
  );
};

type Period = 'ALL' | 'WEEK' | 'MONTH' | 'TODAY_VIEWS';

const BestSelling = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [totalViews, setTotalViews] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('ALL');

  useEffect(() => {
    window.scrollTo(0, 0);
    fetchBestSelling(period);
  }, [period]);

  const fetchBestSelling = async (p: Period) => {
    try {
      setLoading(true);
      setError(null);
      const params = p !== 'ALL' ? { period: p } : {};
      const res = await axiosClient.get('/products/best-selling', { params });

      if (p === 'TODAY_VIEWS') {

        const data = res.data as { products: Product[], totalViews: number };
        setProducts(data.products || []);
        setTotalViews(data.totalViews || 0);
      } else {

        setProducts(Array.isArray(res.data) ? res.data : []);
        setTotalViews(0);
      }
    } catch (err) {
      console.error('Lỗi tải sản phẩm bán chạy:', err);
      setError('Không thể tải dữ liệu. Vui lòng thử lại sau.');
      setProducts([]);
      setTotalViews(0);
    } finally {
      setLoading(false);
    }
  };

  const top3 = products.slice(0, 3);
  const rest = products.slice(3);

  const totalProducts = products.length;
  const totalSold = products.reduce((sum, p) => sum + (p.sold ?? 0), 0);
  const totalStock = products.reduce((sum, p) => sum + (p.totalStock ?? 0), 0);

  return (
    <>
      <Header />
      <main className="best-selling-page">
        {}
        <section className="bs-hero">
          <div className="bs-hero__container">
            <div className="bs-hero__content">
              <div className="bs-hero__icon">
                <FiTrendingUp />
              </div>
              <h1 className="bs-hero__title">Sản Phẩm Bán Chạy</h1>
              <p className="bs-hero__subtitle">
                {period === 'TODAY_VIEWS'
                  ? 'Top 10 sản phẩm được xem nhiều nhất hôm nay'
                  : 'Top 10 sản phẩm được khách hàng tin tưởng và lựa chọn nhiều nhất'}
              </p>
              <div className="bs-hero__stats">
                <div className="bs-hero__stat">
                  <strong>{totalProducts}</strong>
                  <span>Sản phẩm hot</span>
                </div>
                <div className="bs-hero__divider" />
                <div className="bs-hero__stat">
                  <strong>
                    {period !== 'TODAY_VIEWS'
                      ? totalSold.toLocaleString('vi-VN')
                      : totalViews.toLocaleString('vi-VN')}
                  </strong>
                  <span>{period !== 'TODAY_VIEWS' ? 'Đã bán ra' : 'Lượt xem'}</span>
                </div>
                <div className="bs-hero__divider" />
                <div className="bs-hero__stat">
                  <strong>{totalStock.toLocaleString('vi-VN')}</strong>
                  <span>Tổng tồn kho</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {}
        <div className="bs-tabs">
          <div className="bs-container">
            <div className="bs-tabs__wrapper">
              <button
                className={`bs-tab ${period === 'ALL' ? 'active' : ''}`}
                onClick={() => setPeriod('ALL')}
              >
                <FiTrendingUp /> Mọi thời đại
              </button>
              <button
                className={`bs-tab ${period === 'WEEK' ? 'active' : ''}`}
                onClick={() => setPeriod('WEEK')}
              >
                <FiCalendar /> Tuần này
              </button>
              <button
                className={`bs-tab ${period === 'MONTH' ? 'active' : ''}`}
                onClick={() => setPeriod('MONTH')}
              >
                <FiCalendar /> Tháng này
              </button>
              <button
                className={`bs-tab ${period === 'TODAY_VIEWS' ? 'active' : ''}`}
                onClick={() => setPeriod('TODAY_VIEWS')}
              >
                <FiEye /> Xem nhiều hôm nay
              </button>
            </div>
          </div>
        </div>

        {}
        {loading ? (
          <div className="bs-loading">
            <div className="bs-spinner" />
            <p>Đang tải sản phẩm...</p>
          </div>
        ) : error ? (
          <div className="bs-error">
            <p>{error}</p>
            <button onClick={() => fetchBestSelling(period)}>Thử lại</button>
          </div>
        ) : products.length === 0 ? (
          <div className="bs-empty">
            <FiShoppingBag size={64} />
            <p>
              {period === 'TODAY_VIEWS'
                ? 'Chưa có sản phẩm nào được xem hôm nay.'
                : 'Chưa có dữ liệu sản phẩm bán chạy.'}
            </p>
          </div>
        ) : (
          <div className="bs-content">
            {top3.length > 0 && (
              <section className="bs-top3">
                <div className="bs-container">
                  <div className="bs-section-title">
                    <FiAward />
                    <h2>Top 3 Bán Chạy Nhất</h2>
                  </div>
                  <div className="bs-podium">
                    {top3.length > 1 && (
                      <div className="bs-podium__slot bs-podium__slot--2">
                        <TopProductCard product={top3[1]} rank={2} />
                      </div>
                    )}
                    {top3.length > 0 && (
                      <div className="bs-podium__slot bs-podium__slot--1">
                        <TopProductCard product={top3[0]} rank={1} />
                      </div>
                    )}
                    {top3.length > 2 && (
                      <div className="bs-podium__slot bs-podium__slot--3">
                        <TopProductCard product={top3[2]} rank={3} />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {rest.length > 0 && (
              <section className="bs-rest">
                <div className="bs-container">
                  <div className="bs-section-title">
                    <FiTrendingUp />
                    <h2>Tiếp Theo Bán Chạy</h2>
                  </div>
                  <div className="bs-rest-list">
                    {rest.map((product, index) => (
                      <RankedProductRow key={product.id} product={product} rank={index + 4} />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
      <Footer />
      <ScrollToTop />
    </>
  );
};

export default BestSelling;