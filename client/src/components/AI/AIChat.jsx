import { useState, useRef, useEffect } from "react";
import ChatBubble from "./ChatBubble";
import MessageInput from "./MessageInput";
import { Sparkles, X, Bot, BookOpen, User, Heart, Clock, Target } from 'lucide-react';
import API_BASE from '../../services/api';
import NoorMascot from "../NoorMascot";

function AIChat({ storyId, storyTitle, onClose }) {
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      message: storyTitle 
        ? `Assalamu alaikum! Main Noor hoon. "${storyTitle}" ke baare mein kya poochhna hai?`
        : "Assalamu alaikum! Main Noor hoon. Kahani ke baare mein kuch bhi poochho."
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [language, setLanguage] = useState("Urdu");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const sendMessage = async (text) => {
    setMessages((prev) => [
      ...prev,
      {
        sender: "user",
        message: text
      }
    ]);

    try {
      setIsTyping(true);
      const response = await fetch(`${API_BASE}/api/ai/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          storyId, 
          question: text,
          conversationHistory: messages,
          language
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();

      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          message: data.answer
        }
      ]);
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          message: `[DEBUG FRONTEND ERROR]: ${error.message || "Failed to connect"}`
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const chatContent = (
    <div className="flex flex-col flex-1 min-h-0 relative z-10 w-full h-full bg-[var(--paper)] text-[var(--ink)] overflow-hidden">
      

      {/* POPUP HEADER */}
      <div className="flex items-center justify-between px-4 md:px-6 py-4 bg-[var(--night)] border-b-2 border-[var(--border)] relative z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--green)] flex items-center justify-center text-white border-2 border-[var(--border)]">
            <Bot size={22} />
          </div>
          <div>
            <h3 className="font-black text-base md:text-lg text-[var(--cream)] tracking-tight flex items-center gap-2 whitespace-nowrap">
              Noor se poochho <Sparkles size={14} className="text-[var(--gold)]" />
            </h3>
            {storyTitle && (
              <p className="text-xs text-[#D8C9A8] font-medium line-clamp-1">
                Kahani: <span className="text-[var(--gold)] font-bold">{storyTitle}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Language Selector */}
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)}
            className="bg-[var(--card)] border-2 border-[var(--border)] text-[var(--ink)] text-xs px-2.5 md:px-3.5 py-1.5 max-w-[7.5rem] md:max-w-none rounded-full outline-none focus:border-[var(--green)] cursor-pointer font-bold"
          >
            <option value="Urdu">Urdu (اردو)</option>
            <option value="Roman Urdu">Roman Urdu</option>
            <option value="English">English</option>
          </select>

          {onClose && (
            <button 
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[var(--cream)] hover:bg-[var(--gold)] text-[var(--night)] flex items-center justify-center transition-colors border-2 border-[var(--border)]"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* MESSAGES BODY */}
      <div className="flex-1 overflow-y-auto px-6 py-6 md:px-8 md:py-8 custom-scrollbar space-y-4 relative z-10">
        
        {messages.length === 1 && !isTyping ? (
          <div className="flex flex-col items-center justify-center min-h-full animate-in fade-in zoom-in duration-500 py-2">
             <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-[var(--card)] flex items-center justify-center mb-4 border-2 border-[var(--border)] overflow-visible shrink-0">
               <NoorMascot state="listening" size={70} />
             </div>
             
             <h2 className="text-2xl md:text-3xl font-black text-[var(--ink)] mb-2 tracking-tight text-center">Noor se poochho</h2>
             <p className="text-[var(--ink-2)] text-center max-w-md mb-6 text-xs md:text-sm leading-relaxed font-medium">
               Kahani samajh na aye to Noor se poochho — chhota sa sawal, asaan jawab.</p>

             <div className="grid grid-cols-2 md:grid-cols-3 gap-3 w-full max-w-2xl mx-auto">
               {[
                 { title: "Kahani ka khulasa", query: "Is kahani ka khulasa batao", icon: BookOpen, chip: "bg-[var(--green)]", border: "border-[var(--border)]", bg: "bg-[var(--card)]" },
                 { title: "Kirdar kaun hain?", query: "Is kahani ke kirdar kaun hain?", icon: User, chip: "bg-[var(--madder)]", border: "border-[var(--border)]", bg: "bg-[var(--card)]" },
                 { title: "Moral Lesson", query: "What is the main moral lesson of this story?", icon: Heart, chip: "bg-[var(--green)]", border: "border-[var(--border)]", bg: "bg-[var(--card)]" },
                 { title: "Important Events", query: "What are the most important events that happened?", icon: Clock, chip: "bg-[var(--lapis)]", border: "border-[var(--border)]", bg: "bg-[var(--card)]" },
                 { title: "Why it matters", query: "Why is this story important for us to learn?", icon: Sparkles, chip: "bg-[var(--madder)]", border: "border-[var(--border)]", bg: "bg-[var(--card)]" },
                 { title: "Test Me", query: "Ask me a simple question to test my knowledge on this story.", icon: Target, chip: "bg-[var(--lapis)]", border: "border-[var(--border)]", bg: "bg-[var(--card)]" }
               ].map((s, i) => {
                 const IconComponent = s.icon;
                 return (
                   <button 
                     key={i} 
                     onClick={() => sendMessage(s.query)}
                     className={`flex flex-col items-center justify-center p-4 rounded-2xl ${s.bg} border-2 ${s.border} transition-all hover:-translate-y-1 group cursor-pointer shadow-[0_3px_0_rgb(46_33_24/.14)]`}
                   >
                     <div className={`w-10 h-10 rounded-xl ${s.chip} flex items-center justify-center mb-2 shadow-md group-hover:scale-110 transition-all`}>
                       <IconComponent className="text-white" size={20} />
                     </div>
                     <span className="text-[var(--ink)] font-bold text-xs tracking-wide text-center">{s.title}</span>
                   </button>
                 );
               })}
             </div>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => (
              <ChatBubble
                key={index}
                sender={msg.sender}
                message={msg.message}
              />
            ))}
            {isTyping && (
              <div className="flex gap-3 mb-6 justify-start">
                <NoorMascot state="thinking" size={44} className="shrink-0" />
                <div className="bg-[var(--card)] text-[var(--ink)] rounded-3xl rounded-tl-sm px-6 py-4 border-2 border-[var(--border)] flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-[var(--green)] rounded-full "></span>
                  <span className="w-2 h-2 bg-[var(--green)] rounded-full " style={{ animationDelay: "0.2s" }}></span>
                  <span className="w-2 h-2 bg-[var(--green)] rounded-full " style={{ animationDelay: "0.4s" }}></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <MessageInput onSend={sendMessage} />

    </div>
  );

  if (onClose) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[rgb(18_51_45/.72)]  flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">
        <div className="relative w-full max-w-4xl h-[85vh] max-h-[750px] bg-[var(--paper)] rounded-3xl border-2 border-[var(--border)] overflow-hidden  flex flex-col">
          {chatContent}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-[var(--paper)] rounded-3xl border-2 border-[var(--border)] overflow-hidden">
      {chatContent}
    </div>
  );
}

export default AIChat;