import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { API_SERVER_URL } from "../../api/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import AuthLayout from "../../components/layout/AuthLayout.jsx";

const ResetPasswordPage = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const token = useLocation().hash.slice(1);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("הסיסמאות אינן תואמות");
      return;
    }
    setIsLoading(true);
    setError("");
    try {
      const { data } = await axios.post(`${API_SERVER_URL}/user/reset-password`, { token, password });
      login(data.user, data.token);
      toast.success("הסיסמה הוחלפה, והתחברת");
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "החלפת הסיסמה נכשלה. נסו שוב בעוד רגע.");
      setIsLoading(false);
    }
  };

  const input = (id, label, value, setValue) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        name={id}
        type="password"
        dir="ltr"
        autoComplete="new-password"
        minLength={6}
        className="field"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
      />
    </div>
  );

  return (
    <AuthLayout title="סיסמה חדשה">
      {error && (
        <p role="alert" className="mb-5 rounded-xl bg-meat px-4 py-3 font-medium text-white">
          {error}
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        {input("password", "סיסמה חדשה", password, setPassword)}
        {input("confirmPassword", "אימות סיסמה", confirmPassword, setConfirmPassword)}
        <button type="submit" disabled={isLoading} className="btn btn-primary min-h-13 w-full text-lg">
          {isLoading ? "שומר…" : "שמירת הסיסמה"}
        </button>
      </form>
      <p className="mt-6">
        <Link to="/forgot-password" className="font-semibold text-dairy underline">
          בקשת קישור חדש
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
