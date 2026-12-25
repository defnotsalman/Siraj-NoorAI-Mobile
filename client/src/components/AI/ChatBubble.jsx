import { User, Sparkles } from "lucide-react";

function ChatBubble({ message, sender }) {
  const isUser = sender === "user";
  
  // Detect if the message contains Arabic/Urdu characters
  const isUrdu = /[\u0600-\u06FF]/.test(message);

  return (
    <div className={`flex gap-3 mb-6 ${isUser ? "justify-end" : "justify-start"} items-end`}>
      
      {!isUser && (
        <div className="w-8 h-8 md:w-10 md:h-10 rounded-2xl bg-[var(--green)] flex items-center justify-center text-white shrink-0 border-2 border-[var(--border)] mb-1">
          <Sparkles size={18} className="md:w-5 md:h-5" />
        </div>
      )}

      <div
        dir={isUrdu ? "rtl" : "ltr"}
        className={`
          max-w-[85%] md:max-w-[75%]
          px-5 md:px-6
          py-3 md:py-4
          ${isUrdu ? 'font-nastaliq text-2xl md:text-3xl leading-[1.8] md:leading-[2]' : 'text-base md:text-lg leading-relaxed'}
          ${
            isUser
              ? "bg-[var(--gold)] text-[var(--night)] rounded-[2rem] rounded-br-sm font-semibold border-2 border-[var(--border)]"
              : "bg-[var(--card)] text-[var(--ink)] rounded-[2rem] rounded-bl-sm border-2 border-[var(--border)]"
          }
        `}
      >
        {message}
      </div>

      {isUser && (
        <div className="w-8 h-8 md:w-10 md:h-10 rounded-2xl bg-[var(--night)] flex items-center justify-center text-[var(--gold)] shrink-0 border-2 border-[var(--border)] mb-1">
          <User size={18} className="md:w-5 md:h-5" />
        </div>
      )}

    </div>
  );
}

export default ChatBubble;