// src/pages/LandingPage.jsx
import { Link } from "react-router-dom";
import { useRef } from "react";

export default function LandingPage() {
  const featuresRef = useRef(null);

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="font-sans">
      {/* ✅ Header */}
      <header className="flex justify-between items-center py-4 px-8 bg-white shadow-md fixed w-full z-20">
        {/* Left section - Logo + Text */}
        <div className="flex items-center gap-3">
          <img
            src="/logo.jpg" // place your logo inside /public/logo.jpg
            alt="Wekolab Logo"
            className="w-10 h-10 rounded-md object-cover"
          />
          <h1 className="text-2xl font-bold text-indigo-600 tracking-tight">
            Wekolab
          </h1>
        </div>

        {/* Right section - Login button */}
        <Link
          to="/login"
          className="bg-indigo-600 text-white px-5 py-2 rounded-md font-semibold hover:bg-indigo-700 hover:scale-105 transition-transform"
        >
          Login
        </Link>
      </header>

      {/* Hero Section */}
      <section className="relative flex flex-col md:flex-row items-center justify-between px-8 md:px-20 pt-32 pb-40 bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700 text-white overflow-hidden">
        {/* Floating Decorative Circles */}
        <div className="absolute top-10 left-10 w-32 h-32 bg-yellow-300 rounded-full opacity-30 animate-floatSlow"></div>
        <div className="absolute bottom-10 right-20 w-40 h-40 bg-pink-400 rounded-full opacity-25 animate-floatSlow"></div>

        <div className="md:w-1/2 text-center md:text-left animate-fadeIn">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 animate-slideIn">
            <span className="text-yellow-300">Learning through Collaboration</span>
          </h2>
          <p className="text-lg md:text-xl mb-6 animate-slideIn delay-100">
            Organize classes, post announcements, create quizzes and collaborate seamlessly.
          </p>
          <div className="flex justify-center md:justify-start gap-4 animate-slideIn delay-200">
            <Link
              to="/login"
              className="bg-yellow-300 text-indigo-700 px-6 py-3 rounded-md font-semibold hover:bg-yellow-400 hover:scale-105 transition-transform"
            >
              Get Started
            </Link>
          </div>
        </div>

        {/* ✅ Local Hero Image */}
        <div className="md:w-1/2 mt-10 md:mt-0 flex justify-center animate-float">
          <img
            src="/images/lms-hero.png" // make sure you have this file locally
            alt="LMS Illustration"
            className="w-80 h-80 object-contain drop-shadow-lg"
          />
        </div>

        {/* Scroll Down Arrow */}
        <div
          className="absolute bottom-5 left-1/2 transform -translate-x-1/2 cursor-pointer animate-bounce"
          onClick={scrollToFeatures}
        >
          <span className="text-2xl text-white">⬇️</span>
        </div>
      </section>

      {/* Features Section */}
      <section
        ref={featuresRef}
        className="py-20 bg-gray-50 text-center overflow-hidden relative"
      >
        <h3 className="text-3xl md:text-4xl font-bold mb-12 animate-slideIn">
          Why Wekolab?
        </h3>
        <div className="relative">
          <div className="flex gap-6 animate-scroll whitespace-nowrap">
            {[
              "Organize Classes",
              "Quizzes & Assignments",
              "Announcements",
              "Private Messaging",
              "Track Attendance",
              "Grade Automatically",
            ].map((feature, idx) => (
              <div
                key={idx}
                className="inline-block bg-white px-8 py-6 rounded-xl shadow-lg min-w-[250px] text-indigo-700 font-semibold hover:scale-105 transition-transform"
              >
                {feature}
              </div>
            ))}
            {[ // duplicate for seamless loop
              "Organize Classes",
              "Quizzes & Assignments",
              "Announcements",
              "Private Messaging",
              "Track Attendance",
              "Grade Automatically",
            ].map((feature, idx) => (
              <div
                key={idx + 100}
                className="inline-block bg-white px-8 py-6 rounded-xl shadow-lg min-w-[250px] text-indigo-700 font-semibold hover:scale-105 transition-transform"
              >
                {feature}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-gradient-to-b from-indigo-50 to-white text-center">
        <h3 className="text-3xl md:text-4xl font-bold mb-12 animate-slideIn">
          How It Works
        </h3>
        <div className="grid md:grid-cols-3 gap-12 max-w-6xl mx-auto px-4">
          <div className="animate-slideUp delay-100">
            <div className="text-indigo-600 text-5xl mb-4">📝</div>
            <h4 className="font-semibold text-xl mb-2">Create Classes</h4>
            <p>Teachers can set up classes and invite students easily.</p>
          </div>
          <div className="animate-slideUp delay-200">
            <div className="text-indigo-600 text-5xl mb-4">📊</div>
            <h4 className="font-semibold text-xl mb-2">Manage Quizzes</h4>
            <p>Create quizzes and track student performance effortlessly.</p>
          </div>
          <div className="animate-slideUp delay-300">
            <div className="text-indigo-600 text-5xl mb-4">💬</div>
            <h4 className="font-semibold text-xl mb-2">Collaborate</h4>
            <p>Send announcements or private messages to keep students informed.</p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-indigo-600 text-white text-center">
        <h3 className="text-3xl md:text-4xl font-bold mb-6 animate-slideIn">
          Ready to start learning collaboratively?
        </h3>
        <Link
          to="/login"
          className="bg-yellow-300 text-indigo-700 px-8 py-4 rounded-md font-semibold hover:bg-yellow-400 hover:scale-105 transition-transform animate-slideIn delay-100"
        >
          Get Started
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-indigo-600 text-white py-6 text-center">
        <p>&copy; {new Date().getFullYear()} Wekolab. All rights reserved.</p>
      </footer>

      {/* Tailwind Animations */}
      <style>{`
        .animate-fadeIn { opacity: 0; animation: fadeIn 1s forwards; }
        .animate-slideIn { opacity: 0; transform: translateY(20px); animation: slideIn 1s forwards; }
        .animate-slideUp { opacity: 0; transform: translateY(30px); animation: slideUp 1s forwards; }
        .animate-float { animation: float 3s ease-in-out infinite; }
        .animate-floatSlow { animation: float 6s ease-in-out infinite; }
        .animate-bounce { animation: bounce 2s infinite; }
        .animate-scroll { display: flex; animation: scroll 20s linear infinite; }
        .delay-100 { animation-delay: 0.2s; }
        .delay-200 { animation-delay: 0.4s; }
        .delay-300 { animation-delay: 0.6s; }

        @keyframes fadeIn { to { opacity: 1; } }
        @keyframes slideIn { to { opacity: 1; transform: translateY(0); } }
        @keyframes slideUp { to { opacity: 1; transform: translateY(0); } }
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
      `}</style>
    </div>
  );
}
