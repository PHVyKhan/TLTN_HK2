import '../styles/Pagination.css';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

interface Props {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const Pagination = ({ currentPage, totalPages, onPageChange }: Props) => {
  if (totalPages <= 1) return null;

  const generatePages = () => {
    const delta = 2;
    const range: (number | string)[] = [];

    for (let i = 0; i < totalPages; i++) {
      if (
        i === 0 ||
        i === totalPages - 1 ||
        (i >= currentPage - delta && i <= currentPage + delta)
      ) {
        range.push(i);
      } else if (range[range.length - 1] !== '...') {
        range.push('...');
      }
    }
    return range;
  };

  const pages = generatePages();

  const handlePrev = () => {
    onPageChange(currentPage === 0 ? totalPages - 1 : currentPage - 1);
  };

  const handleNext = () => {
    onPageChange(currentPage === totalPages - 1 ? 0 : currentPage + 1);
  };

  return (
    <div className="pg-wrapper">
      <div className="pg-pagination">

        <button className="pg-pagination-btn pg-nav" onClick={handlePrev}>
          <FiChevronLeft className="pg-icon" />
          PRE
        </button>

        <div className="pg-pages">
          {pages.map((page, idx) =>
            typeof page === 'number' ? (
              <button
                key={idx}
                className={`pg-pagination-btn ${page === currentPage ? 'active' : ''
                  }`}
                onClick={() => page !== currentPage && onPageChange(page)}
              >
                {page + 1}
              </button>
            ) : (
              <span key={idx} className="pg-dots">...</span>
            )
          )}
        </div>

        <button className="pg-pagination-btn pg-nav" onClick={handleNext}>
          NEXT
          <FiChevronRight className="pg-icon" />
        </button>

      </div>
    </div>
  );
};

export default Pagination;