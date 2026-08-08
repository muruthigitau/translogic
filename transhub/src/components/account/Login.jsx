import { useFrappeAuth } from "frappe-react-sdk";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Layout from "./Layout";
import Loading from "./Loading";

export default function LoginForm() {
  const { login, currentUser } = useFrappeAuth();
  const navigate = useNavigate();

  const [credentials, setCredentials] = useState({
    username: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (currentUser) {
      navigate("/");
    }
  }, [currentUser, navigate]);

  const handleLogin = async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      await login({
        username: credentials.username,
        password: credentials.password,
      });
      toast.success("Welcome back! Logged in successfully");
      window.location.href = "/transhub";
    } catch (error) {
      toast.error(
        error.message || "Invalid login credentials. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout gradientFrom="purple-700" gradientTo="pink-500">
      {isLoading && <Loading />}
      <div className={`mx-auto p-8 ${isLoading ? "opacity-60" : ""}`}>
        <div className="flex flex-row justify-between">
          <h1 className="text-2xl text-black font-semibold">Login</h1>
          <Link to="/">
            <div className="transition duration-300">Home</div>
          </Link>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLogin();
          }}
          className="py-8 text-base leading-6 space-y-4 text-gray-700 sm:text-lg sm:leading-7"
        >
          <div className="relative">
            <input
              required
              autoComplete="off"
              id="username"
              name="username"
              type="text"
              value={credentials.username}
              onChange={(e) =>
                setCredentials({ ...credentials, username: e.target.value })
              }
              className="peer placeholder-transparent h-10 w-full border-b-2 border-gray-300 text-gray-900 focus:outline-none focus:border-b-blue-600"
              placeholder="Username"
            />
            <label
              htmlFor="username"
              className="absolute left-0 -top-3.5 text-gray-600 text-sm peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-440 peer-placeholder-shown:top-2 transition-all peer-focus:-top-3.5 peer-focus:text-gray-600 peer-focus:text-sm"
            >
              Username <span className="text-red-600">*</span>
            </label>
          </div>
          <div className="relative">
            <input
              required
              autoComplete="off"
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={credentials.password}
              onChange={(e) =>
                setCredentials({ ...credentials, password: e.target.value })
              }
              className="peer placeholder-transparent h-10 w-full border-b-2 border-gray-300 text-gray-900 focus:outline-none focus:border-b-blue-600"
              placeholder="Password"
            />
            <label
              htmlFor="password"
              className="absolute left-0 -top-3.5 text-gray-600 text-sm peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-440 peer-placeholder-shown:top-2 transition-all peer-focus:-top-3.5 peer-focus:text-gray-600 peer-focus:text-sm"
            >
              Password <span className="text-red-600">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-600"
            >
              <i
                className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
              ></i>
            </button>
          </div>
          <button
            type="submit"
            className="relative inline-block w-full px-6 py-3 my-4 text-xs font-bold text-center text-white uppercase align-middle transition-all ease-in border-0 rounded-lg select-none shadow-soft-md bg-150 bg-x-25 leading-pro bg-gradient-to-tl from-purple-800 to-purple-700 hover:shadow-soft-2xl hover:scale-102"
          >
            Login
          </button>
        </form>
      </div>
    </Layout>
  );
}
