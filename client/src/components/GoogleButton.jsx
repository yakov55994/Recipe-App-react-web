import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { API_SERVER_URL } from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { GOOGLE_CLIENT_ID } from "../lib/google.js";

let scriptPromise;
const loadGoogle = () => {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client?hl=he";
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      scriptPromise = undefined;
      script.remove();
      reject(new Error("Google script failed to load"));
    };
    document.head.append(script);
  });
  return scriptPromise;
};

const GoogleButton = () => {
  const container = useRef(null);
  const onCredential = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    onCredential.current = async ({ credential }) => {
      try {
        const { data } = await axios.post(`${API_SERVER_URL}/user/google`, { credential });
        login(data.user, data.token);
        toast.success(
          data.passwordRemoved
            ? "החשבון חובר ל-Google. הסיסמה הקודמת בוטלה, ואפשר לבחור חדשה דרך ״שכחתי סיסמה״"
            : "התחברת בהצלחה !"
        );
        navigate("/");
      } catch (err) {
        toast.error(err.response?.data?.message || "הכניסה עם Google נכשלה. נסו שוב");
      }
    };
  });

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    let active = true;
    loadGoogle()
      .then((google) => {
        if (!active) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => onCredential.current(response),
        });
        google.renderButton(container.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          locale: "he",
          width: Math.min(container.current.offsetWidth, 400),
        });
      })
      .catch((error) => console.error(error));
    return () => {
      active = false;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <div className="mt-6 border-t border-line pt-6">
      <div ref={container} className="flex min-h-11 justify-center" />
    </div>
  );
};

export default GoogleButton;
