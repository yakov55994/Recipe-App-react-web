import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import axios from "axios";
import { API_SERVER_URL } from "../../api/api.js";
import { toast } from "sonner";
import AuthLayout from "../../components/layout/AuthLayout.jsx";
import GoogleButton from "../../components/GoogleButton.jsx";

const SignUpPage = () => {
  const [email, setEmail] = useState("");
  const [username, setUserName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmSendMailing, setConfirmSendMailing] = useState(false);

  const { login } = useAuth();

  const navigate = useNavigate();

  const handleSignUp = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("סיסמאות אינן תואמות");
      return;
    }

    try {
      const response = await axios.post(
        `${API_SERVER_URL}/user/register`,
        {
          username,
          email,
          firstName,
          lastName,
          password,
          confirmSendMailing,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      // Call login function which handles both state and localStorage
      await login(response.data.user, response.data.token);

      toast.success("ההרשמה בוצעה בהצלחה");

      // Use a small timeout to ensure state changes have propagated
      setTimeout(() => {
        navigate("/");
      }, 100);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "שגיאה בהרשמה"
      );
    }
  };

  const input = (id, label, value, setValue, props) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        name={id}
        className="field"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
        {...props}
      />
    </div>
  );

  return (
    <AuthLayout title="פתיחת חשבון">
      <form onSubmit={handleSignUp} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {input("firstName", "שם פרטי", firstName, setFirstName, { autoComplete: "given-name" })}
          {input("lastName", "שם משפחה", lastName, setLastName, { autoComplete: "family-name" })}
        </div>
        {input("username", "שם משתמש", username, setUserName, { autoComplete: "username" })}
        {input("email", "אימייל", email, setEmail, {
          type: "email",
          dir: "ltr",
          autoComplete: "email",
          placeholder: "israel123@gmail.com",
        })}
        <div className="grid gap-5 sm:grid-cols-2">
          {input("password", "סיסמה", password, setPassword, {
            minLength: 6,
            type: "password",
            dir: "ltr",
            autoComplete: "new-password",
          })}
          {input("confirmPassword", "אימות סיסמה", confirmPassword, setConfirmPassword, {
            type: "password",
            dir: "ltr",
            autoComplete: "new-password",
          })}
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            name="confirmSendMailing"
            className="size-5 accent-pareve"
            checked={confirmSendMailing}
            onChange={(e) => setConfirmSendMailing(e.target.checked)}
          />
          אני רוצה לקבל עדכונים במייל
        </label>
        <button type="submit" className="btn btn-primary min-h-13 w-full text-lg">
          הרשמה
        </button>
      </form>
      <GoogleButton />
      <p className="mt-6">
        יש לך חשבון?{" "}
        <Link to="/login" className="font-semibold text-dairy underline">
          התחברות
        </Link>
      </p>
    </AuthLayout>
  );
};

export default SignUpPage;
