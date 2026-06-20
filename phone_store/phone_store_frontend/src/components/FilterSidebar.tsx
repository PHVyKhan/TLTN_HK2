import { useEffect, useMemo, useState } from 'react';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
import '../styles/FilterSidebar.css';
import type { FilterValue } from '../types/filter';
import type { Brand} from '../types/brand';
import type { Category } from '../types/category';

interface Props {
  brands: Brand[];
  categories: Category[];
  filters: FilterValue;
  onFilter: (params: Record<string, any>) => void;
}

const pricePresets = [
  { label: '0 - 4 triệu', min: 0, max: 4000000 },
  { label: '4 - 6 triệu', min: 4000000, max: 6000000 },
  { label: '6 - 8 triệu', min: 6000000, max: 8000000 },
  { label: '8 - 10 triệu', min: 8000000, max: 10000000 },
  { label: '10 - 12 triệu', min: 10000000, max: 12000000 },
  { label: '12 - 15 triệu', min: 12000000, max: 15000000 },
  { label: '15 - 20 triệu', min: 15000000, max: 20000000 },
  { label: 'Trên 20 triệu', min: 20000000, max: undefined }
];

const ramOptions = [4, 6, 8, 12, 16, 24];
const romOptions = [64, 128, 256, 512, 1024];
const chipOptions = ['Snapdragon', 'Apple A', 'MediaTek', 'Exynos', 'Tensor', 'Kirin'];
const pinOptions = [
  { label: 'Dưới 3000mAh', min: undefined, max: 2999 },
  { label: '3000 - 4000mAh', min: 3000, max: 4000 },
  { label: '4001 - 5000mAh', min: 4001, max: 5000 },
  { label: 'Trên 5000mAh', min: 5001, max: undefined }
];

