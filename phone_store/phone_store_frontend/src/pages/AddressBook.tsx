import { useEffect, useState } from 'react';
import { FiMapPin, FiPlus, FiEdit2, FiTrash2, FiStar, FiCheck, FiX } from 'react-icons/fi';
import Header from '../components/Header';
import Footer from '../components/Footer';
import axiosClient from '../utils/axiosClient';
import { useNotification } from '../context/NotificationContext';
import type { AddressDTO } from '../types/address';
import type { Province, District, Ward } from '../types/shipping';
import '../styles/AddressBook.css';

const emptyForm = {
    receiverName: '',
    receiverPhone: '',
    addressDetail: '',
    provinceId: '',
    districtId: '',
    wardCode: '',
    provinceName: '',
    districtName: '',
    wardName: '',
    isDefault: false,
};

type AddressForm = typeof emptyForm;

const AddressBook = () => {
    const [addresses, setAddresses] = useState<AddressDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<AddressForm>(emptyForm);
    const [saving, setSaving] = useState(false);

    const [provinces, setProvinces] = useState<Province[]>([]);
    const [districts, setDistricts] = useState<District[]>([]);
    const [wards, setWards] = useState<Ward[]>([]);

    const { showNotification, showConfirm } = useNotification();

    const fetchAddresses = async () => {
        try {
            const res = await axiosClient.get('/addresses');
            setAddresses(res.data);
        } catch {
            showNotification('error', 'Không thể tải danh sách địa chỉ');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAddresses();
        axiosClient.get('/shipping/provinces').then(res => setProvinces(res.data)).catch(() => {});
    }, []);

    useEffect(() => {
        if (!form.provinceId) { setDistricts([]); setWards([]); return; }
        axiosClient.get('/shipping/districts', { params: { provinceId: form.provinceId } })
            .then(res => setDistricts(res.data))
            .catch(() => {});
        setWards([]);
    }, [form.provinceId]);

    useEffect(() => {
        if (!form.districtId) { setWards([]); return; }
        axiosClient.get('/shipping/wards', { params: { districtId: form.districtId } })
            .then(res => setWards(res.data))
            .catch(() => {});
    }, [form.districtId]);

    const openAddModal = () => {
        setEditingId(null);
        setForm(emptyForm);
        setDistricts([]);
        setWards([]);
        setShowModal(true);
    };

    const openEditModal = (addr: AddressDTO) => {
        setEditingId(addr.id);
        setForm({
            receiverName: addr.receiverName,
            receiverPhone: addr.receiverPhone,
            addressDetail: addr.addressDetail,
            provinceId: addr.provinceId,
            districtId: addr.districtId,
            wardCode: addr.wardCode,
            provinceName: addr.provinceName,
            districtName: addr.districtName,
            wardName: addr.wardName,
            isDefault: addr.isDefault,
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
        setForm(emptyForm);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const provinceId = e.target.value;
        const provinceName = provinces.find(p => String(p.ProvinceID) === provinceId)?.ProvinceName || '';
        setForm(prev => ({ ...prev, provinceId, provinceName, districtId: '', districtName: '', wardCode: '', wardName: '' }));
    };

    const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const districtId = e.target.value;
        const districtName = districts.find(d => String(d.DistrictID) === districtId)?.DistrictName || '';
        setForm(prev => ({ ...prev, districtId, districtName, wardCode: '', wardName: '' }));
    };

    const handleWardChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const wardCode = e.target.value;
        const wardName = wards.find(w => w.WardCode === wardCode)?.WardName || '';
        setForm(prev => ({ ...prev, wardCode, wardName }));
    };

    const handleSave = async () => {
        if (!form.receiverName.trim() || !form.receiverPhone.trim() || !form.addressDetail.trim()
            || !form.provinceId || !form.districtId || !form.wardCode) {
            showNotification('error', 'Vui lòng điền đầy đủ thông tin');
            return;
        }
        setSaving(true);
        try {
            if (editingId) {
                await axiosClient.put(`/addresses/${editingId}`, form);
                showNotification('success', 'Cập nhật địa chỉ thành công');
            } else {
                await axiosClient.post('/addresses', { ...form, isDefault: addresses.length === 0 });
                showNotification('success', 'Thêm địa chỉ thành công');
            }
            closeModal();
            fetchAddresses();
        } catch (err: any) {
            showNotification('error', err.response?.data || 'Lưu địa chỉ thất bại');
        } finally {
            setSaving(false);
        }
    };

    const handleSetDefault = async (id: number) => {
        try {
            await axiosClient.put(`/addresses/${id}/default`);
            showNotification('success', 'Đã cập nhật địa chỉ mặc định');
            fetchAddresses();
        } catch (err: any) {
            showNotification('error', err.response?.data || 'Thất bại');
        }
    };

    const handleDelete = (id: number) => {
        showConfirm({
            title: 'Xóa địa chỉ',
            message: 'Bạn có chắc muốn xóa địa chỉ này không?',
            confirmText: 'Xóa',
            cancelText: 'Hủy',
            onConfirm: async () => {
                try {
                    await axiosClient.delete(`/addresses/${id}`);
                    showNotification('success', 'Đã xóa địa chỉ');
                    fetchAddresses();
                } catch (err: any) {
                    showNotification('error', err.response?.data || 'Xóa thất bại');
                }
            }
        });
    };

    return (
        <>
            <Header />
            <div className="ab-page">
                <div className="ab-container">
                    
                    <div className="ab-header">
                        <div className="ab-title-wrap">
                            <FiMapPin className="ab-title-icon" />
                            <div>
                                <h1 className="ab-title">Sổ Địa Chỉ Giao Hàng</h1>
                                <p className="ab-subtitle">Quản lý các địa chỉ nhận hàng của bạn</p>
                            </div>
                        </div>
                        <button className="ab-btn-add" onClick={openAddModal}>
                            <FiPlus /> Thêm địa chỉ mới
                        </button>
                    </div>

                    
                    {loading ? (
                        <div className="ab-loading">Đang tải danh sách địa chỉ...</div>
                    ) : addresses.length === 0 ? (
                        <div className="ab-empty">
                            <FiMapPin className="ab-empty-icon" />
                            <p>Bạn chưa có địa chỉ giao hàng nào.</p>
                            <button className="ab-btn-add" onClick={openAddModal}>
                                <FiPlus /> Thêm địa chỉ đầu tiên
                            </button>
                        </div>
                    ) : (
                        <div className="ab-list">
                            {addresses.map(addr => (
                                <div key={addr.id} className={`ab-card ${addr.isDefault ? 'ab-card--default' : ''}`}>
                                    
                                    {addr.isDefault && <div className="ab-default-bar" />}

                                    <div className="ab-card-body">
                                        <div className="ab-card-name">
                                            <strong>{addr.receiverName}</strong>
                                            <span className="ab-sep">|</span>
                                            <span>{addr.receiverPhone}</span>
                                            {addr.isDefault && (
                                                <span className="ab-badge-default">
                                                    <FiCheck /> Mặc định
                                                </span>
                                            )}
                                        </div>
                                        <div className="ab-card-address">
                                            <FiMapPin className="ab-pin-icon" />
                                            {addr.addressDetail}, {addr.wardName}, {addr.districtName}, {addr.provinceName}
                                        </div>
                                    </div>
                                    <div className="ab-card-actions">
                                        {!addr.isDefault && (
                                            <button
                                                className="ab-btn-default"
                                                onClick={() => handleSetDefault(addr.id)}
                                                title="Đặt làm mặc định"
                                            >
                                                <FiStar /> Đặt mặc định
                                            </button>
                                        )}
                                        <button className="ab-btn-edit" onClick={() => openEditModal(addr)} title="Chỉnh sửa">
                                            <FiEdit2 /> Sửa
                                        </button>
                                        <button
                                            className="ab-btn-delete"
                                            onClick={() => handleDelete(addr.id)}
                                            title="Xóa"
                                            disabled={addr.isDefault && addresses.length > 1}
                                        >
                                            <FiTrash2 /> Xóa
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="ab-note">
                        <strong>Lưu ý:</strong> Địa chỉ mặc định sẽ được tự động chọn khi bạn tiến hành đặt hàng.
                    </div>
                </div>
            </div>

            
            {showModal && (
                <div className="ab-modal-overlay" onClick={closeModal}>
                    <div className="ab-modal" onClick={e => e.stopPropagation()}>
                        <div className="ab-modal-header">
                            <h2>{editingId ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ mới'}</h2>
                            <button className="ab-modal-close" onClick={closeModal}><FiX /></button>
                        </div>
                        <div className="ab-modal-body">
                            <div className="ab-form-row">
                                <div className="ab-form-group">
                                    <label>Tên người nhận *</label>
                                    <input
                                        type="text"
                                        name="receiverName"
                                        value={form.receiverName}
                                        onChange={handleChange}
                                        placeholder="Nguyễn Văn A"
                                    />
                                </div>
                                <div className="ab-form-group">
                                    <label>Số điện thoại *</label>
                                    <input
                                        type="tel"
                                        name="receiverPhone"
                                        value={form.receiverPhone}
                                        onChange={handleChange}
                                        placeholder="0901234567"
                                    />
                                </div>
                            </div>
                            <div className="ab-form-group">
                                <label>Địa chỉ chi tiết (số nhà, tên đường) *</label>
                                <input
                                    type="text"
                                    name="addressDetail"
                                    value={form.addressDetail}
                                    onChange={handleChange}
                                    placeholder="Ví dụ: 123 Nguyễn Trãi"
                                />
                            </div>
                            <div className="ab-form-row">
                                <div className="ab-form-group">
                                    <label>Tỉnh/Thành phố *</label>
                                    <select value={form.provinceId} onChange={handleProvinceChange}>
                                        <option value="">Chọn tỉnh/thành</option>
                                        {provinces.map(p => (
                                            <option key={p.ProvinceID} value={p.ProvinceID}>{p.ProvinceName}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="ab-form-group">
                                    <label>Quận/Huyện *</label>
                                    <select value={form.districtId} onChange={handleDistrictChange} disabled={!form.provinceId}>
                                        <option value="">Chọn quận/huyện</option>
                                        {districts.map(d => (
                                            <option key={d.DistrictID} value={d.DistrictID}>{d.DistrictName}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="ab-form-group">
                                    <label>Phường/Xã *</label>
                                    <select value={form.wardCode} onChange={handleWardChange} disabled={!form.districtId}>
                                        <option value="">Chọn phường/xã</option>
                                        {wards.map(w => (
                                            <option key={w.WardCode} value={w.WardCode}>{w.WardName}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="ab-modal-footer">
                            <button className="ab-btn-cancel" onClick={closeModal}>Hủy</button>
                            <button className="ab-btn-save" onClick={handleSave} disabled={saving}>
                                {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Lưu địa chỉ'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </>
    );
};

export default AddressBook;
