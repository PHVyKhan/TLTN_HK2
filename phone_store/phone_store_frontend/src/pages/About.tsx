import '../styles/About.css';
﻿import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import {
  FiSmartphone,
  FiUsers,
  FiAward,
  FiStar,
  FiCheckCircle,
  FiShield,
  FiHeart,
  FiArrowRight,
  FiTrendingUp,
} from 'react-icons/fi';
import '../styles/About.css';

const About = () => {
  return (
    <>
      <Header />

      <main className="about-page">
        {}
        <section className="about-hero">
          <div className="about-hero-bg" />
          <div className="about-container">
            <div className="about-hero-content">
              <div className="about-hero-badge">
                <FiStar /> Thông tin về chúng tôi
              </div>
              <h1 className="about-hero-title">Định Nghĩa Lại Trải Nghiệm Mua Sắm Số</h1>
              <p className="about-hero-desc">
                Chúng tôi không chỉ bán điện thoại, chúng tôi mang đến giải pháp kết nối hoàn hảo.
                PhoneStore tự hào là điểm đến tin cậy cho những người yêu công nghệ,
                nơi chất lượng sản phẩm gặp gỡ dịch vụ tận tâm.
              </p>
            </div>
          </div>
        </section>

        {}
        <section className="about-stats">
          <div className="about-container">
            <div className="about-stats-grid">
              <div className="about-stat-item">
                <div className="about-stat-icon about-auto-26">
                  <FiSmartphone />
                </div>
                <div className="about-stat-value">1,000+</div>
                <div className="about-stat-label">Sản Phẩm Đa Dạng</div>
              </div>
              <div className="about-stat-item">
                <div className="about-stat-icon about-auto-27">
                  <FiUsers />
                </div>
                <div className="about-stat-value">50k+</div>
                <div className="about-stat-label">Khách Hàng Hài Lòng</div>
              </div>
              <div className="about-stat-item">
                <div className="about-stat-icon about-auto-28">
                  <FiAward />
                </div>
                <div className="about-stat-value">5 Năm</div>
                <div className="about-stat-label">Kinh Nghiệm Phục Vụ</div>
              </div>
              <div className="about-stat-item">
                <div className="about-stat-icon about-auto-29">
                  <FiStar />
                </div>
                <div className="about-stat-value">4.9/5</div>
                <div className="about-stat-label">Đánh Giá Tích Cực</div>
              </div>
            </div>
          </div>
        </section>

        {}
        <section className="about-story">
          <div className="about-container">
            <div className="about-story-grid">
              <div className="about-story-text">
                <h2 className="section-heading">Hành trình vươn lên từ đam mê</h2>
                <p className="section-subtext">
                  Khởi đầu từ một cửa hàng nhỏ vào năm 2020, PhoneStore ra đời từ niềm đam mê công nghệ cháy bỏng
                  và khát khao mang đến cho người Việt Nam những sản phẩm chất lượng nhất.
                </p>
                <div className="about-story-timeline">
                  <div className="timeline-item">
                    <div className="timeline-icon"><FiCheckCircle /></div>
                    <div className="timeline-content">
                      <h3>2020 - Khởi bút dấu chân</h3>
                      <p>Khai trương cơ sở đầu tiên, tập trung vào các dòng smartphone phân khúc tầm trung.</p>
                    </div>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-icon"><FiTrendingUp /></div>
                    <div className="timeline-content">
                      <h3>2022 - Mở rộng quy mô</h3>
                      <p>Phát triển hệ thống trực tuyến, tiếp cận hơn 10,000 khách hàng trên toàn quốc.</p>
                    </div>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-icon"><FiAward /></div>
                    <div className="timeline-content">
                      <h3>Hiện tại - Khẳng định vị thế</h3>
                      <p>Trở thành đối tác phân phối chính hãng của nhiều thương hiệu danh tiếng toàn cầu.</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="about-story-visual">
                <div className="visual-card visual-card-1">
                  <FiSmartphone />
                  <span>Sản Phẩm Đỉnh Cao</span>
                </div>
                <div className="visual-card visual-card-2">
                  <FiShield />
                  <span>Bảo Hành Trọn Đời</span>
                </div>
                <div className="visual-card visual-card-3">
                  <FiUsers />
                  <span>Hỗ Trợ 24/7</span>
                </div>
                <div className="visual-bg-pattern" />
              </div>
            </div>
          </div>
        </section>

        {}
        <section className="about-values">
          <div className="about-container">
            <div className="values-header">
              <h2 className="section-heading">Giá Trị Cốt Lõi</h2>
              <p className="section-subtext">Ba trụ cột tạo nên thương hiệu của chúng tôi</p>
            </div>
            <div className="about-values-grid">
              <div className="value-card">
                <div className="value-card-icon">
                  <FiShield />
                </div>
                <h3>Chất Lượng Tuyệt Đối</h3>
                <p>Mọi sản phẩm bán ra đều trải qua quy trình kiểm tra gắt gao 10 bước đảm bảo chất lượng hoàn hảo nhất khi đến tay tay bạn.</p>
              </div>
              <div className="value-card">
                <div className="value-card-icon">
                  <FiHeart />
                </div>
                <h3>Dịch Vụ Tận Tâm</h3>
                <p>Khách hàng là trung tâm của mọi quyết định. Chúng tôi luôn lắng nghe và sẵn sàng giải quyết mọi vấn đề một cách nhanh chóng.</p>
              </div>
              <div className="value-card">
                <div className="value-card-icon">
                  <FiAward />
                </div>
                <h3>Minh Bạch Uy Tín</h3>
                <p>Rõ ràng trong xuất xứ, minh bạch trong giá cả và chính sách bảo hành. Bạn luôn biết chính xác mình đang nhận được gì.</p>
              </div>
            </div>
          </div>
        </section>

        {}
        <section className="about-cta">
          <div className="about-container">
            <div className="cta-wrapper">
              <div className="cta-content">
                <h2>Cùng PhoneStore Bắt Nhịp Công Nghệ</h2>
                <p>Khám phá bộ sưu tập smartphone mới nhất ngay hôm nay để không bỏ lỡ các ưu đãi độc quyền.</p>
                <div className="cta-actions">
                  <Link to="/products" className="btn-primary">
                    Khám Phá Sản Phẩm <FiArrowRight />
                  </Link>
                  <Link to="/contact" className="btn-secondary">
                    Liên Hệ Hỗ Trợ
                  </Link>
                </div>
              </div>
              <div className="cta-decor circle-1" />
              <div className="cta-decor circle-2" />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
};

export default About;