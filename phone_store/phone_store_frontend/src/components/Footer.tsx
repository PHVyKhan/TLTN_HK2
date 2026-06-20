import '../styles/Footer.css';
import { FiMapPin, FiPhone, FiMail, FiClock } from 'react-icons/fi';
import { FaFacebookF, FaInstagram, FaYoutube } from 'react-icons/fa';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">

        {}
        <div className="footer-section">
          <h3>PhoneStore</h3>
          <p>
            Điện thoại chính hãng, giá tốt nhất tại Việt Nam.
            Cam kết chất lượng và dịch vụ hàng đầu.
          </p>

          <div className="social-links">
            <a href="#"><FaFacebookF /></a>
            <a href="#"><FaInstagram /></a>
            <a href="#"><FaYoutube /></a>
          </div>
        </div>

        {}
        <div className="footer-section">
          <h4>Liên hệ</h4>
          <ul className="contact-info">
            <li><FiMapPin /> 123 Lê Lợi, Quận 1</li>
            <li><FiPhone /> 1900 1234</li>
            <li><FiMail /> support@phonestore.com</li>
            <li><FiClock /> 8:00 - 22:00</li>
          </ul>
        </div>

        {}
        <div className="footer-section">
          <h4>Thông tin</h4>
          <ul className="footer-links">
            <li><a href="/about">Về chúng tôi</a></li>
            <li><a href="/products">Sản phẩm</a></li>
            <li><a href="/policy">Bảo hành</a></li>
            <li><a href="/shipping">Vận chuyển</a></li>
          </ul>
        </div>

        {}
        <div className="footer-section">
          <h4>Vị trí cửa hàng</h4>
          <div className="map-container">
            <iframe
              src="https://www.google.com/maps?q=10.7769,106.7009&z=15&output=embed"
              loading="lazy"
              title="map"
            />
          </div>
        </div>

      </div>

      {}
      <div className="footer-bottom">
         2025 PhoneStore. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;