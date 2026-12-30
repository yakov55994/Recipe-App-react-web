import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_SERVER_URL } from "../../api/api.js";
import { useAuth } from '../../context/AuthContext.jsx';
import { toast } from "sonner";
import AuthLayout from "../../components/layout/AuthLayout.jsx";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const { login } = useAuth();

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {

      const adminCheckResponse = await axios.post(
        `${API_SERVER_URL}/user/check-admin`,
        { email },
        { headers: { 'Content-Type': 'application/json' } }
      );
  
      // if (adminCheckResponse.data.role === 'admin') {
      //   const confirmAdmin = window.confirm("נראה שאתה מנהל. האם להמשיך כהתחברות מנהל?");
      //   if (!confirmAdmin) {
      //     setIsLoading(false);
      //     return;
      //   }
      // }
  
      
      const response = await axios.post(
        `${API_SERVER_URL}/user/login`,
        { email, password },
        { headers: { 'Content-Type': 'application/json' } }
      );

      const { user, token } = response.data;

      // עדכון מצב המשתמש
      await login(user, token);

      // תזמן קצר כדי לאפשר לעדכון להתבצע לפני שממשיכים
      setTimeout(() => {
        // פרסם אירוע מותאם אישית להודיע על התחברות
        window.dispatchEvent(new Event('userLoggedIn'));

        toast.success('התחברת בהצלחה !');
        console.log("Login successful:", user);
        navigate("/");
      }, 100);

    } catch (err) {
      toast.error('ההתחברות נכשלה. אנא בדוק את פרטי ההתחברות שלך');
      setError('פרטי ההתחברות שגויים');
      console.error("Login error:", err.response?.data?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <AuthLayout title="ברוכים השבים">
      {error && (
        <p role="alert" className="mb-5 rounded-xl bg-meat px-4 py-3 font-medium text-white">
          {error}
        </p>
      )}
      <form onSubmit={handleLogin} className="space-y-5">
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
            placeholder="israel123@gmail.com"
            required
          />
        </div>
        <div>
          <label htmlFor="password" className="label">סיסמה</label>
          <input
            id="password"
            type="password"
            name="password"
            dir="ltr"
            autoComplete="current-password"
            className="field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" disabled={isLoading} className="btn btn-primary min-h-13 w-full text-lg">
          {isLoading ? "מתחבר…" : "התחברות"}
        </button>
      </form>
      <p className="mt-6">
        עדיין אין לך חשבון?{" "}
        <Link to="/signup" className="font-semibold text-dairy underline">
          הרשמה
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
