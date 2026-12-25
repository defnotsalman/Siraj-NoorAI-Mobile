import { useState, useEffect } from "react";
import API_BASE from '../services/api';
import { useParams } from "react-router-dom";
import AIChat from "../components/AI/AIChat";
import NoorMascot from "../components/NoorMascot";

function AI() {
  const { storyId } = useParams();
  const [storyTitle, setStoryTitle] = useState("");

  useEffect(() => {
    if (storyId) {
      fetch(`${API_BASE}/api/stories/${storyId}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.title) {
            setStoryTitle(data.title);
          }
        })
        .catch(err => console.error("Error fetching story title:", err));
    }
  }, [storyId]);

  return (
    <div className="surface-paper-plain min-h-screen px-4 py-6"><div className="mx-auto max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <NoorMascot state={storyId ? 'listening' : 'idle'} size={76} className="shrink-0" />
        <div><p className="font-hand text-[24px] text-[var(--madder)]">noor se poochho ~</p><h1 className="font-display text-[34px] font-extrabold leading-tight text-[var(--ink)]">Noor se poochho</h1></div>
      </div>
      
      {storyTitle && (
        <div className="mb-6 inline-block bg-[var(--gold)] text-[var(--night)] border-2 border-[var(--border)] px-4 py-2 rounded-full font-medium">
          Kahani: {storyTitle}
        </div>
      )}

      {!storyId ? (
        <div className="bg-[var(--card)] text-[var(--ink)] rounded-[1.1rem] border-2 border-[var(--border)] p-8 text-center h-[500px] flex flex-col items-center justify-center">
          <NoorMascot state="wave" size={120} className="mb-4" />
          <h2 className="text-2xl font-bold mb-4">Pehle ek kahani chuno</h2>
          <p className="text-[var(--ink-2)] text-lg mb-8 max-w-md">
            Kahani kholo, phir Noor se usi kahani ke baare mein poochho.
          </p>
          <a href="/stories" className="btn-press bg-[var(--gold)] text-[var(--night)] px-6 py-3 rounded-full font-extrabold min-h-[52px] inline-flex items-center">
            Kahaniyan kholo
          </a>
        </div>
      ) : (
        <AIChat storyId={storyId} storyTitle={storyTitle} />
      )}
     </div>
    </div>
  );
}

export default AI;