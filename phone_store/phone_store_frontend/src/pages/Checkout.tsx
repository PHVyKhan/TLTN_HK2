import { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import axiosClient from '../utils/axiosClient';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { FaUser, FaPhone, FaEnvelope, FaMapMarkerAlt, FaCreditCard, FaTruck, FaShoppingCart, FaCheckCircle, FaChevronDown, FaChevronUp, FaEdit, FaTag } from 'react-icons/fa';
import { FiGrid, FiSmartphone } from 'react-icons/fi';
import { HiTicket } from 'react-icons/hi2';
import '../styles/Checkout.css';
import { useNotification } from '../context/NotificationContext';
import type { Province, District, Ward } from '../types/shipping';
import type { Voucher } from '../types/voucher';
import type { AddressDTO } from '../types/address';
import { applyVoucher } from '../api/voucherApi';
import { useAuth } from '../context/AuthContext';

const parseDate = (dateStr: string | undefined): Date | null => {
  if (!dateStr) return null;
  const parts = dateStr.split(' ');
  if (parts.length === 2 && parts[0].includes('/')) {
    const [d, m, y] = parts[0].split('/');
    const [hr, min, sec] = parts[1].split(':');
    return new Date(Number(y), Number(m) - 1, Number(d), Number(hr), Number(min), Number(sec));
  }
  return new Date(dateStr);
};

const Checkout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { items, loadCart } = useCart();
  const selectedIds = useMemo(() => (location.state as any)?.selectedIds || [], [location.state]);
  const { showNotification, showConfirm } = useNotification();
  const { user } = useAuth();
  const [isFreeShip, setIsFreeShip] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressDTO | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressDetail, setAddressDetail] = useState('');
  const [note, setNote] = useState('');

  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [selectedProvince, setSelectedProvince] = useState<number | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<number | null>(null);
  const [selectedWard, setSelectedWard] = useState<string | null>(null);

  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [selectedVoucherId, setSelectedVoucherId] = useState<number | null>(null);
  const [selectedShipVoucherId, setSelectedShipVoucherId] = useState<number | null>(null);
  const [discount, setDiscount] = useState(0);

  const [shippingFee, setShippingFee] = useState(0);

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'VNPAY'>('COD');

  const [loading, setLoading] = useState(false);

  const [showShipVoucherList, setShowShipVoucherList] = useState(false);
  const [showDiscountVoucherList, setShowDiscountVoucherList] = useState(false);

  const [voucherCode, setVoucherCode] = useState('');

  const selectedItems = useMemo(() => {
    return items.filter(item => selectedIds.includes(item.variantId));
  }, [items, selectedIds]);

  const subtotal = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [selectedItems]);

  const totalWeight = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + 500 * item.quantity, 0);
  }, [selectedItems]);

  const finalShippingFee = isFreeShip ? 0 : shippingFee;

  const total = useMemo(() => subtotal + finalShippingFee - discount, [subtotal, finalShippingFee, discount]);

  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);

  useEffect(() => {

    const fetchAddresses = async () => {
      try {
        const res = await axiosClient.get('/addresses');
        setAddresses(res.data);
        if (res.data.length > 0) {
          const defaultAddr = res.data.find((a: AddressDTO) => a.isDefault) || res.data[0];
          setSelectedAddressId(defaultAddr.id);
          setIsAddingNew(false);
        } else {
          setIsAddingNew(true);
        }
      } catch (err) {
        console.error('Lỗi tải sổ địa chỉ', err);
        setIsAddingNew(true);
      }
    };
    fetchAddresses();

    if (user?.email) setEmail(user.email);
  }, [user?.email]);
  useEffect(() => {
    if (selectedAddressId && addresses.length > 0 && !isAddingNew) {
      const addr = addresses.find(a => a.id === selectedAddressId);
      if (addr) {
        setFullName(addr.receiverName);
        setPhone(addr.receiverPhone);
        setAddressDetail(addr.addressDetail);
        setSelectedProvince(Number(addr.provinceId));
        setSelectedDistrict(Number(addr.districtId));
        setSelectedWard(addr.wardCode);
      }
    } else if (isAddingNew && addresses.length > 0 && !editingAddress) {
      setFullName('');
      setPhone('');
      setAddressDetail('');
      setSelectedProvince(null);
      setSelectedDistrict(null);
      setSelectedWard(null);
    }
  }, [selectedAddressId, addresses, isAddingNew, editingAddress]);

  useEffect(() => {
    if (selectedIds.length === 0 && location.state === null) {
      showNotification('error', 'Vui lòng chọn sản phẩm để thanh toán');
      navigate('/cart');
    }
  }, [selectedIds, location.state, navigate, showNotification]);

  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const res = await axiosClient.get('/shipping/provinces');
        setProvinces(res.data);
      } catch (error) {
        console.error('Lỗi tải tỉnh', error);
      }
    };
    fetchProvinces();
  }, []);

  useEffect(() => {
    if (!selectedProvince) {
      setDistricts([]);
      setSelectedDistrict(null);
      return;
    }
    const fetchDistricts = async () => {
      try {
        const res = await axiosClient.get('/shipping/districts', {
          params: { provinceId: selectedProvince }
        });
        setDistricts(res.data);
      } catch (error) {
        console.error('Lỗi tải quận', error);
      }
    };
    fetchDistricts();
  }, [selectedProvince]);

  useEffect(() => {
    if (!selectedDistrict) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const fetchWards = async () => {
      try {
        const res = await axiosClient.get('/shipping/wards', {
          params: { districtId: selectedDistrict }
        });
        setWards(res.data);
      } catch (error) {
        console.error('Lỗi tải phường', error);
      }
    };
    fetchWards();
  }, [selectedDistrict]);

  useEffect(() => {
    if (selectedDistrict && selectedWard && totalWeight > 0) {
      const calculateFee = async () => {
        try {
          const res = await axiosClient.post('/shipping/fee', {
            districtId: selectedDistrict,
            wardCode: selectedWard,
            weight: totalWeight
          });
          setShippingFee(res.data.fee);
        } catch (error) {
          console.error('Lỗi tính phí ship', error);
          setShippingFee(0);
        }
      };
      calculateFee();
    } else {
      setShippingFee(0);
    }
  }, [selectedDistrict, selectedWard, totalWeight]);

  useEffect(() => {
    const fetchVouchers = async () => {
      try {
        const res = await axiosClient.get('/vouchers/my');
        setVouchers(res.data);
      } catch (error) {
        console.error('Lỗi tải voucher', error);
      }
    };
    fetchVouchers();
  }, []);

  useEffect(() => {
    const apply = async () => {
        let currentDiscount = 0;
        let currentIsFreeShip = false;

        if (selectedShipVoucherId) {
            try {
                const res = await applyVoucher(selectedShipVoucherId, null, subtotal, selectedItems);
                currentIsFreeShip = res.isFreeShip;
            } catch (error) {
                console.error("Lỗi áp dụng voucher ship", error);
                setSelectedShipVoucherId(null);
            }
        }

        if (selectedVoucherId) {
            try {
                const res = await applyVoucher(selectedVoucherId, null, subtotal, selectedItems);
                currentDiscount = res.discount;
            } catch (error: any) {
                console.error("Lỗi áp dụng voucher giảm giá", error.response?.data || error.message);
                setSelectedVoucherId(null);
            }
        }

        setDiscount(currentDiscount);
        setIsFreeShip(currentIsFreeShip);
    };
    apply();
  }, [selectedVoucherId, selectedShipVoucherId, subtotal, selectedItems]);

  const handleApplyVoucherCode = async () => {
    if (!voucherCode.trim()) {
      showNotification('error', 'Vui lòng nhập mã voucher');
      return;
    }
    try {
      const res = await applyVoucher(null, voucherCode.trim(), subtotal, selectedItems);
      if (res.isFreeShip) {
        setSelectedShipVoucherId(res.voucherId);
        setIsFreeShip(true);
      } else {
        setSelectedVoucherId(res.voucherId);
        setDiscount(res.discount);
      }
      setVoucherCode('');
      showNotification('success', 'Áp dụng mã voucher thành công');
    } catch (error: any) {
      showNotification('error', error.response?.data || 'Mã voucher không hợp lệ hoặc chưa đủ điều kiện');
    }
  };

  const handleDeleteAddress = (addressId: number) => {
    showConfirm({
      title: 'Xóa địa chỉ',
      message: 'Bạn có chắc muốn xóa địa chỉ này?',
      confirmText: 'Xóa',
      cancelText: 'Hủy',
      onConfirm: async () => {
        try {
          await axiosClient.delete(`/addresses/${addressId}`);
          showNotification('success', 'Xóa địa chỉ thành công');
          const res = await axiosClient.get('/addresses');
          setAddresses(res.data);
          if (selectedAddressId === addressId) {
            const defaultAddr = res.data.find((a: AddressDTO) => a.isDefault) || res.data[0];
            if (defaultAddr) {
              setSelectedAddressId(defaultAddr.id);
              setIsAddingNew(false);
            } else {
              setSelectedAddressId(null);
              setIsAddingNew(true);
            }
          }
        } catch (error: any) {
          showNotification('error', error.response?.data || 'Xóa thất bại');
        }
      }
    });
  };

  const handleEditAddress = (address: AddressDTO) => {
    setEditingAddress(address);
    setFullName(address.receiverName);
    setPhone(address.receiverPhone);
    setAddressDetail(address.addressDetail);
    setSelectedProvince(Number(address.provinceId));
    setSelectedDistrict(Number(address.districtId));
    setSelectedWard(address.wardCode);
    setEmail(user?.email || '');
    setIsAddingNew(true);
    setShowAddressModal(false);
  };

  const handleCancelAddAddress = () => {
    setIsAddingNew(false);
    setEditingAddress(null);
    setFullName('');
    setPhone('');
    setAddressDetail('');
    setSelectedProvince(null);
    setSelectedDistrict(null);
    setSelectedWard(null);

    if (!selectedAddressId && addresses.length > 0) {
      const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];
      setSelectedAddressId(defaultAddr.id);
    }
  };

  const handleUpdateAddress = async () => {
    if (!editingAddress) return;
    if (!fullName.trim() || !phone.trim() || !addressDetail.trim() || !selectedProvince || !selectedDistrict || !selectedWard) {
      showNotification('error', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }
    try {
      const updateData = {
        receiverName: fullName,
        receiverPhone: phone,
        provinceId: selectedProvince.toString(),
        districtId: selectedDistrict.toString(),
        wardCode: selectedWard,
        provinceName: provinces.find(p => p.ProvinceID === selectedProvince)?.ProvinceName || '',
        districtName: districts.find(d => d.DistrictID === selectedDistrict)?.DistrictName || '',
        wardName: wards.find(w => w.WardCode === selectedWard)?.WardName || '',
        addressDetail,
        isDefault: editingAddress.isDefault
      };
      await axiosClient.put(`/addresses/${editingAddress.id}`, updateData);
      showNotification('success', 'Cập nhật địa chỉ thành công');
      const res = await axiosClient.get('/addresses');
      setAddresses(res.data);
      setEditingAddress(null);
      setIsAddingNew(false);
      setSelectedAddressId(editingAddress.id);
    } catch (error: any) {
      showNotification('error', error.response?.data || 'Cập nhật thất bại');
    }
  };

  const handleSaveNewAddress = async () => {
    if (!fullName.trim() || !phone.trim() || !addressDetail.trim() || !selectedProvince || !selectedDistrict || !selectedWard) {
      showNotification('error', 'Vui lòng nhập đầy đủ thông tin');
      return;
    }
    try {
      const newAddressData = {
        receiverName: fullName,
        receiverPhone: phone,
        provinceId: selectedProvince.toString(),
        districtId: selectedDistrict.toString(),
        wardCode: selectedWard,
        provinceName: provinces.find(p => p.ProvinceID === selectedProvince)?.ProvinceName || '',
        districtName: districts.find(d => d.DistrictID === selectedDistrict)?.DistrictName || '',
        wardName: wards.find(w => w.WardCode === selectedWard)?.WardName || '',
        addressDetail,
        isDefault: addresses.length === 0
      };
      const res = await axiosClient.post('/addresses', newAddressData);
      showNotification('success', 'Thêm địa chỉ thành công');
      const updatedAddresses = await axiosClient.get('/addresses');
      setAddresses(updatedAddresses.data);
      setSelectedAddressId(res.data.id);
      setIsAddingNew(false);

      setFullName('');
      setPhone('');
      setAddressDetail('');
      setSelectedProvince(null);
      setSelectedDistrict(null);
      setSelectedWard(null);
    } catch (error: any) {
      showNotification('error', error.response?.data || 'Thêm địa chỉ thất bại');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      showNotification('error', 'Vui lòng nhập họ tên');
      return;
    }
    if (!phone.trim()) {
      showNotification('error', 'Vui lòng nhập số điện thoại');
      return;
    }
    if (!email.trim()) {
      showNotification('error', 'Vui lòng nhập email');
      return;
    }
    if (!addressDetail.trim()) {
      showNotification('error', 'Vui lòng nhập địa chỉ chi tiết (số nhà, tên đường)');
      return;
    }
    if (!selectedProvince || !selectedDistrict || !selectedWard) {
      showNotification('error', 'Vui lòng chọn đầy đủ tỉnh/thành, quận/huyện, phường/xã');
      return;
    }

    setLoading(true);

    try {
      if (isAddingNew) {
        if (editingAddress) {
          await handleUpdateAddress();
        } else {
          const reqBrandNew = {
            receiverName: fullName,
            receiverPhone: phone,
            provinceId: selectedProvince.toString(),
            districtId: selectedDistrict.toString(),
            wardCode: selectedWard,
            provinceName: provinces.find(p => p.ProvinceID === selectedProvince)?.ProvinceName || '',
            districtName: districts.find(d => d.DistrictID === selectedDistrict)?.DistrictName || '',
            wardName: wards.find(w => w.WardCode === selectedWard)?.WardName || '',
            addressDetail,
            isDefault: addresses.length === 0
          };
          await axiosClient.post('/addresses', reqBrandNew);
        }
      }

      const orderRequest = {
        fullName,
        phone,
        address: addressDetail,
        provinceId: selectedProvince.toString(),
        districtId: selectedDistrict.toString(),
        wardCode: selectedWard,
        subtotal,
        shippingFee: finalShippingFee,
        voucherId: selectedVoucherId,
        shippingVoucherId: selectedShipVoucherId,
        shippingDiscountAmount: isFreeShip ? shippingFee : 0,
        paymentMethod,
        totalWeight,
        items: selectedItems.map(item => ({
          productId: item.productId,
          variantId: item.variantId,
          name: item.name,
          ram: item.ram,
          rom: item.rom,
          color: item.color,
          price: item.price,
          quantity: item.quantity,
          image: item.image
        }))
      };

      const res = await axiosClient.post('/orders/create', orderRequest);

      await loadCart();

      if (paymentMethod === 'COD') {
        navigate(`/payment-result?status=success&orderCode=${res.data.orderCode}`);
      } else if (paymentMethod === 'VNPAY') {
        if (res.data.paymentUrl) {
          window.location.href = res.data.paymentUrl;
        } else {
          showNotification('error', 'Không thể tạo URL thanh toán');
        }
      }
    } catch (error: any) {
      showNotification('error', error.response?.data || 'Đặt hàng thất bại');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (value: number) => value.toLocaleString('vi-VN') + 'đ';

  return (
    <>
      <Header />
      <div className="checkout-page">
        <div className="checkout-container">
          <h1>Thanh toán</h1>
          <div className="checkout-content">
            {}
            <div className="checkout-form">
              <div className="form-section">
                <div className="co-flex-between">
                  <h2><FaTruck className="section-icon" /> Thông tin giao hàng</h2>
                  {!isAddingNew && addresses.length > 0 && (
                    <button type="button" onClick={() => setShowAddressModal(true)} className="btn-change-address">
                      Thay đổi
                    </button>
                  )}
                </div>

                {!isAddingNew && selectedAddressId ? (
                  <div className="selected-address-card">
                    {(() => {
                      const addr = addresses.find(a => a.id === selectedAddressId);
                      if (!addr) return null;
                      return (
                        <>
                          <div className="sac-header">
                            <strong>{addr.receiverName}</strong> | {addr.receiverPhone}
                            {addr.isDefault && <span className="badge-default-address">Mặc định</span>}
                          </div>
                          <div className="sac-body">
                            {addr.addressDetail}, {addr.wardName}, {addr.districtName}, {addr.provinceName}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <div>
                    {}
                    <div className="form-row">
                      <div className="form-group">
                        <label><FaUser className="input-icon" /> Họ tên người nhận *</label>
                        <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} required />
                      </div>
                      <div className="form-group">
                        <label><FaPhone className="input-icon" /> Số điện thoại *</label>
                        <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required />
                      </div>
                    </div>
                    <div className="form-group">
                      <label><FaEnvelope className="input-icon" /> Email *</label>
                      <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label><FaMapMarkerAlt className="input-icon" /> Địa chỉ chi tiết (số nhà, tên đường) *</label>
                      <input type="text" value={addressDetail} onChange={e => setAddressDetail(e.target.value)} placeholder="Ví dụ: 123 Nguyễn Văn A" required />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Tỉnh/Thành phố *</label>
                        <select value={selectedProvince || ''} onChange={e => { setSelectedProvince(Number(e.target.value)); setSelectedDistrict(null); setSelectedWard(null); }} required>
                          <option value="">Chọn tỉnh/thành</option>
                          {provinces.map(p => <option key={p.ProvinceID} value={p.ProvinceID}>{p.ProvinceName}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Quận/Huyện *</label>
                        <select value={selectedDistrict || ''} onChange={e => { setSelectedDistrict(Number(e.target.value)); setSelectedWard(null); }} disabled={!selectedProvince} required>
                          <option value="">Chọn quận/huyện</option>
                          {districts.map(d => <option key={d.DistrictID} value={d.DistrictID}>{d.DistrictName}</option>)}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Phường/Xã *</label>
                        <select value={selectedWard || ''} onChange={e => setSelectedWard(e.target.value)} disabled={!selectedDistrict} required>
                          <option value="">Chọn phường/xã</option>
                          {wards.map(w => <option key={w.WardCode} value={w.WardCode}>{w.WardName}</option>)}
                        </select>
                      </div>
                    </div>

                    {isAddingNew && addresses.length > 0 && (
                      <div className="co-actions-container">
                        {editingAddress ? (
                          <>
                            <button type="button" onClick={handleCancelAddAddress} className="btn-cancel-add">Hủy</button>
                            <button type="button" onClick={handleUpdateAddress} className="btn-update-address">Cập nhật địa chỉ</button>
                          </>
                        ) : (
                          <>
                            <button type="button" onClick={handleCancelAddAddress} className="btn-cancel-add">Hủy thêm mới</button>
                            <button type="button" onClick={handleSaveNewAddress} className="btn-update-address">Lưu địa chỉ</button>
                          </>
                        )}
                      </div>
                    )}
                    {isAddingNew && addresses.length === 0 && (
                      <div className="co-text-right-mt10">
                        <button type="button" onClick={handleSaveNewAddress} className="btn-update-address">Lưu địa chỉ</button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="form-section">
                <h2><FaEdit className="section-icon" /> Ghi chú đơn hàng</h2>
                <div className="form-group">
                  <textarea
                    rows={2}
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Lưu ý cho đơn hàng (ví dụ: giao giờ hành chính, gọi trước khi giao...)"
                    className="order-note-textarea"
                  />
                </div>
              </div>

              <div className="form-section">
                <h2><FaCreditCard className="section-icon" /> Phương thức thanh toán</h2>
                <div className="payment-methods">
                  <label className="payment-option">
                    <input type="radio" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
                    <span><FaTruck className="payment-icon" /> Thanh toán khi nhận hàng (COD)</span>
                  </label>
                  <label className="payment-option">
                    <input type="radio" value="VNPAY" checked={paymentMethod === 'VNPAY'} onChange={() => setPaymentMethod('VNPAY')} />
                    <span><FaCreditCard className="payment-icon" /> Thanh toán qua VNPAY</span>
                  </label>
                </div>
              </div>

              <div className="form-section">
                <h2><HiTicket className="section-icon" /> Voucher</h2>
                <div className="voucher-section-modern">
                  {}
                  <div className="direct-voucher-input co-voucher-input-group">
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={e => setVoucherCode(e.target.value)}
                      placeholder="Nhập mã ưu đãi..."
                      className="form-control co-voucher-input"
                    />
                    <button
                      type="button"
                      onClick={handleApplyVoucherCode}
                      className="co-voucher-btn"
                    >
                      Áp dụng
                    </button>
                  </div>
                  {}
                  <div className="voucher-group">
                    <div
                      className="voucher-group-header"
                      onClick={() => setShowShipVoucherList(!showShipVoucherList)}
                    >
                      <div className="voucher-group-title ship"><FaTruck /> Voucher phí ship</div>
                      {showShipVoucherList ? <FaChevronUp /> : <FaChevronDown />}
                    </div>

                    {showShipVoucherList && (
                      <div className="checkout-voucher-list">
                        {vouchers.filter(v => v.voucherType === 'FREE_SHIP').length === 0 ? (
                          <p className="no-voucher-text">Không có voucher phí ship khả dụng.</p>
                        ) : (
                          vouchers.filter(v => v.voucherType === 'FREE_SHIP').map(v => {
                            const isActive = selectedShipVoucherId === v.id;

                            let ineligibleMsg = '';
                            const now = new Date();
                            const parsedStart = parseDate(v.startDate);
                            const parsedEnd = parseDate(v.endDate);

                            if (!v.status) ineligibleMsg = 'Voucher đã bị khóa';
                            else if (parsedStart && parsedStart > now) ineligibleMsg = 'Voucher chưa bắt đầu';
                            else if (parsedEnd && parsedEnd < now) ineligibleMsg = 'Voucher đã hết hạn';
                            else if (v.quantity !== undefined && v.used !== undefined && v.used >= v.quantity) ineligibleMsg = 'Voucher đã hết lượt sử dụng';
                            else if (subtotal < v.minOrder) ineligibleMsg = `Chưa đủ giá trị đơn tối thiểu (${formatPrice(v.minOrder)})`;

                            const isEligible = !ineligibleMsg;

                            return (
                              <div
                                key={v.id}
                                className={`checkout-voucher-card type-ship-modern ${isActive ? 'active' : ''} ${!isEligible ? 'ineligible' : ''}`}
                                onClick={() => isEligible && setSelectedShipVoucherId(isActive ? null : v.id)}
                              >
                                <div className="cv-icon"><FaTruck /></div>
                                <div className="cv-details">
                                  <div className="cv-code">{v.code}</div>
                                  <div className="cv-desc">Miễn phí vận chuyển</div>
                                  <div className="cv-condition">Đơn từ {formatPrice(v.minOrder)}</div>
                                  {!isEligible && <div className="cv-ineligible-msg">{ineligibleMsg}</div>}
                                </div>
                                {isActive && <div className="cv-check"><FaCheckCircle /></div>}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  {}
                  <div className="voucher-group">
                    <div
                      className="voucher-group-header"
                      onClick={() => setShowDiscountVoucherList(!showDiscountVoucherList)}
                    >
                      <div className="voucher-group-title discount"><HiTicket /> Voucher giảm giá</div>
                      {showDiscountVoucherList ? <FaChevronUp /> : <FaChevronDown />}
                    </div>

                    {showDiscountVoucherList && (
                      <div className="checkout-voucher-list">
                        {vouchers.filter(v => v.voucherType !== 'FREE_SHIP').length === 0 ? (
                          <p className="no-voucher-text">Không có voucher giảm giá khả dụng.</p>
                        ) : (
                          vouchers.filter(v => v.voucherType !== 'FREE_SHIP').map(v => {
                            const isActive = selectedVoucherId === v.id;

                            let ineligibleMsg = '';
                            const now = new Date();
                            const parsedStart = parseDate(v.startDate);
                            const parsedEnd = parseDate(v.endDate);

                            if (!v.status) ineligibleMsg = 'Voucher đã bị khóa';
                            else if (parsedStart && parsedStart > now) ineligibleMsg = 'Voucher chưa bắt đầu';
                            else if (parsedEnd && parsedEnd < now) ineligibleMsg = 'Voucher đã hết hạn';
                            else if (v.quantity !== undefined && v.used !== undefined && v.used >= v.quantity) ineligibleMsg = 'Voucher đã hết lượt sử dụng';
                            else if (subtotal < v.minOrder) ineligibleMsg = `Chưa đủ giá trị đơn tối thiểu (${formatPrice(v.minOrder)})`;
                            else {

                              if (v.voucherType === 'BRAND') {
                                if (!selectedItems.some(item => item.brandId === v.targetId)) ineligibleMsg = 'Không áp dụng cho thương hiệu này';
                              } else if (v.voucherType === 'CATEGORY') {
                                if (!selectedItems.some(item => item.categoryId === v.targetId)) ineligibleMsg = 'Không áp dụng cho danh mục này';
                              } else if (v.voucherType === 'PRODUCT') {
                                if (!selectedItems.some(item => item.productId === v.targetId)) ineligibleMsg = 'Không áp dụng cho sản phẩm này';
                              }
                            }

                            const isEligible = !ineligibleMsg;

                            let typeClass = 'type-general-modern';
                            if (["BRAND", "CATEGORY", "PRODUCT"].includes(v.voucherType)) typeClass = 'type-product-modern';
                            return (
                              <div
                                key={v.id}
                                className={`checkout-voucher-card ${typeClass} ${isActive ? 'active' : ''} ${!isEligible ? 'ineligible' : ''}`}
                                onClick={() => isEligible && setSelectedVoucherId(isActive ? null : v.id)}
                              >
                                <div className="cv-icon">
                                  {v.voucherType === 'BRAND' ? <FaTag /> :
                                   v.voucherType === 'CATEGORY' ? <FiGrid /> :
                                   v.voucherType === 'PRODUCT' ? <FiSmartphone /> :
                                   <HiTicket />}
                                </div>
                                <div className="cv-details">
                                  <div className="cv-code">{v.code}</div>
                                  <div className="cv-desc">Giảm {v.discountType === 'PERCENT' ? `${v.discount}%` : formatPrice(v.discount)}</div>
                                  <div className="cv-condition">Đơn từ {formatPrice(v.minOrder)}</div>
                                  {!isEligible && (
                                    <div className="cv-ineligible-msg">{ineligibleMsg}</div>
                                  )}
                                </div>
                                {isActive && <div className="cv-check"><FaCheckCircle /></div>}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  {(discount > 0 || isFreeShip) && (
                    <div className="discount-applied-msg modern">
                      <FaCheckCircle /> Đã áp dụng mã ưu đãi thành công!
                    </div>
                  )}
                </div>
              </div>

            </div>

            {}
            <div className="order-summary">
              <h2><FaShoppingCart className="section-icon" /> Đơn hàng của bạn</h2>
              <div className="summary-items">
                {selectedItems.map(item => (
                  <div key={item.variantId} className="summary-item">
                    <img src={item.image} alt={item.name} />
                    <div className="item-info">
                      <div className="item-name">{item.name}</div>
                      <div className="item-specs">{item.ram}GB / {item.rom >= 1024 ? `${item.rom / 1024}TB` : `${item.rom}GB`} / {item.color}</div>
                      <div className="item-price">
                        {formatPrice(item.price)} x {item.quantity}
                        {item.discountPercent && item.discountPercent > 0 && (
                          <span className={`discount-badge-${item.discountSource === 'personal' ? 'personal' : 'common'}`}>
                            {item.discountSource === 'personal' ? 'Giảm' : 'Giảm'} {item.discountPercent}%
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="item-total">{formatPrice(item.price * item.quantity)}</div>
                  </div>
                ))}
              </div>
              <div className="summary-totals">
                <div className="summary-row"><span>Tạm tính:</span><span>{formatPrice(subtotal)}</span></div>
                <div className="summary-row"><span>Phí vận chuyển:</span><span>{formatPrice(finalShippingFee)}</span></div>
                {isFreeShip && <div className="summary-row free-ship co-success-text"><span>Đã áp dụng miễn phí vận chuyển</span><span></span></div>}
                {discount > 0 && <div className="summary-row discount"><span>Giảm giá voucher:</span><span>- {formatPrice(discount)}</span></div>}
                <div className="summary-row total"><span>Tổng cộng:</span><span>&nbsp;{formatPrice(total)}</span></div>
              </div>
              <button type="submit" className="place-order-btn" onClick={handleSubmit} disabled={loading}>
                <FaCheckCircle className="btn-icon" /> {loading ? 'Đang xử lý...' : 'Đặt hàng'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {}
      {showAddressModal && (
        <div className="address-modal-overlay" onClick={() => setShowAddressModal(false)}>
          <div className="address-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Chọn địa chỉ giao hàng</h3>
            <div className="address-list">
              {addresses.map(a => (
                <div key={a.id} className={`address-item ${a.id === selectedAddressId ? 'selected' : ''}`}>
                  <div onClick={() => { setSelectedAddressId(a.id); setShowAddressModal(false); setIsAddingNew(false); setEditingAddress(null); }}>
                    <div className="sac-header">
                      <strong>{a.receiverName}</strong> | {a.receiverPhone}
                      {a.isDefault && <span className="badge-default-address">Mặc định</span>}
                    </div>
                    <div className="sac-body">{a.addressDetail}, {a.wardName}, {a.districtName}, {a.provinceName}</div>
                  </div>
                  <div className="address-actions">
                    <button className="edit-address-btn" onClick={(e) => { e.stopPropagation(); handleEditAddress(a); }}>Sửa</button>
                    <button className="delete-address-btn" onClick={(e) => { e.stopPropagation(); handleDeleteAddress(a.id); }}>Xóa</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button type="button" className="add-new-address-btn" onClick={() => { setIsAddingNew(true); setEditingAddress(null); setShowAddressModal(false); }}>
                + Thêm địa chỉ mới
              </button>
              <button type="button" className="close-modal-btn" onClick={() => setShowAddressModal(false)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
};

export default Checkout;