import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiArrowUp } from 'react-icons/fi';
import '../styles/ScrollToTop.css';

const ScrollToTop = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShow(window.scrollY > 300);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return createPortal(
    <button
      className={`scroll-to-top ${show ? 'show' : ''}`}
      onClick={scrollToTop}
      aria-label="Scroll to top"
    >
      <FiArrowUp />
    </button>,
    document.body
  );
};

export default ScrollToTop;