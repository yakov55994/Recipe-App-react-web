import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_SERVER_URL } from "../../api/api.js";
import AuthLayout from "../../components/layout/AuthLayout.jsx";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const { data } = await axios.post(`${API_SERVER_URL}/user/forgot-password`, { email });
      setSent(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "השליחה נכשלה. נסו שוב בעוד רגע.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout title="שכחתי סיסמה">
      {error && (
        <p role="alert" className="mb-5 rounded-xl bg-meat px-4 py-3 font-medium text-white">
          {error}
        </p>
      )}
      {sent ? (
        <p role="status" className="text-lg">
          {sent}. הקישור בתוקף לשעה. אם המייל לא הגיע, כדאי לבדוק גם בתיקיית הספאם.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <p>כתבו את המייל שאיתו נרשמתם, ונשלח אליו קישור לבחירת סיסמה חדשה.</p>
          <div>
            <label htmlFor="email" className="label">אימייל</label>
            <input
              id="email"
              type="email"
              name="email"
              dir="ltr"
              autoComplete="email"
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={isLoading} className="btn btn-primary min-h-13 w-full text-lg">
            {isLoading ? "שולח…" : "שליחת קישור"}
          </button>
        </form>
      )}
      <p className="mt-6">
        <Link to="/login" className="font-semibold text-dairy underline">
          חזרה להתחברות
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
