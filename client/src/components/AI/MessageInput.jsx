import { useState } from "react";
import { SendHorizonal } from "lucide-react";

function MessageInput({ onSend }) {
  const [text, setText] = useState("");

  const send = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      send();
    }
  };

  return (
    <div className="pt-4 px-6 pb-14 md:pt-6 md:px-10 md:pb-16 shrink-0 relative z-10">
      <div className="relative group max-w-4xl mx-auto">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Noor se poochho…"
          className="w-full bg-[var(--card)] border-2 border-[var(--border)] rounded-[2rem] pl-8 pr-16 py-5 text-lg text-[var(--ink)] placeholder:text-[var(--ink-2)] focus:outline-none focus:border-[var(--green)] focus:ring-4 ring-[rgb(20_108_78/.2)] transition-all duration-300"
        />
        
        <button
          aria-label="Send message"
          onClick={send}
          disabled={!text.trim()}
          className="absolute right-3 top-1/2 -translate-y-1/2 bg-[var(--green)] text-white w-12 h-12 rounded-[1.25rem] flex items-center justify-center font-bold hover:scale-105 transition-all disabled:opacity-60 disabled:hover:scale-100 "
        >
          <SendHorizonal size={22} className="ml-0.5 -mt-0.5" />
        </button>
      </div>
    </div>
  );
}

export default MessageInput;