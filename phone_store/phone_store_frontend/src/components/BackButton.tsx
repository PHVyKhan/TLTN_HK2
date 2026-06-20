import { useNavigate, useLocation } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

const BackButton = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {

    if (location.pathname === "/login" || location.state?.fromLogout || window.history.length <= 2) {
      navigate("/");
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="back-button" onClick={handleBack}>
      <FiArrowLeft size={24} />
    </div>
  );
};

export default BackButton;