
import LoginForm from "../components/Auth/LoginForm";
import { ArrowLeft, Users } from "lucide-react";
import { Link } from "react-router-dom";

function AdminLogin() {
  return (
    <div className="surface-night min-h-screen w-full flex items-center justify-center p-4 relative">
      
      {/* Modern Professional Background */}
      {/* Back Button - Top Left Screen */}
      <Link 
        to="/" 
        className="absolute top-6 left-6 sm:top-10 sm:left-10 z-50 flex items-center gap-2 text-slate-300 hover:text-white bg-white/[0.02] hover:bg-white/[0.08] px-4 py-2 rounded-full  border border-white/5 transition-all duration-300 group hover:"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
        <span className="text-sm font-bold">Wapas home</span>
      </Link>

      {/* Center Form Card */}
      <div className="w-full max-w-md bg-[#16403A] border-2 border-[#C8A86B]/50 rounded-[1.1rem] relative z-10 p-8 sm:p-10 mt-10 mb-10">
        
        {/* Glowing border top (Admin themed - emerald) */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-transparent opacity-30 group-hover/card:opacity-100 transition-opacity duration-700"></div>
        
        <div className="flex flex-col items-center mb-8 relative z-10">
          <div className="mb-5 group-hover/card:scale-110 group-hover/card:rotate-[2deg] transition-transform duration-500">
            <img 
              src="/logo.png" 
              alt="SIRAAJ Logo" 
              className="w-16 h-16 rounded-2xl  border border-white/20 object-cover"
            />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight mb-2 text-center">
            SIRAAJ Admin
          </h1>
          <p className="text-slate-300 text-sm font-medium text-center">
            Sirf admin ke liye.
          </p>
        </div>

        {/* The Form Itself */}
        <div className="relative">
          <LoginForm isAdminMode={true} />
        </div>
        
        {/* Link back to User Login */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <Link 
            to="/login"
            className="inline-flex items-center justify-center gap-2 text-xs font-bold text-slate-300 hover:text-palm-300 transition-colors px-4 py-2 rounded-lg hover:bg-palm-500/10 group/user"
          >
            <Users size={14} className="group-hover/user:-translate-x-1 transition-transform" />
            Family login par jao
          </Link>
        </div>

      </div>
    </div>
  );
}

export default AdminLogin;