const FilterSidebar = ({ brands, categories, filters, onFilter }: Props) => {
  const [showCategories, setShowCategories] = useState(true);
  const [showBrands, setShowBrands] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showSpecs, setShowSpecs] = useState(true);

  const [priceRange, setPriceRange] = useState({
    min: filters.minPrice?.toString() || '',
    max: filters.maxPrice?.toString() || ''
  });

  useEffect(() => {
    setPriceRange({
      min: filters.minPrice?.toString() || '',
      max: filters.maxPrice?.toString() || ''
    });
  }, [filters.minPrice, filters.maxPrice]);

  const activePricePreset = useMemo(() => {
    return pricePresets.find(
      (item) => item.min === filters.minPrice && item.max === filters.maxPrice
    );
  }, [filters.minPrice, filters.maxPrice]);

  const activePinLabel = useMemo(() => {
    const found = pinOptions.find(
      (item) => item.min === filters.pinMin && item.max === filters.pinMax
    );
    return found?.label || '';
  }, [filters.pinMin, filters.pinMax]);

  const handleSelectCategory = (categoryId?: number) => {
    onFilter({
      category: categoryId,
      page: 0
    });
  };

  const handleSelectBrand = (brandId?: number) => {
    onFilter({
      brand: brandId,
      page: 0
    });
  };

  const handlePricePreset = (min?: number, max?: number) => {
    onFilter({
      minPrice: min,
      maxPrice: max,
      page: 0
    });
  };

  const handlePriceSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    onFilter({
      minPrice: priceRange.min ? Number(priceRange.min) : undefined,
      maxPrice: priceRange.max ? Number(priceRange.max) : undefined,
      page: 0
    });
  };

  const handleSpecChange = (key: string, value: any) => {
    onFilter({
      [key]: filters[key as keyof FilterValue] === value ? undefined : value,
      page: 0
    });
  };

  const handlePinChange = (min?: number, max?: number) => {
    const isSame = filters.pinMin === min && filters.pinMax === max;

    onFilter({
      pinMin: isSame ? undefined : min,
      pinMax: isSame ? undefined : max,
      page: 0
    });
  };

  const handleClearAll = () => {
    setPriceRange({ min: '', max: '' });

    onFilter({
      category: undefined,
      brand: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      ram: undefined,
      rom: undefined,
      chip: undefined,
      pinMin: undefined,
      pinMax: undefined,
      page: 0
    });
  };

  return (
    <div className="fs-sidebar">
      <div className="fs-header-main">
        <h2>Bộ lọc sản phẩm</h2>
        <button type="button" className="fs-clear-btn" onClick={handleClearAll}>
          Xóa bộ lọc
        </button>
      </div>

      <div className="fs-section">
        <div className="fs-section-header" onClick={() => setShowCategories(!showCategories)}>
          <h3>Danh mục</h3>
          <FiChevronDown className={`fs-dropdown-icon ${showCategories ? 'open' : ''}`} />
        </div>

        {showCategories && (
          <div className="fs-scroll-box">
            <button
              type="button"
              className={`fs-list-btn ${filters.category == null ? 'active' : ''}`}
              onClick={() => handleSelectCategory(undefined)}
            >
              Tất cả sản phẩm
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`fs-list-btn ${filters.category === cat.id ? 'active' : ''}`}
                onClick={() => handleSelectCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="fs-section">
        <div className="fs-section-header" onClick={() => setShowBrands(!showBrands)}>
          <h3>Thương hiệu</h3>
          <FiChevronDown className={`fs-dropdown-icon ${showBrands ? 'open' : ''}`} />
        </div>

        {showBrands && (
          <div className="fs-scroll-box">
            <button
              type="button"
              className={`fs-brand-item ${filters.brand == null ? 'active' : ''}`}
              onClick={() => handleSelectBrand(undefined)}
            >
              <div className="fs-brand-info">
                <span className="fs-brand-name">Tất cả thương hiệu</span>
              </div>
              {filters.brand == null && <FiCheck className="fs-check-icon" />}
            </button>

            {brands.map((brand) => (
              <button
                key={brand.id}
                type="button"
                className={`fs-brand-item ${filters.brand === brand.id ? 'active' : ''}`}
                onClick={() => handleSelectBrand(brand.id)}
              >
                <div className="fs-brand-info">
                  <div className="fs-logo-box">
                    <img src={brand.logo} alt={brand.name} className="fs-brand-logo" />
                  </div>
                  <span className="fs-brand-name">{brand.name}</span>
                </div>
                {filters.brand === brand.id && <FiCheck className="fs-check-icon" />}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="fs-section">
        <div className="fs-section-header" onClick={() => setShowPrice(!showPrice)}>
          <h3>Khoảng giá</h3>
          <FiChevronDown className={`fs-dropdown-icon ${showPrice ? 'open' : ''}`} />
        </div>

        {showPrice && (
          <>
            <div className="fs-price-grid">
              <button
                type="button"
                className={`fs-price-btn ${(!filters.minPrice && !filters.maxPrice) ? 'active' : ''}`}
                onClick={() => handlePricePreset(undefined, undefined)}
              >
                Tất cả mức giá
              </button>
              {pricePresets.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`fs-price-btn ${activePricePreset?.label === item.label ? 'active' : ''}`}
                  onClick={() => handlePricePreset(item.min, item.max)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="fs-divider">
              <span>Hoặc nhập khoảng giá</span>
            </div>

            <form className="fs-price-form" onSubmit={handlePriceSubmit}>
              <div className="fs-price-inputs">
                <input
                  type="number"
                  placeholder="Giá nhỏ nhất"
                  value={priceRange.min}
                  onChange={(e) =>
                    setPriceRange((prev) => ({ ...prev, min: e.target.value }))
                  }
                />
                <span>-</span>
                <input
                  type="number"
                  placeholder="Giá lớn nhất"
                  value={priceRange.max}
                  onChange={(e) =>
                    setPriceRange((prev) => ({ ...prev, max: e.target.value }))
                  }
                />
              </div>

              <button type="submit" className="fs-apply-btn">
                Áp dụng
              </button>
            </form>
          </>
        )}
      </div>

      <div className="fs-section">
        <div className="fs-section-header" onClick={() => setShowSpecs(!showSpecs)}>
          <h3>Thông số kỹ thuật</h3>
          <FiChevronDown className={`fs-dropdown-icon ${showSpecs ? 'open' : ''}`} />
        </div>

        {showSpecs && (
          <div className="fs-specs-wrap">
            <div className="fs-spec-group">
              <h4>RAM</h4>
              <div className="fs-chip-wrap">
                <button
                  type="button"
                  className={`fs-chip ${filters.ram == null ? 'active' : ''}`}
                  onClick={() => handleSpecChange('ram', undefined)}
                >
                  Tất cả
                </button>
                {ramOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`fs-chip ${filters.ram === item ? 'active' : ''}`}
                    onClick={() => handleSpecChange('ram', item)}
                  >
                    {item}GB
                  </button>
                ))}
              </div>
            </div>

            <div className="fs-spec-group">
              <h4>Bộ nhớ trong</h4>
              <div className="fs-chip-wrap">
                <button
                  type="button"
                  className={`fs-chip ${filters.rom == null ? 'active' : ''}`}
                  onClick={() => handleSpecChange('rom', undefined)}
                >
                  Tất cả
                </button>
                {romOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`fs-chip ${filters.rom === item ? 'active' : ''}`}
                    onClick={() => handleSpecChange('rom', item)}
                  >
                    {item === 1024 ? '1TB' : `${item}GB`}
                  </button>
                ))}
              </div>
            </div>

            <div className="fs-spec-group">
              <h4>Chip</h4>
              <div className="fs-chip-wrap">
                <button
                  type="button"
                  className={`fs-chip ${filters.chip == null ? 'active' : ''}`}
                  onClick={() => handleSpecChange('chip', undefined)}
                >
                  Tất cả
                </button>
                {chipOptions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`fs-chip ${filters.chip === item ? 'active' : ''}`}
                    onClick={() => handleSpecChange('chip', item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="fs-spec-group">
              <h4>Pin</h4>
              <div className="fs-chip-wrap">
                <button
                  type="button"
                  className={`fs-chip ${(!filters.pinMin && !filters.pinMax) ? 'active' : ''}`}
                  onClick={() => handlePinChange(undefined, undefined)}
                >
                  Tất cả
                </button>
                {pinOptions.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className={`fs-chip ${activePinLabel === item.label ? 'active' : ''}`}
                    onClick={() => handlePinChange(item.min, item.max)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FilterSidebar;