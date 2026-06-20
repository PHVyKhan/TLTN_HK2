import { useEffect, useState, useMemo } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import ReviewSection from '../components/ReviewSection';
import axiosClient from '../utils/axiosClient';
import { FiStar, FiPlus } from 'react-icons/fi';
import { useParams, useNavigate } from 'react-router-dom';
import { useCart } from "../context/CartContext";
import '../styles/ProductDetail.css';
import { useNotification } from '../context/NotificationContext';
import type { ProductDetailType, SimilarProduct } from '../types/product';
import type { Variant } from '../types/variant';

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<ProductDetailType | null>(null);
  const [similar, setSimilar] = useState<SimilarProduct[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [currentImage, setCurrentImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const navigate = useNavigate();
  const { showNotification } = useNotification();

  const format = (n: number) => n.toLocaleString('vi-VN');

  const formatRom = (rom?: number) => {
    if (!rom) return '';
    return rom <= 10 ? `${rom} TB` : `${rom} GB`;
  };

  const isAccessory = useMemo(() => {
    if (!product?.categoryName) return false;
    return product.categoryName.toLowerCase().includes('phụ kiện');
  }, [product]);

  const romOptions = useMemo(() => {
    if (!product?.variants || isAccessory) return [];
    return [...new Set(product.variants.map(v => v.rom))];
  }, [product, isAccessory]);

  const accessoryColorOptions = useMemo(() => {
    if (!product?.variants || !isAccessory) return [];
    return [...new Set(product.variants.map(v => v.color))];
  }, [product, isAccessory]);

  const colorOptionsForSelectedRom = useMemo(() => {
    if (!product?.variants || !selectedVariant?.rom || isAccessory) return [];
    const variantsWithSameRom = product.variants.filter(v => v.rom === selectedVariant.rom);
    return Array.from(new Set(variantsWithSameRom.map(v => v.color)));
  }, [product, selectedVariant?.rom, isAccessory]);

  const updateVariant = (variant: Variant) => {
    setSelectedVariant(variant);

    const imageUrl =
      (variant.image && variant.image.trim() !== '' ? variant.image : null) ||
      product?.image ||
      '/images/placeholder.png';
    setCurrentImage(imageUrl);
  };

  const handleRomSelect = (rom: number) => {
    if (!product?.variants) return;

    const variantsByRom = product.variants.filter(v => v.rom === rom);
    const best = getBestVariant(variantsByRom);

    if (best) updateVariant(best);
  };

  const handleAccessoryColorSelect = (color: string) => {
    if (!product?.variants) return;
    const variantsByColor = product.variants.filter(v => v.color === color);
    const best = getBestVariant(variantsByColor);
    if (best) updateVariant(best);
  };

  const handleColorSelect = (color: string) => {
    if (!product?.variants || !selectedVariant?.rom) return;
    const variantsByColor = product.variants.filter(
      v => v.color === color && v.rom === selectedVariant.rom
    );
    const best = getBestVariant(variantsByColor);
    if (best) updateVariant(best);
  };

  useEffect(() => {
    const abortController = new AbortController();

    const fetchData = async () => {
      try {
        setLoading(true);
        const [detailRes, similarRes] = await Promise.all([
          axiosClient.get(`/products/${id}`, { signal: abortController.signal }),
          axiosClient.get(`/products/${id}/similar`, { signal: abortController.signal })
        ]);
        setProduct(detailRes.data);
        setSimilar(similarRes.data || []);
      } catch (error: any) {
        if (error.name === 'CanceledError' || error.message === 'canceled') {
          return;
        }
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      abortController.abort();
    };
  }, [id]);

  useEffect(() => {
    if (!product) return;

    const setImg = new Set<string>();

    if (product.image) setImg.add(product.image);

    if (product.galleryImages?.length) {
      product.galleryImages.forEach(img => setImg.add(img));
    } else {

      if (product.variants?.length > 1) {
        product.variants.forEach(v => {
          if (v.image) setImg.add(v.image);
        });
      } else if (product.variants?.length === 1) {
        const vImg = product.variants[0].image;
        if (vImg && vImg !== product.image) {
          setImg.add(vImg);
        }
      }
    }

    setGalleryImages(Array.from(setImg));
  }, [product]);

  useEffect(() => {
    if (!product) return;

    const stored = localStorage.getItem('recentlyViewed');
    let viewed = stored ? JSON.parse(stored) : [];

    const finalPrice = product.price || (product.variants && product.variants.length > 0 ? product.variants[0].price : 0);
    const finalDiscount = product.discountPrice || null;

    viewed = viewed.filter((p: any) => p.id !== product.id);

    viewed.unshift({
      id: product.id,
      name: product.name,
      price: finalPrice,
      discountPrice: finalDiscount,
      image: product.image || '/images/placeholder.png',
      rating: product.rating || 0
    });

    viewed = viewed.slice(0, 10);

    localStorage.setItem('recentlyViewed', JSON.stringify(viewed));
  }, [product]);

  useEffect(() => {
    if (!product) return;

    if (product.variants?.length) {
      const best = getBestVariant(product.variants);
      if (best) updateVariant(best);
    } else {
      setCurrentImage(product.image || '/images/placeholder.png');
    }
  }, [product]);

  const variantBasePrice = selectedVariant?.price ?? product?.variants?.[0]?.price ?? product?.price ?? 0;
  const variantOriginalPrice = selectedVariant?.originalPrice ?? product?.price ?? null;

  let displayPrice = variantBasePrice;
  let originalPrice: number | null = variantOriginalPrice;
  let discountSource = '';

  if (product?.personalDiscountPrice) {
    displayPrice = product.personalDiscountPrice;
    originalPrice = product?.price ?? null;
    discountSource = 'personal';
  } else if (product?.commonDiscountPrice) {
    displayPrice = product.commonDiscountPrice;
    originalPrice = product?.price ?? null;
    discountSource = 'common';
  } else if (variantOriginalPrice && variantBasePrice < (variantOriginalPrice ?? Infinity)) {

    displayPrice = variantBasePrice;
    originalPrice = variantOriginalPrice;
    discountSource = 'variant';
  }

  const discountPercent = originalPrice && displayPrice
    ? Math.round((1 - displayPrice / originalPrice) * 100)
    : 0;
  const stock = selectedVariant?.stock ?? 0;

  const handleAddToCart = async () => {
    if (!product || !selectedVariant || loadingAdd) return;
    setLoadingAdd(true);
    try {
      await addToCart(
        {
          productId: product.id,
          variantId: selectedVariant.id,
          name: product.name,
          price: displayPrice,
          image: currentImage,
          ram: selectedVariant.ram,
          rom: selectedVariant.rom,
          color: selectedVariant.color,
          quantity: 1,
          originalPrice: originalPrice,
          discountPercent: discountPercent,
          discountSource: discountSource
        },
        product.brandId,
        product.categoryId
      );
      showNotification('success', "Đã thêm vào giỏ hàng");
    } finally {
      setLoadingAdd(false);
    }
  };
  const [loadingAdd, setLoadingAdd] = useState(false);

  const handleBuyNow = async () => {
    if (!product || !selectedVariant || loadingAdd) return;

    setLoadingAdd(true);
    try {
      await addToCart(
        {
          productId: product.id,
          variantId: selectedVariant.id,
          name: product.name,
          price: displayPrice,
          image: currentImage,
          ram: selectedVariant.ram,
          rom: selectedVariant.rom,
          color: selectedVariant.color,
          quantity: 1,
          originalPrice: originalPrice,
          discountPercent: discountPercent,
          discountSource: discountSource
        },
        product.brandId,
        product.categoryId
      );

      navigate('/cart');
    } finally {
      setLoadingAdd(false);
    }
  };

  const getBestVariant = (variants?: Variant[]) => {
    if (!variants || variants.length === 0) return null;

    const inStock = variants.filter(v => v.stock > 0);
    const list = inStock.length > 0 ? inStock : variants;

    return [...list].sort((a, b) => {
      if (a.price !== b.price) return a.price - b.price;
      if (a.rom !== b.rom) return a.rom - b.rom;
      return b.stock - a.stock;
    })[0];
  };

  useEffect(() => {
    if (!product || !selectedVariant) return;

    if (selectedVariant.stock <= 0) {
      const fallback = getBestVariant(product.variants);
      if (fallback && fallback.id !== selectedVariant.id) {
        updateVariant(fallback);
      }
    }
  }, [selectedVariant, product]);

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

  if (!product) return <div>Không tìm thấy sản phẩm</div>;

  return (
    <>
      <Header />
      <main className="product-detail">
        <div className="detail-container">
          {}
          <div className="left-section">
            <div className="product-images">
              {currentImage ? (
                <img
                  src={currentImage}
                  className="main-image fade-in"
                  alt={product.name}
                  onError={(e) => {
                    e.currentTarget.src = '/images/placeholder.png';
                  }}
                />
              ) : (
                <div className="placeholder-image">Đang tải ảnh...</div>
              )}
              {}
              {galleryImages.length > 0 && (
                <div className="thumbnail-list">
                  {galleryImages.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className={`thumbnail ${currentImage === img ? 'active' : ''}`}
                      onClick={() => setCurrentImage(img)}
                      onError={(e) => {
                        e.currentTarget.src = '/images/placeholder.png';
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="product-description-box">
              <h3>Mô tả sản phẩm</h3>
              <p>{product.description}</p>
            </div>
          </div>

          {}
          <div className="right-section">
            <h1>{product.name}</h1>
            <div className="product-meta">
              <FiStar className="star-icon" />
              <span>{product.rating?.toFixed(1)}</span>
              <span>{product.brandName}</span>
            </div>

            <div className="price-box">
              {originalPrice && <span className="old-price">{format(originalPrice)}đ</span>}
              <span className="current-price">{format(displayPrice)} đ</span>
              {discountPercent > 0 && (
                <span className={`discount-badge ${discountSource === 'personal' ? 'personal' : discountSource === 'common' ? 'common' : 'admin'}`}>
                  {discountSource === 'personal' && `Giảm ${discountPercent}%`}
                  {discountSource === 'common' && `Giảm ${discountPercent}%`}
                  {discountSource === 'admin' && `Giảm ${discountPercent}%`}
                </span>
              )}
            </div>

            <div className={`stock ${stock > 0 ? 'in' : 'out'}`}>
              {stock > 0 ? 'Còn hàng' : 'Hết hàng'}
            </div>

            {}
            <div className="variant-box">
              {isAccessory ? (

                <>
                  <p>Màu sắc</p>
                  <div className="variant-options">
                    {accessoryColorOptions.map(color => {
                      const available = product.variants.some(
                        v => v.color === color && v.stock > 0
                      );
                      return (
                        <button
                          key={color}
                          disabled={!available}
                          className={`variant-btn ${selectedVariant?.color === color ? 'active' : ''}`}
                          onClick={() => handleAccessoryColorSelect(color)}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (

                <>
                  <p>Phiên bản</p>
                  <div className="variant-options">
                    {romOptions.map(rom => {
                      const available = product.variants.some(v => v.rom === rom && v.stock > 0);
                      return (
                        <button
                          key={rom}
                          disabled={!available}
                          className={`variant-btn ${selectedVariant?.rom === rom ? 'active' : ''}`}
                          onClick={() => handleRomSelect(rom)}
                        >
                          {formatRom(rom)}
                        </button>
                      );
                    })}
                  </div>

                  <p>Màu sắc</p>
                  <div className="variant-options">
                    {colorOptionsForSelectedRom.map(color => {
                      const available = product.variants.some(
                        v => v.rom === selectedVariant?.rom && v.color === color && v.stock > 0
                      );
                      return (
                        <button
                          key={color}
                          disabled={!available}
                          className={`variant-btn ${selectedVariant?.color === color ? 'active' : ''}`}
                          onClick={() => handleColorSelect(color)}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="cart-actions">
              <button onClick={handleAddToCart} className="add-to-cart-btn" disabled={stock <= 0 || loadingAdd}>
                Thêm vào giỏ hàng
              </button>
              <button onClick={handleBuyNow} className="buy-now-btn" disabled={stock <= 0 || loadingAdd}>
                Mua ngay
              </button>
              <button onClick={() => navigate(`/compare?ids=${product.id}`)} className="compare-btn-detail">
                <FiPlus /> So sánh
              </button>
            </div>

            {}
            {!isAccessory && (
              <div className="product-specs">
                <h4>Thông số kỹ thuật</h4>
                <table>
                  <tbody>
                    <tr>
                      <td>Màn hình</td>
                      <td>{product.screen}</td>
                    </tr>
                    <tr>
                      <td>RAM</td>
                      <td>{selectedVariant?.ram} GB</td>
                    </tr>
                    <tr>
                      <td>Bộ nhớ</td>
                      <td>{formatRom(selectedVariant?.rom)}</td>
                    </tr>
                    <tr>
                      <td>Chip</td>
                      <td>{product.processor}</td>
                    </tr>
                    <tr>
                      <td>Camera</td>
                      <td>{product.camera}</td>
                    </tr>
                    <tr>
                      <td>Pin</td>
                      <td>{product.battery} mAh</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {similar.length > 0 && (
          <section className="similar-products">
            <h3>Sản phẩm tương tự</h3>
            <div className="similar-product-grid">
              {similar.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        <ReviewSection productId={product.id} />
      </main>
      <Footer />
    </>
  );
};

export default ProductDetail;