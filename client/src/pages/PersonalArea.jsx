import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit, Heart, Save, X } from "lucide-react";
import PageTitle from "../components/layout/PageTitle.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { jwtDecode } from "jwt-decode";
import axios from "axios";
import { API_SERVER_URL } from "../api/api.js";

const PersonalArea = () => {
  const [userData, setUserData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
  });

  const { setUser } = useAuth();
  
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decodedUser = jwtDecode(token);
        setUser(decodedUser);
        axios.get(`${API_SERVER_URL}/user/${decodedUser._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((response) => {
          setUser(response.data);
          setFormData(response.data);
        }).catch((err) => {
          console.error("❌ שגיאה בשליפת פרטי המשתמש:", err);
        });
      } catch (error) {
        console.error("❌ שגיאה בפענוח הטוקן:", error);
        localStorage.removeItem("token");
      }
    }
  }, [setUser]);

  const [editMode, setEditMode] = useState({
    firstName: false,
    lastName: false,
    email: false,
    phone: false,
    address: false,
  });

  const [formData, setFormData] = useState({ ...userData });

  const toggleEditMode = (field) => {
    setEditMode((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = (field) => {
    if (!formData[field].trim()) {
      alert(`השדה ${field} לא יכול להיות ריק`);
      return;
    }
    setUserData((prev) => ({
      ...prev,
      [field]: formData[field],
    }));
    toggleEditMode(field);
  };

  const isEditingName = editMode.firstName || editMode.lastName;

  const toggleName = () =>
    setEditMode((prev) => ({
      ...prev,
      firstName: !isEditingName,
      lastName: !isEditingName,
    }));

  const renderRow = (label, isEditing, onToggle, inputs, onSave, value) => (
    <div className="border-b border-line py-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-soft">{label}</h2>
          {!isEditing && <p className="mt-1 break-words text-xl font-semibold">{value}</p>}
        </div>
        <button type="button" onClick={onToggle} className="btn btn-plain shrink-0 px-4">
          {isEditing ? <X size={18} aria-hidden="true" /> : <Edit size={18} aria-hidden="true" />}
          {isEditing ? "ביטול" : "עריכה"}
        </button>
      </div>
      {isEditing && (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          {inputs.map(([name, text]) => (
            <input
              key={name}
              type="text"
              name={name}
              aria-label={text}
              placeholder={text}
              value={formData[name] ?? ""}
              onChange={handleChange}
              className="field"
            />
          ))}
          <button type="button" onClick={onSave} className="btn btn-primary">
            <Save size={18} aria-hidden="true" /> שמירה
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <PageTitle>האזור האישי שלי</PageTitle>
      <div className="shell max-w-3xl pb-20">
        {renderRow(
          "שם מלא",
          isEditingName,
          toggleName,
          [["firstName", "שם פרטי"], ["lastName", "שם משפחה"]],
          () => {
            handleSave("firstName");
            handleSave("lastName");
          },
          `${formData.firstName ?? ""} ${formData.lastName ?? ""}`
        )}
        {renderRow(
          "אימייל",
          editMode.email,
          () => toggleEditMode("email"),
          [["email", "אימייל"]],
          () => handleSave("email"),
          formData.email
        )}
        <Link to="/productsIliked" className="btn btn-yolk mt-8">
          <Heart size={18} aria-hidden="true" /> המתכונים שאהבתי
        </Link>
      </div>
    </>
  );
};

export default PersonalArea;
