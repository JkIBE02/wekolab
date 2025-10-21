import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser, loginUser } from "../services/authService";
import { useAuth } from "../context/AuthContext";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
    agree: false, // ✅ new
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    if (errors.general || success) {
      const timer = setTimeout(() => {
        setErrors({});
        setSuccess("");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [errors, success]);

  const resetForm = () => {
    setForm({
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "student",
      agree: false,
    });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
    setErrors({ ...errors, [name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSuccess("");
    setLoading(true);

    try {
      if (isLogin) {
        // LOGIN
        const res = await loginUser({ email: form.email, password: form.password });
        const { token, user } = res.data;
        await login(token, user);
        navigate(user.role === "teacher" ? "/teacher-dashboard" : "/student-dashboard");
      } else {
        // REGISTER
        if (form.password !== form.confirmPassword) {
          setErrors({ confirmPassword: "Passwords do not match!" });
          setLoading(false);
          return;
        }

        if (!form.agree) {
          setErrors({ agree: "You must agree to the Terms and Conditions." });
          setLoading(false);
          return;
        }

        await registerUser(form);
        setSuccess("✅ Registered successfully! You can now login.");
        resetForm();
        setLoading(false);
        return;
      }
    } catch (err) {
      const message = err.response?.data?.message || "Something went wrong";
      if (message.toLowerCase().includes("email")) setErrors({ email: message });
      else if (message.toLowerCase().includes("password")) setErrors({ password: message });
      else setErrors({ general: message });
      resetForm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 p-6">
      <div className="bg-white shadow-2xl rounded-2xl p-10 w-full max-w-lg">
        <h2 className="text-3xl font-bold text-gray-800 mb-8 text-center">
          {isLogin ? "Wekolab Login" : "Create an Account"}
        </h2>

        {errors.general && <p className="text-red-500 text-center mb-4">{errors.general}</p>}
        {success && <p className="text-green-600 text-center mb-4">{success}</p>}

        <form onSubmit={handleSubmit} className="space-y-6">
          {!isLogin && (
            <>
              <input
                type="text"
                name="fullName"
                placeholder="Full Name"
                value={form.fullName}
                onChange={handleChange}
                className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none ${
                  errors.fullName
                    ? "border-red-500 focus:ring-red-400"
                    : "border-gray-300 focus:ring-indigo-400"
                }`}
                required
              />
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
                className="w-full p-4 text-lg border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-400 focus:outline-none"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </>
          )}

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={form.email}
            onChange={handleChange}
            className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none ${
              errors.email ? "border-red-500 focus:ring-red-400" : "border-gray-300 focus:ring-indigo-400"
            }`}
            required
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none ${
              errors.password
                ? "border-red-500 focus:ring-red-400"
                : "border-gray-300 focus:ring-indigo-400"
            }`}
            required
          />
          {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}

          {!isLogin && (
            <>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={form.confirmPassword}
                onChange={handleChange}
                className={`w-full p-4 text-lg border rounded-xl focus:ring-2 focus:outline-none ${
                  errors.confirmPassword
                    ? "border-red-500 focus:ring-red-400"
                    : "border-gray-300 focus:ring-indigo-400"
                }`}
                required
              />
              {/* ✅ Terms & Conditions checkbox */}
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="checkbox"
                  id="agree"
                  name="agree"
                  checked={form.agree}
                  onChange={handleChange}
                  className="h-5 w-5 text-indigo-500"
                />
                <label htmlFor="agree" className="text-sm text-gray-700">
                  I agree to the{" "}
                  <Link to="/terms" className="text-indigo-600 hover:underline">
                    Terms and Conditions
                  </Link>
                </label>
              </div>
              {errors.agree && <p className="text-red-500 text-sm mt-1">{errors.agree}</p>}
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full flex items-center justify-center gap-2 ${
              loading ? "bg-gray-400" : "bg-indigo-500 hover:bg-indigo-600"
            } text-white p-4 text-lg rounded-xl font-semibold transition-all`}
          >
            {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
          </button>
        </form>

        <p className="mt-8 text-base text-center text-gray-600">
          {isLogin ? "Don’t have an account?" : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setErrors({});
              setSuccess("");
              resetForm();
            }}
            className="text-indigo-500 hover:underline font-medium"
          >
            {isLogin ? "Register here" : "Login here"}
          </button>
        </p>
      </div>
    </div>
  );
}
